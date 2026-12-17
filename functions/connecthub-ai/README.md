# ConnectHub AI Appwrite Function

This function keeps the OpenAI API key on the server. Never place API keys in website JavaScript or commit them to GitHub.

## Appwrite configuration

- Root directory: `functions/connecthub-ai`
- Runtime: Node.js 22 (or the newest Node.js runtime offered by your Appwrite project)
- Entrypoint: `src/main.js`
- Build command: `npm install`
- Execute permission: authenticated users only (Appwrite `users` role); do not grant `any` or public execution.

The handler additionally requires both Appwrite's server-injected `x-appwrite-user-id` and `x-appwrite-user-jwt` request headers. It never trusts a user ID supplied in the request body. Keep Appwrite's execution permission restricted as well; the header check is defense in depth, not a replacement for platform permissions.

## Required function environment variables

Set these in the Appwrite Function's Environment variables:

- `OPENAI_API_KEY`: your private OpenAI API key
- `OPENAI_MODEL`: an API model enabled for your OpenAI account

Do not send either value in chat or commit them to GitHub.

## HTTP interface

- `GET /`: returns a generic service status and does not reveal whether secrets are configured.
- `POST /`: requires an authenticated Appwrite Function execution and JSON such as `{"message":"Explain Newton's second law."}`; returns `{"answer":"..." }`.
- POST requests without both authenticated Appwrite identity and user JWT receive HTTP 401 before any OpenAI request is made.
- Prompts are limited to 8,000 characters.

The function does not access Appwrite databases and does not currently enforce university/course eligibility, durable per-user rate limits, quotas, or spending controls. Appwrite's authenticated execution permission and identity check prevent anonymous use, but they do not provide abuse-resistant quotas or prove that a caller is an approved student.

## Release requirements

Before public production use:
1. Set Execute permission to authenticated users only in the Appwrite Function settings.
2. Add durable per-user and global rate limits, request quotas and spending alerts.
3. Validate the user's approved ConnectHub role/university from a trusted server-controlled record before enabling institution-specific AI features.
4. Test anonymous, expired-session, cross-university and high-volume requests.
5. Confirm the deployed function build succeeds and test an authenticated request against the deployed endpoint.

Do not enable the AI feature for public production until these controls and live tests are complete.
