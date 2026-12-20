import test from "node:test";
import assert from "node:assert/strict";
import handler, { verifyUser } from "../src/main.js";

const originalEnv = { ...process.env };
function configure() {
  process.env.APPWRITE_ENDPOINT = "https://fra.cloud.appwrite.io/v1";
  process.env.APPWRITE_PROJECT_ID = "connecthub-test-project";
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

test("missing JWT is rejected without calling upstream services", async () => {
  let calls = 0;
  const result = await invoke({ fetchMock: async () => { calls++; return response(200, {}); } });
  assert.equal(result.status, 401);
  assert.equal(calls, 0);
});

test("Appwrite verification fails closed for invalid JWT", async () => {
  const valid = await verifyUser("bad-token", {
    APPWRITE_ENDPOINT: "https://fra.cloud.appwrite.io/v1",
    APPWRITE_PROJECT_ID: "project"
  }, async () => response(401, {}));
  assert.equal(valid, false);
});

test("Appwrite verification rejects absent configuration", async () => {
  assert.equal(await verifyUser("token", {}, async () => { throw new Error("must not run"); }), false);
});

test("empty messages are rejected after authentication", async () => {
  const result = await invoke({
    bodyJson: { message: " " },
    headers: { "X-Appwrite-User-JWT": "valid-token" },
    fetchMock: async url => url.endsWith("/account") ? response(200, {}) : response(200, {})
  });
  assert.equal(result.status, 400);
});

test("oversized messages are rejected before OpenAI is called", async () => {
  let openAiCalls = 0;
  const result = await invoke({
    bodyJson: { message: "x".repeat(8001) },
    headers: { "x-appwrite-user-jwt": "valid-token" },
    fetchMock: async url => {
      if (url.endsWith("/account")) return response(200, {});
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
    headers: { "X-APPWRITE-USER-JWT": "valid-token" },
    fetchMock: async (url, options) => {
      if (url.endsWith("/account")) return response(200, {});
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
    headers: { "x-appwrite-user-jwt": "valid-token" },
    bodyJson: { message: "Explain gravity" },
    fetchMock: async url => url.endsWith("/account") ? response(200, {}) : response(429, { error: "private upstream detail" })
  });
  assert.equal(result.status, 502);
  assert.equal(JSON.stringify(result.body).includes("private upstream detail"), false);
});

test("environment is restored after the suite", () => {
  for (const key of ["APPWRITE_ENDPOINT", "APPWRITE_PROJECT_ID", "OPENAI_API_KEY", "OPENAI_MODEL"]) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});
