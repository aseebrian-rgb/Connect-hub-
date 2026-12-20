# ConnectHub AI Appwrite Function

This function keeps the OpenAI API key on the server and verifies the caller's Appwrite user session before making a billable OpenAI request. Never place API keys in website JavaScript or commit them to GitHub.

## Appwrite configuration

- Root directory: `functions/connecthub-ai`
- Runtime: Node.js 22 (or the newest Node.js runtime offered by your Appwrite project)
- Entrypoint: `src/main.js`
- Build command: `npm install`

## Required function environment variables

Set these in the Appwrite Function's Environment variables:

- `OPENAI_API_KEY`: your private OpenAI API key
- `OPENAI_MODEL`: an API model enabled for your OpenAI account
- `APPWRITE_ENDPOINT`: `https://fra.cloud.appwrite.io/v1`
- `APPWRITE_PROJECT_ID`: `6b05a3a3001963e322ab`

Do not send secret values in chat or commit them to GitHub.

## HTTP interface

- `GET /`: reports service status and whether required server configuration exists. It does not expose secret values.
- `POST /`: expects JSON such as `{"message":"Explain Newton's second law."}` and returns `{"answer":"..."}`.
- Every POST must include the signed-in user's short-lived Appwrite JWT in the `X-Appwrite-User-JWT` header. The function verifies that token against the configured Appwrite project's `/account` endpoint before using the OpenAI API.
- Anonymous, expired or invalid sessions receive HTTP 401. Messages over 8,000 characters are rejected. The upstream OpenAI request has a 30-second timeout.

## Frontend integration requirement

After a user signs in, obtain a fresh Appwrite JWT from the authenticated account session and pass it as `X-Appwrite-User-JWT` when invoking this function. Do not send an Appwrite API key or the OpenAI API key from the browser.

The function does not access Appwrite databases and must not be used to retrieve private academic records. Academic database reads and writes remain disabled until university-scoped authorization is implemented and verified.
