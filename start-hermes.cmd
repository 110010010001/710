@echo off
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "HERMES_HOME=%ROOT%\workspace"
set "HERMES_DESKTOP_HERMES_ROOT=%ROOT%"
start "" "%ROOT%\apps\desktop\release\win-unpacked\Hermes.exe"
