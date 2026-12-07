@echo off
setlocal
cd /d "%~dp0"
set "APP=target\cleaning-backend-0.2.0.jar"
if not exist "%APP%" (
  echo Build the backend with Maven first: mvn package
  pause
  exit /b 1
)
python local_demo.py
if errorlevel 1 pause
