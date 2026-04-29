@echo off
setlocal

echo [EventHub] Stopping launcher windows...
taskkill /FI "WINDOWTITLE eq EventHub Backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq EventHub CORS Proxy*" /T /F >nul 2>nul

echo [EventHub] Attempting port-based cleanup (18080, 18081)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :18080') do taskkill /PID %%a /F >nul 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :18081') do taskkill /PID %%a /F >nul 2>nul

echo [OK] Stop commands completed.
endlocal
