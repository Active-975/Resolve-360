# Resolve360

Resolve360 uses a React/Vite frontend, an Express API, and MySQL. The database is `resolve360`; the three-table design and ID relationships are documented in `server/SCHEMA.md`.

## 1. Create the MySQL database (new installation)

Install and start MySQL Server. Then run the schema file using a terminal:

```sh
mysql -u root -p < server/schema.sql
```

Enter the MySQL root password when prompted. Alternatively, open `server/schema.sql` in MySQL Workbench and execute it. The script creates and selects the `resolve360` database, creates the three tables and seeds the SLA defaults.

If you already created the earlier tables and have data in them, do not run the fresh schema over them. Back up the database, then run `server/migrate-existing.sql` once. It adds the app fields while retaining the existing user and complaint rows.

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

To inspect the database from PowerShell, launch MySQL with:

```powershell
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -u root -p -D resolve360
```

At the `mysql>` prompt, use commands such as `SHOW TABLES;` and `SELECT complaint_id, title, student_id, status FROM complaints;`. Avoid `SELECT * FROM users;` because it includes password hashes.
