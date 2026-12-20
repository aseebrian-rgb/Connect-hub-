async function verifyUser(jwt) {
  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  if (!endpoint || !projectId || !jwt) return false;

  const response = await fetch(`${endpoint.replace(/\/$/, "")}/account`, {
    method: "GET",
    headers: {
      "X-Appwrite-Project": projectId,
      "X-Appwrite-JWT": jwt
    },
    signal: AbortSignal.timeout(10000)
  });
  return response.ok;
}

export default async ({ req, res, log, error }) => {
  if (req.method === "GET") {
    return res.json({
      service: "ConnectHub AI",
      status: "ready",
      configured: Boolean(
        process.env.OPENAI_API_KEY &&
        process.env.OPENAI_MODEL &&
        process.env.APPWRITE_ENDPOINT &&
        process.env.APPWRITE_PROJECT_ID
      )
    });
  }

  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed. Use POST." }, 405);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model || !process.env.APPWRITE_ENDPOINT || !process.env.APPWRITE_PROJECT_ID) {
    error("ConnectHub AI is missing one or more required server environment variables.");
    return res.json({ error: "AI service is not configured yet." }, 503);
  }

  // Never allow anonymous callers to spend the project's OpenAI quota.
  // The browser must pass the short-lived JWT created by the signed-in Appwrite session.
  const headers = req.headers || {};
  const jwt = headers["x-appwrite-user-jwt"] || headers["X-Appwrite-User-JWT"];
  try {
    if (!(await verifyUser(jwt))) {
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
  if (message.length > 8000) {
    return res.json({ error: "Message is too long. Maximum length is 8000 characters." }, 413);
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        instructions: "You are ConnectHub's academic learning assistant. Help students understand concepts clearly. Do not invent university records, timetables, grades, or official notices.",
        input: message
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();
    if (!response.ok) {
      error(`OpenAI request failed with status ${response.status}.`);
      return res.json({ error: "The AI service could not complete the request." }, 502);
    }

    const answer = (data.output || [])
      .filter((item) => item.type === "message")
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === "output_text")
      .map((item) => item.text)
      .join("\n")
      .trim();

    if (!answer) {
      log("OpenAI returned no text output.");
      return res.json({ error: "No answer was returned. Please try again." }, 502);
    }
    return res.json({ answer });
  } catch (err) {
    error(`ConnectHub AI request failed: ${err?.message || "unknown error"}`);
    return res.json({ error: "The AI service is temporarily unavailable." }, 500);
  }
};
