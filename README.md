# Resolve360

Resolve360 uses a React/Vite frontend, an Express API, and MySQL. The database is `resolve360`; its tables, relationships, and migrations are documented in `server/SCHEMA.md`.

## 1. Create the MySQL database (new installation)

Install and start MySQL Server. Then run the schema file using a terminal:

```sh
mysql -u root -p < server/schema.sql
```

Enter the MySQL root password when prompted. Alternatively, open `server/schema.sql` in MySQL Workbench and execute it. The script creates and selects the `resolve360` database, creates the app tables and seeds the SLA defaults.

If you already created the earlier tables and have data in them, do not run the fresh schema over them. Back up the database and follow the migration order in `server/SCHEMA.md`. Existing app databases need the one-time `server/migrate-complaint-feedback.sql` migration to support complaint ownership and student feedback.

## 2. Configure the Express API

Copy `server/.env.example` to `server/.env`, then set `MYSQL_USER` and `MYSQL_PASSWORD` to a MySQL account that can access `resolve360`. Keep `server/.env` private; it is excluded from Git.

Install Node dependencies, then start the backend in PowerShell:

```powershell
Set-Location 'D:\FEE-II\Resolve360-React'
npm.cmd install
npm.cmd run server
```

The API uses `mysql2` and reads its connection settings from `server/.env`. Check the database connection at `http://localhost:4000/api/health`.

## 3. Start the frontend

Open a second PowerShell tab and start the frontend:

```powershell
Set-Location 'D:\FEE-II\Resolve360-React'
npm.cmd run dev
```

Keep both terminal tabs open. Visit `http://localhost:5173/`; Vite forwards `/api` requests to Express on port 4000. If port 5173 is already in use, the frontend is already running in another terminal. Check the database connection at `http://localhost:4000/api/health`.

For a one-click local launch, double-click `start-resolve360.bat`. It opens the API and frontend in minimized Command Prompt windows and opens the website. Keep those windows open while using the app; close them when you are done.

After a database reset, create an Admin account from the project folder with `npm.cmd run create-admin`. The password is entered without being displayed. Student accounts can register through the website.

## Production deployment

1. Provision MySQL 8 and apply `server/schema.sql` for a new database, or follow the one-time migrations in `server/SCHEMA.md` for an existing database.
2. Configure `server/.env` with a least-privilege MySQL account, `API_PORT`, and a long random `SESSION_SECRET` (at least 32 random bytes). Keep this file private.
3. Build and start the same-origin app: `npm.cmd run build`, then set `NODE_ENV=production` and run `npm.cmd start`. Express serves the React build and `/api` from the same origin.
4. Put the service behind HTTPS and a reverse proxy, restrict MySQL to the application network, and configure regular database backups and monitoring.

Production requires an explicit `SESSION_SECRET`; the local development fallback is rejected when `NODE_ENV=production`. See [server/README.md](server/README.md) for API and data flow details.

To inspect the database from PowerShell, launch MySQL with:

```powershell
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -u root -p -D resolve360
```

At the `mysql>` prompt, use commands such as `SHOW TABLES;` and `SELECT complaint_id, title, student_id, status FROM complaints;`. Avoid `SELECT * FROM users;` because it includes password hashes.
