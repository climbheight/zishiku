@echo off
setlocal
cd /d "%~dp0.."
if not exist "package.json" (
  echo [ERROR] package.json not found - stack not declared yet, dev server unavailable.
  exit /b 1
)
call npm run dev %*