# ConnectHub

A responsive university learning platform for students and lecturers.

## Backend provider

ConnectHub authentication now uses Nhost.

- Project subdomain: configured in `nhost-backend.js`
- Region: Frankfurt, Germany (`eu-central-1`)
- SDK: `@nhost/nhost-js` 4.10.0
- Authentication: email/password sign-up, sign-in and persisted sessions
- Service check: authenticated GraphQL endpoint health query

## Data-storage decision

Academic workspace data remains on the user's device only. Cloud synchronization and backup are disabled. This includes learning materials, timetable entries, assignments, examination notices, discussions and profile photos. The Nhost connection is used for account authentication and service reachability only.

## Implemented frontend

- Student and lecturer-facing workspace screens.
- Learning materials, lectures, timetable, assignments and examination interfaces.
- Attendance, discussions, notifications, profile and support screens.
- English, Kiswahili and French core interface translations.
- Responsive mobile navigation, accessibility preferences and offline app shell.
- Account-separated local workspace storage and device export/restore controls.
- Local file attachments stored in IndexedDB.

## Important limitations

- Nhost authentication is wired in the frontend, but a real sign-up/sign-in test against the live project is still required.
- Academic records are not synchronized to Nhost, by design.
- University identity verification and administrator approval are not yet server-enforced.
- Lecturer/student authorization, course enrolment, messages, attendance, assignment submissions and examinations are not production multi-user services.
- Live lecture scheduling currently stores data locally; real multi-user persistence and video streaming are not implemented.
- The ConnectHub AI handler verifies Nhost bearer tokens and the frontend backend adapter calls the `/connecthub-ai` function. Deployment and server-side `OPENAI_API_KEY` / `OPENAI_MODEL` configuration are still required before it can run.
- Do not use this release for official student records or sensitive institutional data until server-side authorization and end-to-end tests are complete.

## Build and checks

- `npm test`
- `npm run build`
- Build output: `dist`
