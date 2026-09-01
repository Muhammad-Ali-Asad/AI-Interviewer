@echo off
echo ========================================
echo Starting AI Interview Coach Backend
echo ========================================
echo.
cd backend
echo Activating virtual environment...
call venv\Scripts\activate.bat
echo.
echo Starting FastAPI server on http://localhost:8000...
echo.
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
pause
