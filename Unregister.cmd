@echo off
node "%~dp0scripts\install.cjs" --remove
set "result=%errorlevel%"
pause
exit /b %result%
