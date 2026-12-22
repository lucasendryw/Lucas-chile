@echo off
title Instalar Preenche Facil
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; irm https://raw.githubusercontent.com/lucasendryw/Lucas-chile/claude/laughing-dijkstra-tmc8jw/instalador-preenche-facil/instalar.ps1 | iex"
pause
