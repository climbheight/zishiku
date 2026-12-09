@echo off
setlocal
cd /d "%~dp0.."
if "%~1"=="" (
  echo [ERROR] usage: scripts\git-commit.bat "feat(scope): what changed"
  exit /b 1
)
git add -A
git commit -m "%~1"