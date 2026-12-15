# Resolve360 MySQL schema

Database name: `resolve360`.

## Tables and relationships

| Table | Purpose | Important relationships |
|---|---|---|
| `users` | Student, Authority, and Admin accounts | Unique email and optional unique Authority code |
| `complaints` | Current complaint state and workflow fields | Nullable submitter and assigned Authority both reference `users.user_id` |
| `sla_settings` | Configurable response window by category | Category is the natural primary key; hours are constrained to 1–720 |
| `complaint_events` | Append-only status event history | Complaint FK cascades on complaint deletion; actor FK becomes null if an account is deleted |

An anonymous complaint has `student_id = NULL`; it can still have an assigned Authority. Passwords are stored only as hashes.

## Normalization

User details are kept once in `users` and reached through foreign keys. Complaint attributes are scalar and the table stores the current workflow snapshot. SLA configuration is a separate one-row-per-category relation. `upvotes` remains a legacy JSON compatibility exception; before implementing queryable votes, move vote identities to a `complaint_votes(complaint_id, user_id, created_at)` relation with a unique `(complaint_id, user_id)` key.

`assigned_department` is retained because the application supports it independently of category. If the business rule becomes that department must always equal category, remove that duplicate value in a coordinated API migration.

`complaint_events` records new complaint creation and subsequent status changes with actor, prior/current status, note, and time. Existing rows receive a `legacy_snapshot` event representing only the state available at migration time. Earlier status transitions cannot be reconstructed.

## Views

- `v_complaint_dashboard`: complaint counts by category and status, including overdue and resolved counts.
- `v_authority_workload`: active and overdue counts by Authority account.
- `v_complaint_work_queue`: assignment and due-date fields with a computed overdue flag. Keep this internal; it contains operational details.

Use views as read models. Write through the API and base tables so authorization and event logging remain in effect.

## Indexes

`(student_id, created_at)` and `(assigned_authority_user_id, created_at)` support the API's owner-filtered newest-first lists. `(status, assigned_role, due_at)` supports overdue queue work, and `(category, status, created_at)` supports dashboard aggregation. On an existing database, apply the index migration only if the corresponding composite indexes are absent.

## Migrations

For an existing installation, back up first, then run `migrate-existing.sql` once if the base schema has not been migrated. Run `migrate-dbms-enhancements.sql` to add the audit table and views. Add the two query indexes from `migrate-dbms-indexes.sql` only if `SHOW INDEX FROM complaints` confirms they are absent. The enhancement migration may be rerun safely; it seeds snapshots only for complaints without events. Do not run the fresh-install schema over a populated database.
