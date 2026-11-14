@echo off
title API Payload - Launcher

echo ========================================
echo  Iniciando API Payload...
echo ========================================

REM -- Backend: node main.js
start "API Payload - Backend" cmd /k "cd /d C:\desarrollo\api-payload && node main.js"

REM -- Breve pausa para que el backend levante antes del frontend
REM timeout /t 3 /nobreak >nul

REM -- Frontend: npm run dev
REM start "API Payload - Frontend" cmd /k "cd /d C:\desarrollo\api-payload\frontend && npm run dev"

echo.
echo  Backend y Frontend iniciados en ventanas separadas.
echo ========================================
