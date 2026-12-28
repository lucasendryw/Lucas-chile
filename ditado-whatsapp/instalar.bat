@echo off
if not exist "%~dp0instalar.ps1" (
  echo Extraia a pasta do zip antes: botao direito no arquivo, "Extrair tudo".
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1"
