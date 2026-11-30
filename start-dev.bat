@echo off
title BuildPulse - Enterprise MERN Monitor
cd /d %~dp0
echo ========================================================
echo   Starting BuildPulse MERN Stack Application...
echo   Backend: http://localhost:5000
echo   Frontend: http://localhost:3036
echo ========================================================
echo.
npm run dev
pause
