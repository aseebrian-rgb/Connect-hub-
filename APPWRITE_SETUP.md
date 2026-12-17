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

- `id` — required custom identifier column
- `Lecture_id` — unique lecture record identifier
- `Lecturer_id` — authenticated Appwrite user ID
- `title`
- `course_id` — course/unit reference; the frontend's `course` value is mapped to this column and the unsupported alias is removed
- `time`
- `meetingLink` — optional external meeting URL
- `description` — includes the scheduled date because the known table schema has no separate date column
- `status`

Appwrite manages `$id`, `$createdAt` and `$updatedAt`; do not create those as custom columns.

## Permissions and platform

1. In Appwrite Console, open the existing project and add the deployed website hostname as a Web platform. The current site hostname is `connect-hub-l5tx.appwrite.network`.
2. Confirm that the signed-in Users role has read permission on the tables the app loads and create permission on the tables it writes.
3. For production, restrict create/update permissions by role and university. Do not leave broad write permissions enabled.
4. Never put an Appwrite API key or OpenAI API key in browser JavaScript.

## What the current code does

- Appwrite email/password registration and sign-in use the configured project.
- The frontend checks whether Appwrite is reachable; a signed-in database read is needed to verify table permissions.
- Lecture, material, timetable, assignment and examination forms attempt cloud saves and show the actual Appwrite error if a save fails.
- Live lecture scheduling stores a meeting URL. In-app audio/video streaming, recording, captions and transcripts are not implemented yet.
- Profile and verification records remain device-local previews. The backend deliberately refuses to store them in the shared Users table until a user-scoped schema and access rules are configured.
- New accounts requesting lecturer or administrator access receive student-level UI access only. The requested role is not treated as approved; a trusted server-side university approval workflow is still required before staff privileges can be enabled.
- Some other workflows are still local previews or metadata-only. A green frontend build does not prove that Appwrite permissions and every table schema are correct.
