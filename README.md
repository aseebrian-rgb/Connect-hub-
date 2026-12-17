# ConnectHub

A responsive university learning platform for students, lecturers and university administrators.

## Current implementation status

The existing production site has not been changed by this development branch. GitHub Actions validates the source and build, but Appwrite site deployment has separately reported a build failure on a development commit; inspect the Appwrite deployment logs before relying on a branch preview. Appwrite email/password authentication and browser-side database operations are implemented in code. The cloud database connection and every table's permissions/schema still require successful signed-in runtime tests before this can be called production-ready.

### Implemented in the frontend

- Student, lecturer and administrator dashboard interfaces.
- Course catalogue, learning materials, timetable, assignments and examination notices.
- Attendance, discussions, direct-message interface, notifications, profile and support forms.
- English, Kiswahili and French core interface translations.
- Responsive mobile navigation, accessibility preferences and offline app shell. The service worker caches only static same-origin shell assets; Appwrite/API responses are deliberately excluded from offline caching.
- Client-side validation for timetable conflicts and lecture meeting URLs.

### Appwrite integration

- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Project ID: `6b05a3a3001963e322ab`
- Database ID: `6b05a6e5002eaec84fb3`
- Table IDs and browser data methods are maintained in `appwrite-backend.js`.
- Sign-in and registration use Appwrite email/password authentication.
- Academic records and user-generated content are stored locally on the device; academic cloud writes are deliberately disabled until university-level access rules are verified.
- Profile pictures are the only user-content cloud-storage exception, using owner-controlled Appwrite Storage permissions.
- The Lectures table uses its exact case-sensitive columns `Lecture_id`, `Lecturer_id` and `meetingLink`. The scheduled date is retained in `description` because the current known Lectures schema has no separate date column.
- Support Tickets is not yet provisioned; support requests remain local until that table is created and its ID is added.
- Appwrite Web platform configuration must include the deployed site's hostname. Authenticated users need the appropriate read/create permissions on each table they use.

## Important feature limitations

- Live lecture scheduling can save a scheduled class and an external meeting URL. In-app audio/video streaming, recording, captions and transcripts are not implemented yet.
- An Appwrite ConnectHub AI function exists in the repository, but it is not wired into the current frontend and has not been deployed or tested with server-side OpenAI environment variables.
- University identity verification and approval are still preview workflows; registration does not grant trusted lecturer or administrator authorization.
- Course enrolment, messages, assignment submissions, discussions, timetable entries, support requests and several administrative workflows currently use device-local preview data; they are not shared between users or backed up to Appwrite.
- Do not use this release for official student records or sensitive institutional data until authorization, permissions, storage and end-to-end tests are complete.

## Automated checks

GitHub Actions runs frontend validation plus isolated unit tests for the ConnectHub AI endpoint, `npm run build`, Appwrite backend module syntax, and ConnectHub AI function syntax. The frontend validator also checks static IDs, navigation targets, PWA assets, offline cache boundaries and production build output. These automated checks do not replace live Appwrite permission, account-isolation, storage or deployment tests.

## Deployment

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`
