@echo off
chcp 65001 >nul
set "APP_FILE=%~dp0index.html"
set "APP_URL=file:///%APP_FILE:\=/%"

where msedge >nul 2>&1
if %errorlevel%==0 (
  start "" msedge --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)

if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)

if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)

start "" "%APP_FILE%"
