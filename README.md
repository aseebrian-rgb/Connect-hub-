# ConnectHub

A responsive university learning workspace for students and lecturers.

## Current implementation
- Appwrite email/password registration and sign-in.
- Session restoration and sign-out.
- Student and lecturer registration (lecturer access remains pending verification).
- Responsive dashboard and academic workspace pages.
- Installable/offline app shell.

## Appwrite production configuration

The frontend uses:
- Endpoint: https://fra.cloud.appwrite.io/v1
- Project ID: 6b05a6e5002eaec84fb3
- Database ID: 6b05a6e5002eaec84fb3

**Required platform domains:** In Appwrite Console → this project → Settings → Platforms, create a Web platform for each hostname used to open the app. For the current Appwrite Site, add exactly:

`connect-hub-l5tx.appwrite.network`

If also using GitHub Pages, add:

`aseebrian-rgb.github.io`

Enter hostnames only (no https:// and no path). Save the platform, then reload the deployed site. The Appwrite platform must belong to the same project ID configured above.

## Appwrite Sites deployment

Build command: `npm run build`

Install command: `npm install`

Output directory: `dist`

Root directory: `./`

The build script copies the static app files into `dist`.

## Important limitations

Authentication is connected, but the complete academic backend is not finished. Learning materials, lectures, timetable events, assignments, submissions, examinations, file storage, live video, chat, and verified staff permissions still require correctly configured Appwrite tables, columns, permissions, and authorization.

Some academic forms currently save locally in the browser. Do not use them for official student records, private information, or real examinations until cloud persistence and server-side authorization are implemented and tested.

A role selected in the browser is not proof that someone is an approved lecturer or administrator. Privileges must be granted by a trusted backend after institutional verification.

Never put an Appwrite API key or other server secret in frontend code. Privileged operations must run in a trusted Appwrite Function or server.
