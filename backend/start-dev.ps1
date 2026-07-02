# Development startup script for Windows
Write-Host "Starting FastAPI Backend in Development Mode..." -ForegroundColor Green

# Check if uv is installed
if (-not (Get-Command "uv" -ErrorAction SilentlyContinue)) {
    Write-Host "uv not found. Installing uv (modern Python manager)..." -ForegroundColor Yellow
    powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
    # Add uv to current session path
    $env:Path += ";$env:USERPROFILE\.local\bin"
}

# Sync dependencies and Python version (like 'npm install')
Write-Host "Syncing environment and Python version..." -ForegroundColor Cyan
uv sync --python 3.11

# Start the server (like 'npm run dev')
Write-Host "`nStarting FastAPI server on http://localhost:5003" -ForegroundColor Green
Write-Host "Python Version: $(uv run python --version)" -ForegroundColor Gray
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

uv run uvicorn src.main:app --reload --port 5003
