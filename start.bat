@echo off
chcp 65001 >nul
title Rental Tây Đô - Khởi động dự án
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Có lỗi xảy ra trong quá trình khởi động. Nhấn phím bất kỳ để đóng...
    pause >nul
)
