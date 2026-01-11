@echo off
echo Stopping any running Python processes...
taskkill /F /IM python.exe 2>nul
timeout /t 2 /nobreak >nul

echo Deleting old database...
del data\extraction.db 2>nul

echo Starting backend server...
py -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload

pause
