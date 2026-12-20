# ConnectHub Nhost setup

## Existing project

- Provider: Nhost
- Project subdomain: `nnbjevwiokgzihjeeibp`
- Region: Frankfurt, Germany (`eu-central-1`)
- SDK: `@nhost/nhost-js` 4.10.0
- Frontend adapter: `nhost-backend.js`

The browser SDK uses the public project subdomain and region. No admin secret, database password, or OpenAI API key belongs in frontend code.

## Multi-university data model

ConnectHub is one platform with a separate academic workspace for each university. A user joins a university through a membership record; approval is required before access to that university's academic workspace.

The migration at `nhost/migrations/default/20261221000000_university_multitenancy/up.sql` creates:
- universities and university memberships (student, lecturer, university admin, super admin; pending/approved/rejected/suspended states);
- university-scoped courses, learning materials, announcements, discussions, discussion posts and timetable events;
- composite foreign keys that reject linking a course, discussion or material to a different university.

Published learning materials and announcements are intended to be visible to approved members of their own university. Drafts and write operations are restricted to authorized university staff. Private messages, credentials, personal profile details and individual exam results are not made public by this academic-content model.

**Important deployment gate:** applying the SQL migration alone does not make the data safe to expose. Before tracking/exposing these tables through Hasura GraphQL, configure and verify Hasura row permissions for every table and role. At minimum, student and lecturer SELECT permissions must require an approved `university_memberships` row for the same `X-Hasura-User-Id` and `university_id`; students must not insert or update university-wide materials, announcements, courses or timetable records. Restrict membership approval and university creation to authorized administrators. Never grant unrestricted `public` role access. Test cross-university reads and writes with two separate test users before enabling production access.

The migration is schema groundwork, not proof that GraphQL permissions or live multi-user workflows are deployed.

## Authentication

The frontend uses Nhost email/password sign-up and sign-in. Nhost's default email verification setting may require users to verify their address before they can sign in. The deployed app origin must be included in Nhost Auth client URL / allowed redirect URLs.

For Google or GitHub sign-in, configure the provider credentials in Nhost Auth settings. OAuth client secrets must remain in Nhost's provider settings and must never be committed to this repository.

## Health check

The frontend calls a harmless GraphQL `__typename` query to confirm the Nhost GraphQL endpoint is reachable. This does not prove that academic tables, permissions, or multi-user workflows exist.

## AI function

The AI handler verifies the bearer token against the Nhost Auth `/v1/user` endpoint. The frontend adapter invokes it at `/connecthub-ai`. It still requires deployment through the Nhost-connected Git branch and server-side `OPENAI_API_KEY` plus `OPENAI_MODEL` configuration before it can be considered operational. Set `NHOST_SUBDOMAIN`, `NHOST_REGION`, `OPENAI_API_KEY`, and `OPENAI_MODEL` as server-side environment variables only.
