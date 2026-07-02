# Start the worker
Write-Host "`nStarting RQ Worker for PDF processing..." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

uv run python -m src.worker_runner
