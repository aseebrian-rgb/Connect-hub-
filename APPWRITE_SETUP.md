# ConnectHub Appwrite database setup

ConnectHub now has a browser-side Appwrite data service in `appwrite-backend.js`. It uses the existing Appwrite project and the Database ID supplied for this build.

## Required collections

In Appwrite Console, open the database and create these collections. The Collection ID must match the value below exactly.

| Collection ID | Attributes (all String) |
|---|---|
| `lectures` | `title` (255), `course` (120), `date` (20), `time` (10) |
| `learning_materials` | `title` (255), `course` (120), `url` (2048) |
| `timetables` | `title` (255), `day` (20), `start` (10), `end` (10), `venue` (255) |
| `assignments` | `title` (255), `course` (120), `due` (20) |
| `examinations` | `title` (255), `course` (120), `date` (20), `time` (10) |

Create each listed attribute as a String attribute. Make the attributes required if the form always supplies them; `url` and `venue` should be optional. Do not create a field named `$id` or `$createdAt`; Appwrite manages those.

## Permissions before testing

For a first connection test, grant the **Users** role that is authenticated in this Appwrite project read and create permissions on these collections. Do not enable public/guest write access. Later, tighten permissions so students can read published academic content while only approved lecturers and administrators can create or edit it.

## Important

- Appwrite calls database tables **Collections**.
- The collections must exist before the forms can save records to the cloud.
- Until the collections are created, the website keeps a local browser copy and shows an error when cloud saving is attempted.
- Never put an Appwrite API key or an OpenAI API key in this website's JavaScript. OpenAI requests must go through a server-side Appwrite Function with the key stored as a function environment variable.
