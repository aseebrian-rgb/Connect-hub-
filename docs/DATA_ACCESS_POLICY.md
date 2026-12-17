# ConnectHub data access policy baseline

Last reviewed: 2026-12-17  
Status: proposed security baseline; **not yet applied or verified in the live Appwrite project**.

This document defines the intended access model for the existing ConnectHub data domains. It deliberately does not invent column names or claim that the current database schema already supports every rule.

## 1. Non-negotiable rules

1. Default deny. No academic or personal table should be readable or writable by every authenticated user merely because they have an account.
2. A user's role, university, course enrolment, verification status and approval state must come from trusted server-controlled data. Never trust browser storage, form fields or client-supplied role/university IDs.
3. Enforce permissions at the Appwrite table/row and trusted server-function boundary. Hiding a button or filtering a list in JavaScript is not access control.
4. Every university-owned record must be restricted to its university. Course-owned records must also be restricted to the relevant course/enrolment relationship.
5. Private records must be limited to their owner and explicitly authorised staff. This includes grades, submissions, attendance, messages, payments and verification documents.
6. Avoid bulk-listing sensitive tables from a general student session. Fetch only records the signed-in user is authorised to access.
7. Log sensitive administrative changes and require the agreed second approval for high-impact super-administrator changes.

## 2. Role definitions

- **Visitor:** unauthenticated; may see only intentionally public landing/help content.
- **Pending student:** may manage their own account and see their verification status; no academic access until approved.
- **Approved student:** may read permitted university/course content and their own academic records; may create permitted discussion posts and submissions.
- **Pending lecturer:** no lecturer tools until institutional verification and university approval are complete.
- **Approved lecturer:** may manage only assigned courses and the students enrolled in those courses.
- **University administrator:** may manage only the university scope explicitly assigned to that administrator.
- **ConnectHub super administrator:** may perform platform-wide operations through protected, audited workflows. This role is never self-selected.

## 3. Data-domain access matrix

| Data domain / existing table | Student | Lecturer | University administrator | Super administrator |
|---|---|---|---|---|
| Universities | Read public directory fields | Read public directory fields | Read/manage own university | Platform-wide management |
| Users / profiles | Read own private fields; public profile fields only for others | Same, plus authorised course context | Manage users in own university | Protected platform support only |
| Courses | Read courses in own university; enrol where allowed | Manage assigned courses | Manage own university courses | Platform oversight |
| Enrolments | Read own enrolments | Read enrolments in assigned courses | Manage own university enrolments | Audited support |
| Lectures / live sessions | Read sessions for enrolled courses | Create/manage own assigned course sessions | View/manage university schedules as authorised | Platform oversight |
| Learning materials | Read materials for enrolled courses | Publish/manage assigned course materials | Manage university policy/content as authorised | Platform oversight |
| Timetables / academic calendar / announcements | Read own university's published records | Read relevant university records; propose changes if authorised | Manage own university records | Platform oversight |
| Assignments / examinations / questions | Read items for enrolled courses; submit attempts | Create/manage for assigned courses | Oversight within own university | Audited support |
| Submissions / examination results | Read and update only own submissions/attempts as permitted; read own results | Read/mark only assigned course submissions | Restricted oversight; no unrestricted cross-university access | Audited support only |
| Attendance / lecture attendance | Read own attendance | Record/view attendance only for assigned classes | University-level oversight as authorised | Audited support only |
| Discussions / replies | Read/write within own university/course spaces | Moderate assigned course spaces | Moderate university spaces | Platform moderation |
| Messages / notifications | Read own messages and notifications | Read own messages and authorised course communications | Only authorised support/administrative communications | Audited support only |
| Payments | Read own payment/subscription status | No access unless explicitly required | Read university billing summary only | Protected billing administration |
| Support tickets | Read own tickets | Read own tickets | Read tickets routed to own university | Platform support access with audit trail |

**Important:** the matrix is a policy target, not a statement that these permissions are currently configured. Final row-level rules must be mapped to the actual column IDs and relationships in Appwrite.

## 4. Storage policy

### Profile photos
- Intended visibility: signed-in ConnectHub users.
- Create: authenticated users only.
- Read: authenticated users.
- Update/delete: owner only.
- Do not make the entire storage bucket publicly readable.
- A shared profile-photo pointer and a safe replacement strategy are still required before cross-user profile display can be considered complete.

### Learning materials and submissions
- Learning materials: read only for users enrolled in the relevant course and authorised teaching/administrative staff.
- Student submissions: owner and authorised lecturer(s) for the relevant course only.
- Do not use a public bucket or public file tokens for private academic work.

## 5. Required server-side checks

Before a write is accepted, the trusted backend must validate:

- authenticated account identity;
- trusted approval status and role;
- university membership;
- course assignment or enrolment;
- ownership of the target record;
- allowed state transition (for example, pending to approved);
- permitted file type and size where applicable.

Client-provided IDs are references to validate, not proof of authority.

## 6. Minimum permission test matrix

Use at least two universities, two students, two lecturers and one administrator per university. Use separate real accounts.

- Student A cannot read or alter Student B's attendance, grades, submissions, messages, payment records or private profile fields.
- Student A cannot read another university's restricted courses, timetable, lectures or discussions.
- A student cannot create lectures, mark attendance, create examinations or approve users by changing browser storage or calling the client SDK directly.
- A pending lecturer cannot perform lecturer writes.
- An approved lecturer can manage only assigned courses and their enrolled students.
- University Administrator A cannot manage University B.
- Super-administrator changes are audited and require the specified second approval.
- The intended policy is authenticated-user read with owner-only delete. The current upload guard permits initial upload and refuses overwrite while a photo exists; users must explicitly remove the existing photo before uploading another. Cross-account visibility and live bucket permissions remain unverified.
- Signing out and signing in as another user on the same device does not expose the previous user's cached records or device-only profile details.

## 7. Current implementation gaps

- The generic client backend list/create methods do not enforce these rules themselves.
- Live Appwrite table/row permissions have not been inspected or proven.
- Several hydration reads currently request whole tables; this must be replaced by appropriately scoped access before launch.
- Trusted role/verification records and server-side enforcement are not complete.
- The exact schema and permissions for every existing table still need a live audit.

**Release rule:** keep the application in draft and do not claim production readiness until the policy is implemented against the real schema and the full permission test matrix passes.
