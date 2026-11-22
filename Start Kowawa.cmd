@echo off
rem Double-click to start Kowawa: installs and builds what is missing, starts the server and shows the phone's QR code.
setlocal
chcp 65001 >nul
title Kowawa
cd /d "%~dp0"

set "NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  set "NODE="
  for /d %%D in ("%APPDATA%\fnm\node-versions\v2*") do if exist "%%D\installation\node.exe" set "NODE=%%D\installation\node.exe"
)
if not defined NODE (
  echo Kowawa needs Node.js 24 or newer, and it was not found on this computer.
  echo Install it from https://nodejs.org ^(the LTS installer^), then double-click this file again.
  echo.
  pause
  exit /b 1
)
if not "%NODE%"=="node" for %%F in ("%NODE%") do set "PATH=%%~dpF;%PATH%"

"%NODE%" scripts\kowawa-start.mjs %*
if errorlevel 1 (
  echo.
  pause
)
endlocal
