# ConnectHub

A responsive university learning platform frontend for students, lecturers and university administrators.

## Current development phase: frontend first

The current site is a **frontend preview**. Its purpose is to complete and review the user experience before connecting backend services.

### Frontend areas currently represented

- Student, lecturer and administrator dashboard previews with role-specific navigation.
- Course catalogue and local course-enrolment preview.
- Learning materials, lecture scheduling and weekly timetable forms.
- Assignment publishing, student submission metadata and lecturer feedback preview.
- Examination notice publishing, question builder and student attempt preview.
- Attendance recording and review preview.
- University discussions, direct-message preview, notifications, profile and support.
- University registration details and a local verification review queue.
- Search, appearance preferences, compact layout and accessibility controls.
- Responsive mobile navigation and an offline app shell with a ConnectHub install icon.
- Core English, Kiswahili and French UI translation, including common navigation, dashboard labels, settings and form actions.
- Timetable validation for end-before-start times and overlapping events on the same day.

## Preview-mode limitations

- Sign-in and registration do not create real accounts and are not secure authentication.
- Academic records, course enrolments, profile edits, discussions, submissions and support requests are stored only in the current browser where implemented.
- File selection stores only the filename in the submission preview; files are not uploaded.
- Messaging is a local preview, not real-time communication.
- Video rooms, live streaming, captions/transcripts, cloud storage and online exam timing are not active.
- University verification and approval buttons change only local preview records; they do not verify identities or grant real permissions.
- Role selection is for interface review only and does not provide trusted access control.
- English, Kiswahili and French language switching now translates core navigation, dashboards, common actions, settings, and common form labels. Some longer help text and specialist workflow content may remain in English; translation coverage is still being expanded.
- Do not enter real passwords, sensitive student information, or official academic records.

## Backend phase — intentionally deferred

Appwrite integration, authentication, database persistence, file storage, role authorization, verification workflows, notifications, and live services will be implemented **after the frontend is complete and reviewed**.

The existing Appwrite project configuration and backend helper are retained for the later integration phase. No Appwrite connection is required to preview the frontend.

## Automated checks

GitHub Actions runs `npm test` and `npm run build` on pushes and pull requests. The validation checks static ID uniqueness, navigation targets (including JavaScript-created screens), inline JavaScript syntax, the PWA icon, and offline precache assets.

## Deployment

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`

The build script copies the static frontend assets into `dist`.
