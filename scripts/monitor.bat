@echo off
rem Read-only desktop monitor. No args = one snapshot; "-Watch -IntervalSeconds 20" = continuous.
where pwsh >nul 2>nul
if %errorlevel%==0 (
  pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0monitor.ps1" %*
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0monitor.ps1" %*
)
