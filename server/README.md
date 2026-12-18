# Resolve360 backend, in plain language

The backend is the Express API in `index.js`. It receives requests from the React app and reads or writes data in MySQL. MySQL is the permanent store; the browser's `localStorage` is a temporary cache used by the UI.

## Start it

1. Install MySQL and create the database using `schema.sql` for a new database. For an existing database, follow the migration instructions in `SCHEMA.md` instead.
2. Copy `.env.example` to `.env` and set the MySQL connection values and a private `SESSION_SECRET`.
3. From PowerShell, enter the project folder and run `npm.cmd run server`.
4. In a second PowerShell tab, enter the project folder and run `npm.cmd run dev` to start the React app.
5. Open `/api/health` on the backend to check that the API can reach MySQL.

To create the first Admin account after a database reset, run `npm.cmd run create-admin` from the project folder. The command asks for the name and email, then prompts for a password without displaying it. It stores a password hash and does not expose Admin registration through the public website.

Keep `server/.env` private. Do not commit real passwords or session secrets.

## What happens to a complaint

1. The student submits the form. React calls `POST /api/complaints`.
2. The API inserts the complaint into the `complaints` table. The logged-in account supplies the student identity; for anonymous reports, the database stores `student_id` as `NULL` and hides the submitter's details in API responses.
3. The API returns the saved complaint, including its MySQL-generated ID. React puts the returned row in its local cache.
4. When a user opens the app, React calls `GET /api/complaints`. The API reads MySQL and returns only that student's complaints, only complaints assigned to that Authority, or all complaints for an Admin.
5. Admin assignment and later status changes call `PATCH /api/complaints/:id`. The API checks the user's role and ownership, then updates the complaint row in MySQL.

The `complaints` row holds the latest status (`Pending`, `In Progress`, `Awaiting Confirmation`, `Resolved`, `Reopened`, `Cancelled`, or `Closed`) plus workflow details such as assignment, notes, SLA deadline, and resolution timestamps. `updated_at` records when the row last changed.

Students can submit or edit a 1 to 5 star rating and optional note for a complaint after it reaches `Awaiting Confirmation`, `Resolved`, or `Closed`. Student endpoints expose feedback only to its complaint owner; an Admin-only inbox reviews the feedback. `owner_user_id` is a private ownership link: anonymous reports continue to return no student identity, while the submitter can still see the report and leave feedback. Admin views label anonymous submitters as anonymous. Existing anonymous complaints cannot be linked during migration because their submitter was not stored.

The backend checks overdue active complaints once per minute. It marks unassigned overdue complaints for Admin review and escalates overdue Authority assignments back to Admin. The browser refreshes its complaint list from the API periodically; it does not write escalation changes itself.

## Important current limitation

`complaint_events` records complaint creation and status changes, while the `complaints` row stores the current snapshot. Changes such as reassignment and SLA edits are not all captured as events, so this is not a complete audit trail of every field change.

Complaint edits now wait for the API response before updating the browser cache. If the API rejects an edit or cannot reach MySQL, the page keeps the old complaint data and shows the error. New complaint submission also waits for the API before reporting success.

## Main API routes

| Route | Purpose | Access |
|---|---|---|
| `GET /api/health` | Check the API to MySQL connection | Public |
| `POST /api/auth/register` | Create a student account | Public |
| `POST /api/auth/login` | Sign in and receive a session token | Public |
| `GET /api/complaints` | Load complaints visible to the signed-in user | Signed-in users; public response is limited |
| `POST /api/complaints` | Submit a complaint | Signed-in users |
| `PATCH /api/complaints/:id` | Update an allowed complaint's workflow fields | Owner, assigned Authority, or Admin, with role checks |
| `GET /api/complaints/:id/feedback` | Load a complaint and the student's saved feedback | Complaint owner (Student) |
| `POST /api/complaints/:id/feedback` | Save or edit a 1–5 star rating and comment | Complaint owner (Student), after resolution |
| `GET /api/feedback` | Search and review paginated student feedback | Admin; reporter names stay hidden for anonymous complaints |
| `DELETE /api/complaints/:id` | Delete a complaint | Admin |
| `GET /api/authorities` | List Authority accounts for assignment | Admin |
| `GET /api/sla-settings` | Read category response times | Public |
| `PUT /api/sla-settings` | Save category response times | Admin |

## Database tables

- `users`: student, Authority, and Admin accounts. Passwords are stored as hashes.
- `complaints`: submitted reports and their latest workflow state. It stores a private owner link separately from the visible submitter so anonymous reports remain trackable by their student.
- `complaint_feedback`: one editable rating and optional comment per resolved complaint.
- `sla_settings`: response time in hours for each complaint category.

See `SCHEMA.md` for column and migration details. Existing databases should use the migration scripts, not the fresh-install schema.
