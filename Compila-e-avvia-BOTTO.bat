@echo off
setlocal
title BOTTO - Compila e avvia
cd /d "%~dp0app" || goto errore
call npm.cmd run build
if errorlevel 1 goto errore
call "%~dp0Avvia-BOTTO.bat"
exit /b %errorlevel%
:errore
echo Compilazione fallita. Verifica Node.js e le dipendenze in app.
pause
exit /b 1