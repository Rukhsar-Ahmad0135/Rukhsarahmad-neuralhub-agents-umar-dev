# Development startup script for Windows
Write-Host "Starting FastAPI Backend in Development Mode..." -ForegroundColor Green

# Check if virtual environment exists
if (-not (Test-Path "venv")) {
    Write-Host "Virtual environment not found. Creating one..." -ForegroundColor Yellow
    python -m venv venv
}

# Activate virtual environment
Write-Host "Activating virtual environment..." -ForegroundColor Cyan
& "venv\Scripts\Activate.ps1"

# Install/update dependencies
Write-Host "Installing dependencies..." -ForegroundColor Cyan
pip install -r requirements.txt

# Start the server
Write-Host "`nStarting FastAPI server on http://localhost:5003" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host "`nDon't forget to start the worker in another terminal:" -ForegroundColor Magenta
Write-Host "  venv\Scripts\activate" -ForegroundColor White
Write-Host "  python -m src.worker_runner" -ForegroundColor White
Write-Host ""

uvicorn src.main:app --reload --port 5003
