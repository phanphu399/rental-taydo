@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Co loi xay ra trong qua trinh dung he thong. Nhan phim bat ky de dong...
    pause >nul
)
