const MAX_MESSAGE_LENGTH = 8000;
const AUTH_TIMEOUT_MS = 10000;
const OPENAI_TIMEOUT_MS = 30000;

function getHeader(headers, name) {
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers || {})) {
    if (key.toLowerCase() === target) return Array.isArray(value) ? value[0] : value;
  }
  return "";
}

export async function verifyUser(jwt, env = process.env, fetchImpl = fetch) {
  if (typeof jwt !== "string" || !jwt.trim()) return false;
  const endpoint = env.APPWRITE_ENDPOINT;
  const projectId = env.APPWRITE_PROJECT_ID;
  if (!endpoint || !projectId) return false;

  const response = await fetchImpl(`${endpoint.replace(/\/$/, "")}/account`, {
    method: "GET",
    headers: {
      "X-Appwrite-Project": projectId,
      "X-Appwrite-JWT": jwt
    },
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS)
  });
  return response.ok;
}

function extractOutputText(data) {
  return (Array.isArray(data?.output) ? data.output : [])
    .filter(item => item?.type === "message")
    .flatMap(item => Array.isArray(item.content) ? item.content : [])
    .filter(item => item?.type === "output_text" && typeof item.text === "string")
    .map(item => item.text)
    .join("\n")
    .trim();
}

export default async ({ req, res, log = () => {}, error = () => {} }) => {
  const env = process.env;
  const configured = Boolean(
    env.OPENAI_API_KEY && env.OPENAI_MODEL &&
    env.APPWRITE_ENDPOINT && env.APPWRITE_PROJECT_ID
  );

  if (req.method === "GET") {
    return res.json({ service: "ConnectHub AI", status: configured ? "ready" : "not_configured" }, configured ? 200 : 503);
  }
  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed. Use POST." }, 405);
  }
  if (!configured) {
    error("ConnectHub AI is missing one or more required server environment variables.");
    return res.json({ error: "AI service is not configured yet." }, 503);
  }

  const jwt = getHeader(req.headers, "x-appwrite-user-jwt");
  try {
    if (!(await verifyUser(jwt, env))) {
      return res.json({ error: "Sign in to use the ConnectHub learning assistant." }, 401);
    }
  } catch (authError) {
    error(`Appwrite user-token verification failed: ${authError?.message || "unknown error"}`);
    return res.json({ error: "Your session could not be verified. Please sign in again." }, 401);
  }

  const message = req.bodyJson?.message;
  if (typeof message !== "string" || !message.trim()) {
    return res.json({ error: "Send a non-empty message field." }, 400);
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.json({ error: `Message is too long. Maximum length is ${MAX_MESSAGE_LENGTH} characters.` }, 413);
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        instructions: "You are ConnectHub's academic learning assistant. Help students understand concepts clearly. Do not invent university records, timetables, grades, or official notices. If a question depends on a student's private university records, explain that you cannot access those records.",
        input: message.trim()
      }),
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS)
    });

    let data;
    try { data = await response.json(); }
    catch {
      error("OpenAI returned a non-JSON response.");
      return res.json({ error: "The AI service returned an invalid response. Please try again." }, 502);
    }
    if (!response.ok) {
      error(`OpenAI request failed with status ${response.status}.`);
      return res.json({ error: "The AI service could not complete the request." }, 502);
    }

    const answer = extractOutputText(data);
    if (!answer) {
      log("OpenAI returned no text output.");
      return res.json({ error: "No answer was returned. Please try again." }, 502);
    }
    return res.json({ answer }, 200);
  } catch (err) {
    error(`ConnectHub AI request failed: ${err?.message || "unknown error"}`);
    return res.json({ error: "The AI service is temporarily unavailable." }, 500);
  }
};
