# Resolve360 MySQL schema

Database name: `resolve360`.

## Tables and relationships

| Table | Purpose | Important relationships |
|---|---|---|
| `users` | Student, Authority, and Admin accounts | Unique email and optional unique Authority code |
| `complaints` | Current complaint state and workflow fields | Nullable submitter, private owner, and assigned Authority reference `users.user_id` |
| `sla_settings` | Configurable response window by category | Category is the natural primary key; hours are constrained to 1â€“720 |
| `complaint_events` | Append-only status event history | Complaint FK cascades on complaint deletion; actor FK becomes null if an account is deleted |
| `complaint_feedback` | Student rating and optional comment for a resolved complaint | One row per complaint; complaint FK cascades; student FK becomes null if an account is deleted |

An anonymous complaint has `student_id = NULL`; `owner_user_id` stores a private ownership link so its submitter can still track it and provide feedback. API responses continue to redact the submitter's identity. Passwords are stored only as hashes.

## Normalization

User details are kept once in `users` and reached through foreign keys. Complaint attributes are scalar and the table stores the current workflow snapshot. SLA configuration is a separate one-row-per-category relation. `upvotes` remains a legacy JSON compatibility exception; before implementing queryable votes, move vote identities to a `complaint_votes(complaint_id, user_id, created_at)` relation with a unique `(complaint_id, user_id)` key.

`assigned_department` is retained because the application supports it independently of category. If the business rule becomes that department must always equal category, remove that duplicate value in a coordinated API migration.

`complaint_events` records new complaint creation and subsequent status changes with actor, prior/current status, note, and time. Existing rows receive a `legacy_snapshot` event representing only the state available at migration time. Earlier status transitions cannot be reconstructed.

`complaint_feedback` stores one editable 1â€“5 star rating and optional comment per complaint. Students can read and write feedback only for complaints linked to their account and only after resolution. Existing anonymous reports cannot be linked to their former submitter because that relationship was not previously stored.

## Views

- `v_complaint_dashboard`: complaint counts by category and status, including overdue and resolved counts.
- `v_authority_workload`: active and overdue counts by Authority account.
- `v_complaint_work_queue`: assignment and due-date fields with a computed overdue flag. Keep this internal; it contains operational details.

Use views as read models. Write through the API and base tables so authorization and event logging remain in effect.

## Indexes

`(student_id, created_at)` and `(owner_user_id, created_at)` support the student's owner-filtered newest-first list, including anonymous reports. `(assigned_authority_user_id, created_at)` supports Authority queues. `(status, assigned_role, due_at)` supports overdue work, and `(category, status, created_at)` supports dashboard aggregation. On an existing database, apply index migrations only when the corresponding indexes are absent.

## Migrations

For an existing installation, back up first. Run `migrate-existing.sql` once if the base schema has not been migrated, run `migrate-dbms-enhancements.sql` to add the event table and views, and apply `migrate-complaint-feedback.sql` once to add private ownership and student feedback. Add the query indexes from `migrate-dbms-indexes.sql` only when they are missing. Do not run the fresh-install schema over a populated database.
