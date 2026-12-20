@echo off
set "NODE22=%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.22_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v22.23.4-win-x64\node.exe"
if not exist "%NODE22%" (
  echo Node.js 22 was not found at %NODE22%. Install Node.js 22 and update scripts\node22.cmd.
  exit /b 1
)
"%NODE22%" %*
