# ConnectHub Nhost setup

ConnectHub's Nhost migration currently moves **account authentication** to Nhost. Academic workspace records, profile photos, and attachments remain local to each device, as previously specified. The app deliberately does not issue Hasura/GraphQL reads or writes yet.

## Project configuration

- Project subdomain: `nnbjevwiokgzihjeeibp`
- Region: `eu-central-1` (Germany / Central Europe)
- SDK: `@nhost/nhost-js` 4.9.0
- Browser client: `nhost-backend.js`

The public service host is constructed by the SDK from the subdomain and region. No admin secret, database password, or service-role credential belongs in browser code.

## Dashboard steps before testing

1. In Nhost, open **Auth → Settings → Sign-In Methods → Email and Password** and ensure email/password sign-in is enabled.
2. Check the **Require Verified Emails** setting. If enabled (the secure default), users must verify their email before their first sign-in. The current registration screen will tell them to check email when Nhost does not return an active session.
3. In **Allowed Redirect URLs / Redirect URL**, add the exact deployed ConnectHub origin(s) that you use, including the GitHub Pages or hosting origin.
4. Confirm the project is running and the Germany region is shown in its dashboard.

## Current security boundary

- Nhost handles account creation, sign-in, session persistence/refresh and sign-out.
- The local workspace remains device-only. No academic records or profile photos are uploaded.
- The Hasura database is not yet connected to application features. Do not add public permissions or expose an admin secret to make it work.
- Before multi-user academic cloud sync is enabled, create university membership and ownership relationships, then configure and test Hasura row-level permissions for each table (including cross-university isolation).
- The existing ConnectHub AI function still verifies Appwrite JWTs and is not migrated by this authentication change.

## Test checklist

1. Open the Nhost health status in the ConnectHub settings panel; it should report Nhost reachable.
2. Register a new test account with an email you control.
3. If verification is required, follow the email link and then sign in.
4. Refresh the page; the session should restore.
5. Sign out, then sign in again.
6. Confirm learning materials, timetable entries, and other workspace content remain device-local and are not synced to Nhost.

## Important limitations

This branch is a migration in progress, not a production cutover. It does not migrate existing Appwrite accounts/passwords, Appwrite data, the AI function, or academic records. Test with a new account first. Do not delete the old Appwrite project until all required account and service migrations are separately verified.
