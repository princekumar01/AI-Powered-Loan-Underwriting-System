@echo off
echo ========================================
echo Reloading FAQ Knowledge Base
echo ========================================
echo.
echo Step 1: Stopping any running backend...
taskkill /F /IM python.exe 2>nul
timeout /t 2 /nobreak >nul

echo.
echo Step 2: Deleting old vector database...
if exist chroma_db (
    rmdir /s /q chroma_db
    echo Old vector database deleted.
) else (
    echo No old vector database found.
)

echo.
echo Step 3: Starting backend (this will reload FAQ)...
echo Please wait while the FAQ is being indexed...
echo.
start cmd /k "cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo.
echo ========================================
echo FAQ reload initiated!
echo ========================================
echo.
echo The backend is starting in a new window.
echo Wait for "Application startup complete" message.
echo Then refresh your browser to test the chatbot.
echo.
pause
