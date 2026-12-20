# ConnectHub AI handler

The handler keeps the OpenAI API key on the server and verifies a caller's Nhost access token against the Nhost Auth user endpoint before making a billable OpenAI request.

## Required server environment variables

- `NHOST_SUBDOMAIN`
- `NHOST_REGION` (currently `eu-central-1`)
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

Never place secrets in website JavaScript or commit them to GitHub.

## HTTP contract

- `GET` reports whether required server configuration exists.
- `POST` expects JSON containing a non-empty `message` field.
- The request must include `Authorization: Bearer <Nhost access token>`.
- The token is verified with `GET https://<subdomain>.auth.<region>.nhost.run/v1/user`.
- Invalid or missing sessions receive HTTP 401.
- Messages over 8,000 characters are rejected.
- The OpenAI request has a 30-second timeout.

## Deployment status

The authentication verifier and automated tests have been migrated to Nhost. Deployment as an Nhost Function and frontend invocation are not yet complete. Do not treat this handler as a live feature until both steps have been completed and tested.
