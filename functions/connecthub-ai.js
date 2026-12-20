const MAX_MESSAGE_LENGTH = 8000;
const AUTH_TIMEOUT_MS = 10000;
const OPENAI_TIMEOUT_MS = 30000;

export async function verifyUser(jwt, env = process.env, fetchImpl = fetch) {
  if (typeof jwt !== "string" || !jwt.trim()) return false;
  const subdomain = env.NHOST_SUBDOMAIN;
  const region = env.NHOST_REGION;
  if (!subdomain || !region) return false;
  const response = await fetchImpl(`https://${subdomain}.auth.${region}.nhost.run/v1/user`, {
    method: "GET",
    headers: { Authorization: `Bearer ${jwt}` },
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

export default async (req, res) => {
  const env = process.env;
  const configured = Boolean(env.OPENAI_API_KEY && env.OPENAI_MODEL && env.NHOST_SUBDOMAIN && env.NHOST_REGION);
  if (req.method === "GET") {
    return res.status(configured ? 200 : 503).json({
      service: "ConnectHub AI",
      status: configured ? "ready" : "not_configured"
    });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }
  if (!configured) {
    return res.status(503).json({ error: "AI service is not configured yet." });
  }

  const authorization = req.headers?.authorization || "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  try {
    if (!(await verifyUser(jwt, env))) {
      return res.status(401).json({ error: "Sign in to use the ConnectHub learning assistant." });
    }
  } catch {
    return res.status(401).json({ error: "Your session could not be verified. Please sign in again." });
  }

  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Send a non-empty message field." });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(413).json({ error: `Message is too long. Maximum length is ${MAX_MESSAGE_LENGTH} characters.` });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        store: false,
        max_output_tokens: 1200,
        instructions: "You are ConnectHub's academic learning assistant. Help students understand concepts clearly. Do not invent university records, timetables, grades, or official notices. If a question depends on a student's private university records, explain that you cannot access those records.",
        input: message.trim()
      }),
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS)
    });
    let data;
    try { data = await response.json(); }
    catch { return res.status(502).json({ error: "The AI service returned an invalid response. Please try again." }); }
    if (!response.ok) return res.status(502).json({ error: "The AI service could not complete the request." });
    const answer = extractOutputText(data);
    if (!answer) return res.status(502).json({ error: "No answer was returned. Please try again." });
    return res.status(200).json({ answer });
  } catch {
    return res.status(500).json({ error: "The AI service is temporarily unavailable." });
  }
};
