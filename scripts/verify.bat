@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools.ps1" verify %*