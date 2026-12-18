# ConnectHub

A responsive university learning platform for students, lecturers and university administrators.

## Current implementation status

The frontend and local-device workspace are implemented. GitHub Actions validates the repository and builds the static app. Appwrite email/password authentication and signed-in table-access diagnostics exist in the backend module, but production academic data synchronization is **disabled** until secure university-scoped authorization is implemented and verified.

### Implemented in the frontend

- Student, lecturer and administrator dashboard interfaces.
- Course catalogue, learning materials, timetable, assignments and examination notices.
- Attendance, discussions, direct-message interface, notifications, profile and support forms.
- English, Kiswahili and French core interface translations.
- Responsive mobile navigation, accessibility preferences and offline app shell.
- Client-side validation for timetable conflicts and lecture meeting URLs.
- Device-only profile pictures and account-separated local workspace data.
- Local attachment storage and device workspace export/restore controls.

### Appwrite integration

- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Project ID: `6b05a3a3001963e322ab`
- Database ID: `6b05a6e5002eaec84fb3`
- Email/password account registration, sign-in, current-user lookup and sign-out are implemented in `appwrite-backend.js`.
- Signed-in diagnostics check read access to selected tables without returning student records.
- Academic `list` and `create` operations deliberately fail closed. The current schema and permissions have not been verified to enforce university-level isolation, so unfiltered browser database access is not safe to enable.
- The known Lectures schema uses case-sensitive columns `Lecture_id`, `Lecturer_id`, `course_id` and `meetingLink`. This mapping is retained as a reference for a future secured write path.
- Support Tickets is not provisioned.
- Profile pictures and academic workspace data remain on the device; no academic cloud backup is performed.

## Important feature limitations

- Live lecture scheduling and actual multi-user lecture persistence are not yet verified against Appwrite. The UI's local workflow must not be mistaken for a working cloud service.
- In-app audio/video streaming, recording, captions and transcripts are not implemented.
- University identity verification and approval are not yet a server-enforced workflow. Registration does not grant trusted lecturer or administrator authorization.
- Course enrolment, messages, assignment submissions and several administrative workflows are not production-grade multi-user services.
- Do not use this release for official student records or sensitive institutional data until authorization, permissions, storage and end-to-end tests are complete.

## Automated checks

GitHub Actions runs `npm test` and `npm run build` on pushes and pull requests. Checks cover static IDs, navigation targets, inline JavaScript syntax, PWA assets, local-storage isolation assertions and fail-closed academic cloud CRUD guards.

## Deployment

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`
