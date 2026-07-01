# Worker startup script for Windows
Write-Host "Starting RQ Worker..." -ForegroundColor Green

# Activate virtual environment
if (Test-Path "venv\Scripts\Activate.ps1") {
    Write-Host "Activating virtual environment..." -ForegroundColor Cyan
    & "venv\Scripts\Activate.ps1"
} else {
    Write-Host "Virtual environment not found. Please run start-dev.ps1 first." -ForegroundColor Red
    exit 1
}

# Start the worker
Write-Host "`nStarting RQ Worker for PDF processing..." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

python -m src.worker_runner
