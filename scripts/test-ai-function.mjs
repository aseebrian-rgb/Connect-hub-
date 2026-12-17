import test from "node:test";
import assert from "node:assert/strict";
import handler from "../functions/connecthub-ai/src/main.js";

const originalFetch = globalThis.fetch;
const originalKey = process.env.OPENAI_API_KEY;
const originalModel = process.env.OPENAI_MODEL;

function responseRecorder() {
  return {
    status: null,
    body: null,
    json(body, status = 200) {
      this.body = body;
      this.status = status;
      return { body, status };
    }
  };
}

test("GET reports service configuration without exposing credentials", async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  const res = responseRecorder();
  await handler({ req: { method: "GET" }, res, log() {}, error() {} });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { service: "ConnectHub AI", status: "available" });
});

test("POST rejects unauthenticated requests before calling OpenAI", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("must not be called"); };
  const res = responseRecorder();
  await handler({ req: { method: "POST", headers: {}, bodyJson: { message: "Help me study." } }, res, log() {}, error() {} });
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, { error: "Sign in to use the ConnectHub AI assistant." });
  assert.equal(called, false);
});

test("POST rejects an identity header without an Appwrite user JWT", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("must not be called"); };
  const res = responseRecorder();
  await handler({ req: { method: "POST", headers: { "x-appwrite-user-id": "student-1", "x-appwrite-user-jwt": "test-user-jwt" }, bodyJson: { message: "Help me study." } }, res, log() {}, error() {} });
  assert.equal(res.status, 401);
  assert.equal(called, false);
});

test("POST rejects unsupported methods and empty prompts", async () => {
  const methodRes = responseRecorder();
  await handler({ req: { method: "PUT" }, res: methodRes, log() {}, error() {} });
  assert.equal(methodRes.status, 405);

  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  const emptyRes = responseRecorder();
  await handler({ req: { method: "POST", headers: { "x-appwrite-user-id": "student-1", "x-appwrite-user-jwt": "test-user-jwt" }, bodyJson: { message: "  " } }, res: emptyRes, log() {}, error() {} });
  assert.equal(emptyRes.status, 400);
});

test("POST rejects oversized prompts before calling OpenAI", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("must not be called"); };
  const res = responseRecorder();
  await handler({ req: { method: "POST", headers: { "x-appwrite-user-id": "student-1", "x-appwrite-user-jwt": "test-user-jwt" }, bodyJson: { message: "x".repeat(8001) } }, res, log() {}, error() {} });
  assert.equal(res.status, 413);
  assert.equal(called, false);
});

test("POST sends the configured model and returns generated text", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      async json() {
        return { output: [{ type: "message", content: [{ type: "output_text", text: "Study the concept step by step." }] }] };
      }
    };
  };
  const res = responseRecorder();
  await handler({ req: { method: "POST", headers: { "x-appwrite-user-id": "student-1", "x-appwrite-user-jwt": "test-user-jwt" }, bodyJson: { message: "Explain refraction." } }, res, log() {}, error() {} });
  assert.equal(request.url, "https://api.openai.com/v1/responses");
  assert.equal(request.options.headers.Authorization, "Bearer test-key");
  assert.equal(JSON.parse(request.options.body).model, "test-model");
  assert.deepEqual(res.body, { answer: "Study the concept step by step." });
});

test("POST converts provider errors into a safe response", async () => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  globalThis.fetch = async () => ({ ok: false, status: 429, async json() { return { error: "private provider detail" }; } });
  const res = responseRecorder();
  await handler({ req: { method: "POST", headers: { "x-appwrite-user-id": "student-1", "x-appwrite-user-jwt": "test-user-jwt" }, bodyJson: { message: "Help me study." } }, res, log() {}, error() {} });
  assert.equal(res.status, 502);
  assert.deepEqual(res.body, { error: "The AI service could not complete the request." });
});

test.after(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
  if (originalModel === undefined) delete process.env.OPENAI_MODEL;
  else process.env.OPENAI_MODEL = originalModel;
});
