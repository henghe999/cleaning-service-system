@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 pause & exit /b 1
)
echo Starting Vue 3 dev server (http://127.0.0.1:5173)...
call npm run dev
if errorlevel 1 pause
