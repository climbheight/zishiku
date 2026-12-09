@echo off
setlocal
cd /d "%~dp0.."
set "CACHE=scripts\.cache\logs"
if not exist "%CACHE%" mkdir "%CACHE%" >nul 2>&1
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "TS=%%i"
if not exist "package.json" (
  echo [ERROR] package.json not found - stack not declared yet, dev server unavailable.
  exit /b 1
)
set "LOG=%CACHE%\dev-%TS%.log"
echo [LOG] %LOG%
call npm run dev %* > "%LOG%" 2>&1
set "RC=%ERRORLEVEL%"
powershell -NoProfile -Command "Get-Content -LiteralPath '%LOG%' -Tail 30 -Encoding UTF8"
echo [EXIT] %RC%
exit /b %RC%
