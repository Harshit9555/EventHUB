@echo off
setlocal

set "ROOT=%~dp0"
cd /d "%ROOT%"

echo [EventHub] Starting services from %ROOT%

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Install Node.js and retry.
  exit /b 1
)

if not exist "%ROOT%build\college_event_server.exe" (
  echo [ERROR] Backend executable not found at build\college_event_server.exe
  echo Build it first, then retry.
  exit /b 1
)

set "MSYS_BIN=C:\msys64\mingw64\bin"

start "EventHub Backend" cmd /k "cd /d "%ROOT%" && set PATH=%MSYS_BIN%;%%PATH%% && build\college_event_server.exe"
start "EventHub CORS Proxy" cmd /k "cd /d "%ROOT%" && node cors-proxy.js"

echo.
echo [OK] Launch commands sent.
echo Backend:    http://127.0.0.1:18080/api/health
echo CORS Proxy: http://127.0.0.1:18081/api/health
echo.
echo To stop both services, run: stop-eventhub.cmd

endlocal
