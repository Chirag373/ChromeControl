@echo off
node "%~dp0scripts\install.cjs"
set "result=%errorlevel%"
pause
exit /b %result%
