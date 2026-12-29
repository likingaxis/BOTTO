@echo off
title BOTTO! - Server festa locale (NON chiudere durante la partita)
set "NODE_BIN="
if exist "%~dp0BOTTO-Portable-Win64\runtime\node.exe" set "NODE_BIN=%~dp0BOTTO-Portable-Win64\runtime\node.exe"
if not defined NODE_BIN (
  where node >nul 2>nul
  if not errorlevel 1 set "NODE_BIN=node"
)
if not defined NODE_BIN (
  echo [ERRORE] Node.js 24 non trovato nel PATH e pacchetto portatile non presente.
  pause
  exit /b 1
)
cd /d "%~dp0app"
"%NODE_BIN%" tools\launcher.mjs
if errorlevel 1 pause
