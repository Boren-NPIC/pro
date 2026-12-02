@echo off
echo Building BORINA PERSONAL FINANCE PRO Windows Installer (.exe)...
cd /d "%~dp0.."
call npm install
if errorlevel 1 exit /b 1
call npm run build
if errorlevel 1 exit /b 1
cd desktop
call npm install
if errorlevel 1 exit /b 1
call npm run build:win
if errorlevel 1 exit /b 1
echo Done! Installer created in desktop\release\
pause
