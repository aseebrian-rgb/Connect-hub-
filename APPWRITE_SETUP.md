# ConnectHub Appwrite setup and current table map

ConnectHub uses Appwrite TablesDB with the existing project and database. Do not create duplicate tables or replace the existing database.

- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Project ID: `6b05a3a3001963e322ab`
- Database ID: `6b05a6e5002eaec84fb3`

## Existing table IDs

These IDs are already configured in `appwrite-backend.js`. Each Appwrite table ID must match exactly.

| Table | Appwrite table ID |
|---|---|
| Users | `6b1450e5000f3f50c5cd` |
| Lectures | `6b145bc1003ce5fc619e` |
| Live lecture sessions | `6b1550a7001cae3b73cd` |
| Lecture attendance | `6b1555ad002ee79d89ae` |
| Examinations | `6b15489000390729d534` |
| Exam questions | `6b154b86003917945fe7` |
| Enrolment | `6b1546970014fb2a97ef` |
| Discussion replies | `6b154ff3002a0bc7b3d0` |
| Discussion | `6b154eb20023c1edd89d` |
| Courses | `6b14563100003f09a6ad` |
| Academic calendar | `6b15612a003555296e31` |
| Attendance | `6b1465840022bd93265c` |
| Assignment | `6b145e2a0030c5dbe220` |
| Announcement | `6b155fbe002be2965d74` |
| Examination results | `6b154d8a0033df031f9d` |
| Payment | `6b15575b0029e325282e` |
| Learning materials | `6b1466940017c48c75b2` |
| Timetable | `6b14623300133c0bcccd` |
| Submission | `6b14602e000ec70e2fb5` |
| Messages | `6b1469aa00364019447d` |
| Notification | `6b1467d6002b24e6c81f` |
| Universities | `6b1453ff002b0d6d2fc0` |

Support Tickets has not been created yet. The code intentionally does not try to read or write a made-up table ID for it.

## Lectures table columns

The current frontend sends the following exact, case-sensitive Appwrite columns:

- `Lecture_id` — unique lecture record identifier
- `Lecturer_id` — authenticated Appwrite user ID
- `title`
- `course`
- `time`
- `meetingLink` — optional external meeting URL
- `description` — includes the scheduled date because the known table schema has no separate date column
- `status`

Appwrite manages `$id`, `$createdAt` and `$updatedAt`; do not create those as custom columns.

## Permissions and platform

1. In Appwrite Console, open the existing project and add the deployed website hostname as a Web platform. The current site hostname is `connect-hub-l5tx.appwrite.network`.
2. Do not grant broad authenticated-user read access to academic tables. Automatic browser bulk hydration is currently disabled because the app does not yet apply verified user/course/university filters.
3. Define table-level and row-level permissions from `docs/DATA_ACCESS_POLICY.md`, using the actual Appwrite column IDs and relationships. Do not invent columns or grant broad write permissions to all authenticated users.
4. Before enabling a feature's cloud reads, implement trusted scope filters and test with at least two students and two universities. Verify that one account cannot read or alter another account's private records.
5. Never put an Appwrite API key or OpenAI API key in browser JavaScript.

## What the current code does

- Appwrite email/password registration and sign-in use the configured project.
- The frontend checks whether Appwrite is reachable; the signed-in database read probe checks only basic access to one Lectures row. It does not prove university isolation or permission correctness.
- Automatic academic-table hydration is deliberately paused until feature-specific, server-validated access scopes are implemented and tested.
- Academic records, discussions, messages, submissions, timetable, support requests and private profile details are device-only. They are not backed up to Appwrite. Profile pictures are the explicitly shared Storage exception.
- Live lecture scheduling is currently a local/device-only workflow; the generated meeting URL does not prove that a hosted ConnectHub streaming service exists. In-app audio/video streaming, recording, captions and transcripts are not implemented yet.
- Some other workflows are still local previews or metadata-only. A green frontend build does not prove that Appwrite permissions and every table schema are correct.

## ConnectHub AI Function

The AI Function source is in `functions/connecthub-ai`. Configure its root directory as `functions/connecthub-ai`, entrypoint `src/main.js`, Node.js 22 runtime, and build command `npm install`. Set Execute permission to authenticated users only (never `any`). Configure `OPENAI_API_KEY` and `OPENAI_MODEL` as server-side environment variables. The handler requires both Appwrite's injected `x-appwrite-user-id` and `x-appwrite-user-jwt` headers. The Function Execute permission must still be restricted to authenticated users; the handler check is defense in depth, not a substitute for that platform setting. See `functions/connecthub-ai/README.md` for remaining production controls. The Function has not yet passed a confirmed live deployment test.
