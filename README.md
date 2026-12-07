# ConnectHub

A responsive university learning platform frontend for students, lecturers and administrators.

## Current development phase: frontend first

The current site is a **frontend preview**. Its purpose is to complete and review the user experience before connecting any backend services.

### Frontend areas
- Responsive student, lecturer and administrator dashboard previews.
- Navigation for learning materials, live lectures, timetable, assignments and examinations.
- University discussions, notifications, profile and help/support pages.
- Local preview forms for adding academic content.
- Basic appearance and language preference controls.
- Installable/offline app shell.

### Preview-mode limitations
- Preview sign-in and registration do not create real accounts and are not secure authentication.
- Academic records, profile edits, discussions and support requests are stored only in the current browser where implemented.
- No real-time video, messaging, cloud storage, institutional verification, or online submissions are active.
- Role selection is for interface preview only and does not grant trusted privileges.
- Do not enter real passwords, sensitive student information, or official academic records.

## Backend phase — intentionally deferred

Appwrite integration, authentication, database persistence, file storage, role authorization, verification workflows, notifications, and live services will be implemented **after the frontend is complete and reviewed**.

The existing Appwrite project configuration and backend helper are retained in the repository for the later integration phase. No Appwrite connection is required to preview the frontend.

## Deployment

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`

The build script copies the static frontend assets into `dist`.
