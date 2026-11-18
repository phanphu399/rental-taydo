@echo off
chcp 65001 >nul
title Rental Tây Đô - Dừng dự án
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Có lỗi xảy ra trong quá trình dừng. Nhấn phím bất kỳ để đóng...
    pause >nul
)
