# ConnectHub AI Appwrite Function

This function keeps the OpenAI API key on the server. Never place API keys in the website JavaScript or commit them to GitHub.

## Appwrite configuration

- Root directory: `functions/connecthub-ai`
- Runtime: Node.js 22 (or the newest Node.js runtime offered by your Appwrite project)
- Entrypoint: `src/main.js`
- Build command: `npm install`

## Required function environment variables

Set these in the Appwrite Function's Environment variables:

- `OPENAI_API_KEY`: your private OpenAI API key
- `OPENAI_MODEL`: an API model enabled for your OpenAI account

Do not send either value in chat or commit them to GitHub.

## HTTP interface

- `GET /`: reports whether the required environment variables are configured.
- `POST /`: expects JSON such as `{"message":"Explain Newton's second law."}` and returns `{"answer":"..." }`.

The function does not access Appwrite databases yet. Database access and user authorization must be configured separately before using it for student records or private academic data.

## Important: not production-safe yet

The current HTTP handler does not verify a signed-in Appwrite user and does not implement per-user rate limits, quotas or spending controls. Keeping the OpenAI key server-side protects the secret, but does not prevent anonymous callers from consuming API credits if the function is publicly executable.

Do not enable this function for public production use until Appwrite function execution permissions restrict the intended audience, the handler validates the caller's Appwrite identity server-side, and abuse controls are tested. Never trust a user ID supplied in the request body. The GET status endpoint also reveals whether the function environment is configured; restrict access or remove that status detail before public launch.
