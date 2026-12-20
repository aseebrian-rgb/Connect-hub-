# ConnectHub university permissions — deployment checklist

This file is an operator checklist for the Nhost/Hasura Console. It is intentionally separate from the SQL migration: creating tables does not grant safe access.

## Before enabling the tables

1. Apply the SQL migration in `nhost/migrations/default/20261221000000_university_multitenancy/up.sql` to the Nhost project's default Postgres database.
2. In Hasura, track the seven academic tables and the `universities` table.
3. Create an object relationship named `university` on each tenant table using its `university_id` foreign key to `universities.id`.
4. On `universities`, create an array relationship named `memberships` using `university_memberships.university_id`.
5. On `university_memberships`, create an array relationship named `my_membership` is NOT appropriate; use the university relationship above and filter memberships by both authenticated user ID and approved status.

## Required row filter

For every university-scoped academic SELECT permission assigned to role `user`, require an approved membership for the requesting user in that row's university. With the relationships above, the Hasura filter is:

```yaml
filter:
  university:
    memberships:
      user_id:
        _eq: X-Hasura-User-Id
      status:
        _eq: approved
```

This nested array relationship filter is the critical tenant boundary. Do not replace it with a client-supplied university ID check.

## Read permissions

Grant role `user` SELECT only on the columns needed by the app for:
- `courses`: approved university members; only active courses should be visible.
- `learning_materials`: approved university members AND `published: true`.
- `announcements`: approved university members AND `published: true`.
- `discussions` and `discussion_posts`: approved university members of the same university.
- `timetable_events`: approved university members of the same university.
- `universities`: only active universities, unless the onboarding flow explicitly needs pending institutions.

Never grant role `public` read access to university academic tables.

## Write permissions

Do not grant students broad insert/update/delete on university-wide content.

- `university_memberships`: authenticated users may create only their own pending membership request; users cannot set their own role or status. Only a university administrator may approve/reject membership requests.
- `courses`, `learning_materials`, `announcements`, `timetable_events`: writes restricted to approved lecturers and university administrators in that same university. Material/announcement inserts must set `published: false`; publication should be a separate authorized action.
- `discussions`: approved members may create posts only as themselves within their university.
- `discussion_posts`: approved members may insert only with `created_by = X-Hasura-User-Id` and a discussion belonging to their university.
- Do not grant user delete permissions by default.

The current schema does not yet contain a verified university-admin approval workflow or trusted role assignment. Until that exists, keep membership approval and staff write permissions disabled rather than trusting a browser-supplied role.

## Two-university acceptance test (required before release)

Create test University A and University B, with one approved user in each and one pending user in A.

1. Approved A user can read published A materials and announcements.
2. Approved A user cannot read B materials, announcements, courses, discussions or timetable rows.
3. Approved B user cannot read A rows.
4. Pending A user cannot read A academic content.
5. An A user cannot insert a material with B's university ID or link a B course to an A material/discussion.
6. A student cannot create or publish university-wide learning materials or announcements.
7. A user cannot approve their own membership or elevate their own role.
8. Unauthenticated/public requests cannot read university academic tables.
9. Draft materials and announcements are invisible to student/lecturer read queries until explicitly published by an authorized staff member.

Capture the results from the Hasura GraphQL API using real user JWTs. A successful frontend build or a `__typename` health query is not evidence that these rules work.

## Current release status

The repository contains the SQL schema migration and this permission checklist. The Hasura metadata/permissions have not been applied to the live Nhost project, and the two-university tests have not been run. Do not expose the tables or treat the shared academic backend as live until those checks pass.
