# ConnectHub release blockers and verification plan

Last reviewed: 2026-12-17  
Branch: `feature/device-private-data-and-cloud-sharing`

This document records issues confirmed by source inspection. It is not a claim that the live Appwrite project has been tested.

## Access-control reference

The proposed role and data-domain permissions are documented in [DATA_ACCESS_POLICY.md](./DATA_ACCESS_POLICY.md). It is a policy baseline only; the live Appwrite schema and permissions have not yet been audited or verified.

## Deployment status

- GitHub Actions run #144 passed frontend validation, Appwrite backend module syntax, production build and build-output checks.
- The separate Appwrite Sites deployment check for development commit `c7f8994` reported **Build failed**: https://appwrite.io/projects/6b05a3a3001963e322ab/sites/6b1575f900243b4ce452/deployments/6b23988745f8ee3d5848
- The detailed Appwrite deployment logs are not available through the connected GitHub repository access. The failure reason is therefore unconfirmed. Inspect the Appwrite deployment log before treating any branch preview as deployed. No production merge or deployment was performed.

## Cloud academic reads deliberately paused

The authenticated browser was previously requesting unfiltered lists from every academic table during hydration. Because the live Appwrite row-level permissions and university/course relationships have not been verified, this could disclose records across students or institutions. Automatic academic-table hydration is now disabled until each feature has a trusted, server-validated scope and passes the two-account permission tests. This is a privacy safeguard, not completion of cloud synchronization. Local preview/device functionality remains available; cloud reads must be re-enabled feature by feature after the access policy is implemented.

## Recent code audit fixes

- Service worker caching is now restricted to the static same-origin app shell. Cross-origin Appwrite/CDN/API requests bypass the cache, and the offline HTML fallback is limited to navigation requests. This avoids serving cached account-specific API responses or HTML in place of an API response.
- GitHub Actions now syntax-checks the ConnectHub AI Appwrite Function source as well as the browser backend module.
- These changes have not yet been deployed or tested in the live Appwrite site/runtime.

## Release blockers

### 1. Roles are not authoritative

The original browser role selector and stored `ch_account_role` value were user-controlled, not verified. A temporary least-privilege UI guard now forces the Student workspace, disables the role selector, and removes self-registration for Administrator accounts. Lecturer registration remains possible, but a new lecturer account is kept in the Student workspace until a trusted approval system exists.

**Important:** this is a temporary user-interface safeguard, not a security boundary. A determined user can modify browser JavaScript or call the exposed Appwrite SDK directly. Before enabling lecturer or administrator features, role and verification status must be stored in a trusted server-controlled record and enforced by Appwrite permissions or trusted server functions. Lecturer access must remain pending until institutional checks and administrator approval. Administrator privileges must be granted only through a protected administrative process.

### 2. Shared table access and university isolation are unverified

The cloud hydration routine attempts to list many academic tables for every authenticated user. The generic backend `list()` method does not add user, course, enrolment, or university filters, and `create()` does not attach row-level permissions. `create()` now requires a signed-in Appwrite session before any row write, but this is authentication only—not trusted role or ownership authorization.

Appwrite table permissions may still restrict these operations, but their live configuration has not been inspected or tested. Frontend filtering is not a security boundary.

**Required before launch:** audit each table's table-level and row-level permissions; define which roles can read/create/update/delete each record type; enforce university/course/enrolment boundaries in Appwrite; test with at least two universities and student/lecturer/admin accounts. Do not grant broad authenticated-user access to private records such as submissions, grades, messages, attendance, or payment data.

### 3. Profile-photo replacement workflow is limited

The upload flow now checks for an existing stable-ID image and refuses to overwrite it. This preserves the current photo instead of deleting it before a replacement upload succeeds. Users must explicitly remove the existing picture before uploading a new one. This is a safe interim behavior, not a seamless replacement workflow.

**Required before launch:** implement a trusted, non-destructive replacement strategy with versioned file IDs and a verified shared profile-photo pointer, or another schema-supported design. Test upload, cross-account read, replacement failure and deletion with two accounts, and render other users' photos in the intended profile/discussion/message surfaces. The current profile screen proves only the signed-in user's own photo preview.

### 4. AI endpoint security and deployment

The AI handler now rejects POST requests unless Appwrite supplies both authenticated `x-appwrite-user-id` and `x-appwrite-user-jwt` headers. It returns a generic GET status, limits prompts to 8,000 characters, and has a regression test proving anonymous requests do not call OpenAI. This is defense in depth only: Appwrite Function Execute permission must also be set to authenticated users (never `any`). The handler still lacks durable per-user/global rate limits, quotas, spending controls and trusted university/approval checks.

The latest recorded Appwrite Function deployment reported **Build failed**. The exact failure reason has not been retrieved, so this code change does not establish that the Function is deployed.

**Required before launch:** set Execute permission to authenticated users; inspect the failed Appwrite build logs and correct its root/runtime/entrypoint/build configuration as indicated; add durable abuse controls and trusted role/university checks; then test anonymous, expired-session, cross-university and high-volume requests against the deployed Function.

### 5. Several features remain previews or incomplete integrations

The UI contains preview-only flows and the Support Tickets table is explicitly unconfigured (`supportTickets: null`). A successful frontend check does not prove that every feature is connected to Appwrite.

**Required before launch:** label preview-only screens clearly; verify each intended feature against its real table schema and permissions; implement missing tables/workflows or keep them visibly unavailable.

## Changes made on this branch

- Commit `54316d5` forces the visible workspace to Student until trusted role verification is implemented and disables the role selector.
- Commit `4b0e8de` removes the unverified Lecturer/Administrator dashboard choices; lecturer registration remains possible but is kept in the Student workspace.
- Commit `3b1f253` adds static validation checks to prevent accidental removal of the temporary least-privilege guard.
- GitHub Actions run #144 passed the frontend validator (including role gating, account-cache isolation, account-scoped device-only profile data, clearing old account caches before revealing the workspace, cross-tab privacy covering and local-preview cleanup), Appwrite backend module syntax, production build, and build-output checks. Run: https://github.com/aseebrian-rgb/Connect-hub-/actions/runs/50007045258
- Automatic bulk cloud hydration is deliberately disabled because current generic list calls have no verified university/course/user scoping. Account-switch cache cleanup remains in place, but cloud reads must be reintroduced feature by feature after trusted row-level authorization is implemented.
- Private profile details are stored in account-specific device-only keys. On account changes, the prior account's profile is retained under its own local key when its owner is known, the new account's profile is restored, and stale form fields are cleared before the new workspace is shown. Unassigned legacy profile data is not exposed to the first authenticated account.
- Local discussion, support, question, examination-attempt and verification previews are cleared on account changes. The app keeps the authentication gate visible and reloads before revealing the new account, preventing stale in-memory lists from remaining on screen.
- The Appwrite SDK was checked against its current Storage API: client updateFile does not accept new file bytes. The upload flow now refuses to overwrite an existing stable-ID image and asks for explicit removal first, preserving the old photo if a replacement attempt is made.
- Static validation checks role gating, cloud cache isolation, account-scoped device-only profile storage, clearing of local previews, and the deliberate pause on unscoped cloud reads.
- The ConnectHub AI endpoint now has isolated automated tests for method validation, unauthenticated rejection, missing/empty input, request size limits, successful response parsing, and safe handling of provider errors. These tests do not deploy or exercise the live Appwrite Function.
- The AI handler now requires Appwrite's injected authenticated-user identity and user-JWT headers before sending prompts to OpenAI; its GET response no longer discloses whether secrets are configured. Appwrite Execute permission must still be restricted to authenticated users in the Console, and durable rate limits/quotas remain outstanding.
- Generic Appwrite row writes now require an authenticated account session before attempting a create operation. This does not replace per-role, per-owner, course or university authorization.
- GitHub Actions run #161 passed the updated frontend validator (including the authenticated-write guard), backend and AI function syntax checks, production build, and output checks. Run: https://github.com/aseebrian-rgb/Connect-hub-/actions/runs/50008105620
- This UI-only guard does not replace Appwrite table permissions and does not make direct backend calls safe by itself.

## Verification already observed

- The frontend validation, backend syntax, AI function syntax, production build, and build-output checks passed in GitHub Actions run #157 for commit `29567dafc7b0e491d3520a45bf29be6d975dacc3`. This run also executes the new ConnectHub AI endpoint unit tests through `npm test`.
- That workflow checks static IDs, navigation targets, inline JavaScript syntax, PWA assets/precache entries, and language options.
- It does **not** test live Appwrite permissions, multi-user isolation, uploads, or real feature CRUD.
- GitHub Actions run #193 for commit `42ce1e2` passed all seven AI endpoint tests, frontend validation, Appwrite backend syntax, AI function syntax, production build and output verification: https://github.com/aseebrian-rgb/Connect-hub-/actions/runs/50042823305. This is CI validation only; it does not deploy the Appwrite Function or verify its Console Execute permission.
- PR #1 remains a draft; no production merge or deployment is confirmed by this review.

## Minimum release test matrix

- Student A cannot read or alter Student B's private records.
- A student cannot create lectures, publish learning materials, manage attendance, create exams, or access administrator tools by changing browser storage or UI controls.
- An unverified lecturer cannot exercise lecturer privileges; an approved lecturer can only manage their authorized university/course data.
- An administrator can manage only the university scope assigned to them; super-admin changes are audited and require the agreed approval process.
- Two universities cannot see each other's restricted records.
- Profile-photo cross-account visibility remains unverified; the interim upload guard preserves an existing image when replacement is attempted.
- Sign-out invalidates the Appwrite session; signing into another account on the same device does not inherit the previous account's role or private local data.
- Offline/device-only profile details remain on-device and are never uploaded as a side effect of cloud hydration.

## Release decision

**Not production-ready yet.** Keep the pull request in draft until the security model and live Appwrite tests above are complete. Do not treat passing frontend CI as evidence of backend security or production readiness.
