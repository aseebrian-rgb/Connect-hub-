import test from "node:test";
import assert from "node:assert/strict";
import handler, { verifyUser } from "../src/main.js";

const originalEnv = { ...process.env };
function configure() {
  process.env.NHOST_SUBDOMAIN = "connecthub-test";
  process.env.NHOST_REGION = "eu-central-1";
  process.env.OPENAI_API_KEY = "test-secret";
  process.env.OPENAI_MODEL = "test-model";
}
function response(status, data) {
  return { ok: status >= 200 && status < 300, status, json: async () => data };
}
function invoke({ method = "POST", headers = {}, bodyJson = {}, fetchMock, configured = true } = {}) {
  if (configured) configure();
  else {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
  }
  globalThis.fetch = fetchMock || (async () => response(200, {}));
  let result;
  const errors = [];
  return handler({
    req: { method, headers, bodyJson },
    res: { json: (body, status = 200) => (result = { body, status }) },
    log: () => {},
    error: message => errors.push(message)
  }).then(() => ({ ...result, errors }));
}

test("GET health check never reveals secrets and reports missing config", async () => {
  const result = await invoke({ method: "GET", configured: false });
  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { service: "ConnectHub AI", status: "not_configured" });
  assert.equal(JSON.stringify(result.body).includes("test-secret"), false);
});

test("non-POST methods are rejected", async () => {
  const result = await invoke({ method: "DELETE" });
  assert.equal(result.status, 405);
});

test("missing bearer token is rejected without calling upstream services", async () => {
  let calls = 0;
  const result = await invoke({ fetchMock: async () => { calls++; return response(200, {}); } });
  assert.equal(result.status, 401);
  assert.equal(calls, 0);
});

test("Nhost verification fails closed for invalid JWT", async () => {
  const valid = await verifyUser("bad-token", {
    NHOST_SUBDOMAIN: "connecthub-test",
    NHOST_REGION: "eu-central-1"
  }, async (url, options) => {
    assert.equal(url, "https://connecthub-test.auth.eu-central-1.nhost.run/v1/user");
    assert.equal(options.headers.Authorization, "Bearer bad-token");
    return response(401, {});
  });
  assert.equal(valid, false);
});

test("Nhost verification rejects absent configuration", async () => {
  assert.equal(await verifyUser("token", {}, async () => { throw new Error("must not run"); }), false);
});

test("empty messages are rejected after authentication", async () => {
  const result = await invoke({
    bodyJson: { message: " " },
    headers: { Authorization: "Bearer valid-token" },
    fetchMock: async () => response(200, {})
  });
  assert.equal(result.status, 400);
});

test("oversized messages are rejected before OpenAI is called", async () => {
  let openAiCalls = 0;
  const result = await invoke({
    bodyJson: { message: "x".repeat(8001) },
    headers: { authorization: "Bearer valid-token" },
    fetchMock: async url => {
      if (url.endsWith("/v1/user")) return response(200, {});
      openAiCalls++;
      return response(200, {});
    }
  });
  assert.equal(result.status, 413);
  assert.equal(openAiCalls, 0);
});

test("authenticated request returns extracted text and keeps API key server-side", async () => {
  let openAiRequest;
  const result = await invoke({
    bodyJson: { message: "  Explain photosynthesis.  " },
    headers: { Authorization: "Bearer valid-token" },
    fetchMock: async (url, options) => {
      if (url.endsWith("/v1/user")) return response(200, { id: "test-user" });
      openAiRequest = { url, options };
      return response(200, { output: [{ type: "message", content: [{ type: "output_text", text: "Plants convert light energy." }] }] });
    }
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.answer, "Plants convert light energy.");
  assert.equal(openAiRequest.options.headers.Authorization, "Bearer test-secret");
  assert.equal(JSON.parse(openAiRequest.options.body).input, "Explain photosynthesis.");
});

test("OpenAI errors are converted to a safe 502 response", async () => {
  const result = await invoke({
    headers: { Authorization: "Bearer valid-token" },
    bodyJson: { message: "Explain gravity" },
    fetchMock: async url => url.endsWith("/v1/user") ? response(200, {}) : response(429, { error: "private upstream detail" })
  });
  assert.equal(result.status, 502);
  assert.equal(JSON.stringify(result.body).includes("private upstream detail"), false);
});

test("environment is restored after the suite", () => {
  for (const key of ["NHOST_SUBDOMAIN", "NHOST_REGION", "OPENAI_API_KEY", "OPENAI_MODEL"]) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});
