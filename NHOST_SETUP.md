# ConnectHub Nhost setup

## Existing project

- Provider: Nhost
- Project subdomain: `nnbjevwiokgzihjeeibp`
- Region: Frankfurt, Germany (`eu-central-1`)
- SDK: `@nhost/nhost-js` 4.10.0
- Frontend adapter: `nhost-backend.js`

The browser SDK uses the public project subdomain and region. No admin secret, database password, or OpenAI API key belongs in frontend code.

## Authentication

The frontend uses Nhost email/password sign-up and sign-in. Nhost's default email verification setting may require users to verify their address before they can sign in. The deployed app origin must be included in Nhost Auth client URL / allowed redirect URLs.

For Google or GitHub sign-in, configure the provider credentials in Nhost Auth settings. OAuth client secrets must remain in Nhost's provider settings and must never be committed to this repository.

## Data policy

Academic records remain device-only. No cloud reads, writes, file uploads, or cloud backups are enabled. Do not create client-side GraphQL mutations for student records unless the product owner explicitly changes this storage decision and the required university-level permissions have been designed and tested.

## Health check

The frontend calls a harmless GraphQL `__typename` query to confirm the Nhost GraphQL endpoint is reachable. This does not prove that academic tables, permissions, or multi-user workflows exist.

## AI function

The AI handler verifies the bearer token against the Nhost Auth `/v1/user` endpoint. The frontend adapter invokes it at `/connecthub-ai`. It still requires deployment through the Nhost-connected Git branch and server-side `OPENAI_API_KEY` plus `OPENAI_MODEL` configuration before it can be considered operational. Set `NHOST_SUBDOMAIN`, `NHOST_REGION`, `OPENAI_API_KEY`, and `OPENAI_MODEL` as server-side environment variables only.
