@echo off
rem Hermes Agent Gateway - Messaging Platform Integration
cd /d "F:\新建文件夹 (3)\RuyiHermesAgent\workspace"
set "HERMES_HOME=F:\新建文件夹 (3)\RuyiHermesAgent\workspace"
set "PYTHONIOENCODING=utf-8"
set "HERMES_GATEWAY_DETACHED=1"
set "VIRTUAL_ENV=F:\新建文件夹 (3)\RuyiHermesAgent\.venv"
set "PYTHONPATH=F:\新建文件夹 (3)\RuyiHermesAgent;%PYTHONPATH%"
"F:\新建文件夹 (3)\RuyiHermesAgent\.venv\Scripts\pythonw.exe" -m hermes_cli.main gateway run
exit /b 0
