@echo off
echo ========================================
echo Starting LiveKit Agent for Interviews
echo ========================================
echo.
cd backend
echo Activating virtual environment...
call venv\Scripts\activate.bat
echo.
echo Starting LiveKit agent worker...
echo Keep this window open during interviews!
echo.
python run_agent.py dev
pause
