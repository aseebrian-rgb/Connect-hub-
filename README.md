# ConnectHub

A responsive university learning platform for students, lecturers and university administrators.

## Current implementation status

The frontend is deployed and the latest GitHub Actions validation/build passed on the previous release. Appwrite email/password authentication and browser-side database operations are implemented in code. The cloud database connection and every table's permissions/schema still require a successful signed-in runtime test before this can be called production-ready.

### Implemented in the frontend

- Student, lecturer and administrator dashboard interfaces.
- Course catalogue, learning materials, timetable, assignments and examination notices.
- Attendance, discussions, direct-message interface, notifications, profile and support forms.
- English, Kiswahili and French core interface translations.
- Responsive mobile navigation, accessibility preferences and offline app shell.
- Client-side validation for timetable conflicts and lecture meeting URLs.

### Appwrite integration

- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Project ID: `6b05a3a3001963e322ab`
- Database ID: `6b05a6e5002eaec84fb3`
- Table IDs and browser data methods are maintained in `appwrite-backend.js`.
- Sign-in and registration use Appwrite email/password authentication.
- Academic forms attempt cloud writes and show a specific error if the table, attribute or permission is not configured.
- The Lectures table uses its exact case-sensitive columns `Lecture_id`, `Lecturer_id` and `meetingLink`. The scheduled date is retained in `description` because the current known Lectures schema has no separate date column.
- Support Tickets is not yet provisioned; support requests remain local until that table is created and its ID is added.
- Appwrite Web platform configuration must include the deployed site's hostname. Authenticated users need the appropriate read/create permissions on each table they use.

## Important feature limitations

- Live lecture scheduling can save a scheduled class and an external meeting URL. In-app audio/video streaming, recording, captions and transcripts are not implemented yet.
- University identity verification and approval are still preview workflows; registration does not grant trusted lecturer or administrator authorization.
- Course enrolment, messages, file uploads, assignment submissions and several administrative workflows are not yet production-grade multi-user services. Some currently retain local browser data or metadata only.
- Do not use this release for official student records or sensitive institutional data until authorization, permissions, storage and end-to-end tests are complete.

## Automated checks

GitHub Actions runs `npm test` and `npm run build` on pushes and pull requests. The checks validate static IDs, navigation targets, inline JavaScript syntax, PWA assets and production build output.

## Deployment

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`
