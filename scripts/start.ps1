[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Rental Tây Đô - Khởi chạy dự án"

$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Definition }
if (-not $scriptDir) { $scriptDir = (Get-Location).Path }
$projectRoot = Split-Path -Parent $scriptDir
if (-not (Test-Path "$projectRoot\package.json")) {
    $projectRoot = (Get-Location).Path
}
Set-Location $projectRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "        KHỞI ĐỘNG HỆ THỐNG RENTAL TÂY ĐÔ (MONOREPO)       " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Giải phóng các cổng nếu có tiến trình cũ & dọn dẹp cache dev
Write-Host "[0/4] Dọn dẹp các cổng ứng dụng (3001, 3002, 5173)..." -ForegroundColor Cyan
$ports = @(3001, 3002, 5173)
$connections = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in $ports }
if ($connections) {
    $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $pids) {
        Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
    }
}

# Dọn dẹp cache .next cũ tránh xung đột chunk webpack khi chuyển đổi giữa dev và build
$nextCache = Join-Path $projectRoot "apps\web\.next"
if (Test-Path $nextCache) {
    Remove-Item -Recurse -Force $nextCache -ErrorAction SilentlyContinue
}

# 1. Kiểm tra Docker Daemon
Write-Host "`n[1/4] Kiểm tra dịch vụ Docker..." -ForegroundColor Cyan
$dockerRunning = $false
try {
    $null = docker info 2>&1
    if ($LASTEXITCODE -eq 0) {
        $dockerRunning = $true
    }
} catch {
    $dockerRunning = $false
}

if (-not $dockerRunning) {
    Write-Host "-> Docker chưa chạy. Đang khởi động Docker Desktop..." -ForegroundColor Yellow
    $dockerPaths = @(
        "C:\Program Files\Docker\Docker\Docker Desktop.exe",
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
        "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe"
    )
    $dockerExe = $dockerPaths | Where-Object { Test-Path $_ } | Select-Object -First 1

    if ($dockerExe) {
        Start-Process $dockerExe
        Write-Host "-> Chờ Docker Daemon sẵn sàng (tối đa 60 giây)..." -ForegroundColor Yellow
        $timeout = 60
        $elapsed = 0
        while ($elapsed -lt $timeout) {
            Start-Sleep -Seconds 3
            $elapsed += 3
            try {
                $null = docker info 2>&1
                if ($LASTEXITCODE -eq 0) {
                    $dockerRunning = $true
                    break
                }
            } catch {}
            Write-Host "   ... đang khởi động ($elapsed giây)" -ForegroundColor Gray
        }
    } else {
        Write-Host "[CẢNH BÁO] Không tìm thấy Docker Desktop. Vui lòng mở Docker thủ công nếu gặp lỗi kết nối DB." -ForegroundColor Red
    }
}

if ($dockerRunning) {
    Write-Host "-> Docker đã sẵn sàng." -ForegroundColor Green
}

# 2. Khởi chạy Docker Compose (PostgreSQL, Redis, MinIO)
Write-Host "`n[2/4] Khởi động hạ tầng Docker (PostgreSQL, Redis, MinIO)..." -ForegroundColor Cyan
docker compose up -d

Write-Host "-> Chờ cơ sở dữ liệu PostgreSQL (port 5434) sẵn sàng..." -ForegroundColor Yellow
$dbReady = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 2
    $health = docker inspect --format="{{json .State.Health.Status}}" taydo-postgres 2>$null
    if ($health -match "healthy") {
        $dbReady = $true
        break
    }
}

if ($dbReady) {
    Write-Host "-> PostgreSQL + PostGIS đã sẵn sàng (healthy)." -ForegroundColor Green
} else {
    Write-Host "-> Tiếp tục tiến trình khởi động..." -ForegroundColor Gray
}

# 3. Khởi chạy Media Background Worker
Write-Host "`n[3/4] Khởi chạy Media Background Worker (BullMQ)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", "cd '$projectRoot'; `$Host.UI.RawUI.WindowTitle = 'Rental Tây Đô - Media Worker'; Write-Host '--- MEDIA WORKER ĐANG LẮNG NGHE QUEUE ---' -ForegroundColor Green; pnpm --filter @rental-taydo/api worker" -WindowStyle Minimized
Write-Host "-> Worker đã chạy nền (lắng nghe xử lý ảnh, watermark, variants)." -ForegroundColor Green

# 4. Tự động mở trình duyệt khi dev server sẵn sàng
Start-Job -ScriptBlock {
    param($root)
    $webOpened = $false
    $adminOpened = $false
    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Seconds 2
        if (-not $webOpened) {
            $checkWeb = Test-NetConnection -ComputerName localhost -Port 3002 -WarningAction SilentlyContinue
            if ($checkWeb.TcpTestSucceeded) {
                Start-Process "http://localhost:3002"
                $webOpened = $true
            }
        }
        if (-not $adminOpened) {
            $checkAdmin = Test-NetConnection -ComputerName localhost -Port 5173 -WarningAction SilentlyContinue
            if ($checkAdmin.TcpTestSucceeded) {
                Start-Process "http://localhost:5173"
                $adminOpened = $true
            }
        }
        if ($webOpened -and $adminOpened) { break }
    }
} -ArgumentList $projectRoot | Out-Null

# 5. Khởi chạy Dev Server
Write-Host "`n[4/4] Khởi chạy các ứng dụng (Web, Admin, API)..." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  * Cổng Web Khách hàng : http://localhost:3002" -ForegroundColor White
Write-Host "  * Cổng Quản trị Admin : http://localhost:5173" -ForegroundColor White
Write-Host "  * Backend API         : http://localhost:3001/api/v1/health" -ForegroundColor White
Write-Host "  * MinIO Console       : http://localhost:9001" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Trình duyệt sẽ tự động mở sau khi các dịch vụ biên dịch xong." -ForegroundColor Yellow
Write-Host "Nhấn Ctrl+C để dừng dev server (hoặc chạy stop.bat để đóng tất cả).`n" -ForegroundColor Gray

pnpm dev
