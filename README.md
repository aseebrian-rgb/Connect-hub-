# ConnectHub

A responsive university learning workspace for students and lecturers.

## Connected in this version
- Appwrite email/password account registration and sign-in.
- Existing sessions are restored when the app is reopened.
- Sign-out.
- Student and lecturer account registration; lecturer access is explicitly pending verification.
- Responsive dashboard and academic workspace pages.
- Installable/offline app shell.

## Appwrite project setup

The frontend is configured with:
- Endpoint: `https://fra.cloud.appwrite.io/v1`
- Project ID: `6b05a6e5002eaec84fb3`

In the Appwrite Console, open this project and add a **Web platform** with the exact GitHub Pages hostname:
- `aseebrian-rgb.github.io`

If you publish the site on a different hostname or custom domain, add that hostname as another Web platform.

## Important limitations

Authentication is connected, but this does **not** mean the academic backend is complete yet. Learning materials, lectures, timetable events, assignments, submissions, examinations, file storage, live video, chat, and verified staff permissions still need Appwrite database/storage configuration and server-side authorization.

The current academic forms are still a local browser prototype. Do not use them for official student records, private information, or real examinations until the database collections, permissions, and authorization rules have been implemented and tested.

A role label or account preference stored in a browser is not proof that someone is an approved lecturer or administrator. Lecturer and administrator privileges must be granted by a trusted backend after institutional verification. Never trust a client-side role selector for access control.

Never put an Appwrite API key or other server secret in frontend code. Privileged operations must run in a trusted Appwrite Function or server.

## GitHub Pages

In repository Settings → Pages, choose **Deploy from a branch**, select `main` and `/(root)`, then save. Wait for the deployment to finish before testing the live site.
