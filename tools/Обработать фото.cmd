@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = Get-Content -Raw -Encoding UTF8 '.\optimize-photos.ps1'; Invoke-Expression $c"
echo.
pause
