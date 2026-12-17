export default async ({ req, res, log, error }) => {
  // Appwrite injects this identity header for authenticated Function executions.
  // Keep the Function's Execute permission restricted to authenticated users as
  // well; this check is defense in depth, not a substitute for that setting.
  const headers = req.headers || {};
  const userId = headers["x-appwrite-user-id"] || headers["X-Appwrite-User-Id"];
  const userJwt = headers["x-appwrite-user-jwt"] || headers["X-Appwrite-User-Jwt"];

  if (req.method === "GET") {
    return res.json({ service: "ConnectHub AI", status: "available" });
  }

  if (req.method !== "POST") {
    return res.json({ error: "Method not allowed. Use POST." }, 405);
  }

  if (typeof userId !== "string" || !userId.trim() || typeof userJwt !== "string" || !userJwt.trim()) {
    return res.json({ error: "Sign in to use the ConnectHub AI assistant." }, 401);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;

  if (!apiKey || !model) {
    error("Missing OPENAI_API_KEY or OPENAI_MODEL environment variable.");
    return res.json({ error: "AI service is not configured yet." }, 503);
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
      })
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
