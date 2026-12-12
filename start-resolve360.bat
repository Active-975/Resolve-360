@echo off
setlocal
cd /d "%~dp0"

curl.exe -fsS -o NUL http://localhost:4000/api/health >NUL 2>&1
if errorlevel 1 start "Resolve360 API" /min /D "%~dp0" cmd /k npm.cmd run server

timeout /t 2 /nobreak >NUL
curl.exe -fsS -o NUL http://localhost:5173/ >NUL 2>&1
if errorlevel 1 start "Resolve360 Frontend" /min /D "%~dp0" cmd /k npm.cmd run dev

timeout /t 3 /nobreak >NUL
start "" http://localhost:5173/
