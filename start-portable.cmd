@echo off
REM 便携单文件版：不要设置 HERMES_HOME，使用 exe 同级 data\hermes 配置
setlocal
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
start "" "%ROOT%\apps\desktop\release-portable-build\RuyiHermesAgent-Portable-0.17.0-x64.exe"
