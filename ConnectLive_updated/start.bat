@echo off
cd /d "%~dp0"
echo Starting ConnectLive on http://localhost:5500 ...
where npx >nul 2>nul
if %errorlevel%==0 goto usenode
where python >nul 2>nul
if %errorlevel%==0 goto usepython
echo.
echo Please install Node.js (https://nodejs.org) or Python, then run this file again.
pause
exit /b 1

:usenode
start "" http://localhost:5500/login.html
npx --yes serve -l 5500 .
exit /b

:usepython
start "" http://localhost:5500/login.html
python -m http.server 5500
exit /b
