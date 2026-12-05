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
