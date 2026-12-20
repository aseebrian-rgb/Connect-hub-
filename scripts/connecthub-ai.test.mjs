import test from "node:test";
import assert from "node:assert/strict";
import handler, { verifyUser } from "../functions/connecthub-ai.js";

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
function invoke({ method = "POST", headers = {}, body = {}, fetchMock } = {}) {
  configure();
  globalThis.fetch = fetchMock || (async () => response(200, {}));
  let result;
  const res = {
    status(code) { result = { status: code }; return this; },
    json(data) { result.body = data; return result; }
  };
  return handler({ method, headers, body }, res).then(() => result);
}

test("health check reports configuration without exposing secrets", async () => {
  const result = await invoke({ method: "GET" });
  assert.equal(result.status, 200);
  assert.equal(result.body.status, "ready");
  assert.equal(JSON.stringify(result.body).includes("test-secret"), false);
});

test("unsupported methods are rejected", async () => {
  const result = await invoke({ method: "DELETE" });
  assert.equal(result.status, 405);
});

test("missing bearer token is rejected without upstream requests", async () => {
  let calls = 0;
  const result = await invoke({ fetchMock: async () => { calls++; return response(200, {}); } });
  assert.equal(result.status, 401);
  assert.equal(calls, 0);
});

test("Nhost token verification checks the correct project auth endpoint", async () => {
  const valid = await verifyUser("token", {
    NHOST_SUBDOMAIN: "connecthub-test",
    NHOST_REGION: "eu-central-1"
  }, async (url, options) => {
    assert.equal(url, "https://connecthub-test.auth.eu-central-1.nhost.run/v1/user");
    assert.equal(options.headers.Authorization, "Bearer token");
    return response(200, { id: "user-id" });
  });
  assert.equal(valid, true);
});

test("Nhost verification fails closed without configuration or valid token", async () => {
  assert.equal(await verifyUser("", { NHOST_SUBDOMAIN: "x", NHOST_REGION: "eu-central-1" }), false);
  assert.equal(await verifyUser("token", {}, async () => { throw new Error("must not run"); }), false);
  assert.equal(await verifyUser("token", { NHOST_SUBDOMAIN: "x", NHOST_REGION: "eu-central-1" }, async () => response(401, {})), false);
});

test("empty messages are rejected after authentication", async () => {
  const result = await invoke({
    body: { message: " " },
    headers: { authorization: "Bearer token" },
    fetchMock: async () => response(200, {})
  });
  assert.equal(result.status, 400);
});

test("oversized messages are rejected before OpenAI is called", async () => {
  let openAiCalls = 0;
  const result = await invoke({
    body: { message: "x".repeat(8001) },
    headers: { authorization: "Bearer token" },
    fetchMock: async url => {
      if (url.endsWith("/v1/user")) return response(200, {});
      openAiCalls++;
      return response(200, {});
    }
  });
  assert.equal(result.status, 413);
  assert.equal(openAiCalls, 0);
});

test("authenticated request returns AI text and keeps API key server-side", async () => {
  let openAiRequest;
  const result = await invoke({
    body: { message: " Explain photosynthesis. " },
    headers: { authorization: "Bearer token" },
    fetchMock: async (url, options) => {
      if (url.endsWith("/v1/user")) return response(200, { id: "user-id" });
      openAiRequest = { url, options };
      return response(200, { output: [{ type: "message", content: [{ type: "output_text", text: "Plants convert light energy." }] }] });
    }
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.answer, "Plants convert light energy.");
  assert.equal(openAiRequest.options.headers.Authorization, "Bearer test-secret");
  const requestBody = JSON.parse(openAiRequest.options.body);
  assert.equal(requestBody.input, "Explain photosynthesis.");
  assert.equal(requestBody.store, false);
  assert.equal(requestBody.max_output_tokens, 1200);
});

test("OpenAI errors are converted to safe responses", async () => {
  const result = await invoke({
    headers: { authorization: "Bearer token" },
    body: { message: "Explain gravity" },
    fetchMock: async url => url.endsWith("/v1/user") ? response(200, {}) : response(429, { error: "private detail" })
  });
  assert.equal(result.status, 502);
  assert.equal(JSON.stringify(result.body).includes("private detail"), false);
});

test("environment is restored after tests", () => {
  for (const key of ["NHOST_SUBDOMAIN", "NHOST_REGION", "OPENAI_API_KEY", "OPENAI_MODEL"]) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});
