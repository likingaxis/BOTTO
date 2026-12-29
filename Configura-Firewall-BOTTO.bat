@echo off
setlocal
title BOTTO! - Configurazione Firewall Windows (LAN)

echo ========================================================
echo   BOTTO! · Regola Firewall Windows per Wi-Fi locale
echo ========================================================
echo.
echo Questo script apre la porta TCP 3000 SOLO sul profilo
echo di rete Privata (Wi-Fi di casa/festa), cosi' gli
echo smartphone possono collegarsi tramite il QR code.
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo Richiesta permessi Amministratore (UAC) in corso...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b 0
)

netsh advfirewall firewall delete rule name="BOTTO! Party Server (TCP 3000)" >nul 2>&1
netsh advfirewall firewall add rule name="BOTTO! Party Server (TCP 3000)" dir=in action=allow protocol=TCP localport=3000 profile=private,domain enable=yes >nul 2>&1

if %errorlevel% equ 0 (
  echo [OK] Regola Firewall creata con successo sulla porta TCP 3000!
  echo      I telefoni sullo stesso Wi-Fi ora possono aprire il QR di BOTTO!.
) else (
  echo [ERRORE] Impossibile creare la regola Firewall.
)

echo.
pause
