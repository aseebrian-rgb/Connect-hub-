# ConnectHub

A responsive university learning workspace.

## Current functionality
- Student, lecturer and administrator dashboard previews.
- Learning material, lecture, timetable, assignment and examination forms.
- Entries are saved in the current browser with localStorage.
- Installable/offline app shell.

## Important
The current role selector is a preview only; it is not secure authentication or authorization. Browser-stored demo data is not shared across devices or accounts. Do not enter private student records or real examination content yet. Live video, chat, verified accounts, file storage, online examinations and shared university data still require backend integration and testing.

## Appwrite setup
The intended endpoint is https://fra.cloud.appwrite.io/v1. To connect the existing Appwrite project, we still need its Project ID and Database ID, plus collection IDs and permissions for profiles, courses, materials, lectures, timetable events, assignments, submissions and examinations. Add the deployed GitHub Pages hostname as a Web Platform in Appwrite.

Never put an Appwrite API key in browser code. Privileged operations must run in a trusted server/function.

## GitHub Pages
Open repository Settings → Pages → Deploy from a branch → select main and /(root) → Save. Wait for deployment to complete.
