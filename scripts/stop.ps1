[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Rental Tây Đô - Dừng hệ thống"

$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Definition }
if (-not $scriptDir) { $scriptDir = (Get-Location).Path }
$projectRoot = Split-Path -Parent $scriptDir
if (-not (Test-Path "$projectRoot\package.json")) {
    $projectRoot = (Get-Location).Path
}
Set-Location $projectRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "          DỪNG HỆ THỐNG RENTAL TÂY ĐÔ                     " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Dừng các ứng dụng Node / Next / Vite / Fastify
Write-Host "[1/3] Đang giải phóng các cổng ứng dụng (3001, 3002, 5173)..." -ForegroundColor Cyan
$ports = @(3001, 3002, 5173)
$connections = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in $ports }

if ($connections) {
    $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $pids) {
        try {
            $proc = Get-Process -Id $p -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "-> Đang dừng tiến trình PID: $p ($($proc.ProcessName))" -ForegroundColor Yellow
                Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
            }
        } catch {}
    }
    Write-Host "-> Đã giải phóng toàn bộ cổng ứng dụng." -ForegroundColor Green
} else {
    Write-Host "-> Không có cổng ứng dụng nào đang mở." -ForegroundColor Gray
}

# 2. Dừng cửa sổ Media Worker
Write-Host "`n[2/3] Đang dừng tiến trình Media Worker..." -ForegroundColor Cyan
Get-Process powershell -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowTitle -match "Rental Tây Đô - Media Worker"
} | ForEach-Object {
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
    Write-Host "-> Đã dừng Media Worker (PID: $($_.Id))" -ForegroundColor Yellow
}
Write-Host "-> Hoàn tất dừng worker." -ForegroundColor Green

# 3. Dừng Docker containers
Write-Host "`n[3/3] Dừng hạ tầng Docker (PostgreSQL, Redis, MinIO)..." -ForegroundColor Cyan
docker compose stop
Write-Host "-> Hạ tầng Docker đã tạm dừng an toàn." -ForegroundColor Green

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   ĐÃ DỪNG TOÀN BỘ HỆ THỐNG THÀNH CÔNG!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Start-Sleep -Seconds 2
