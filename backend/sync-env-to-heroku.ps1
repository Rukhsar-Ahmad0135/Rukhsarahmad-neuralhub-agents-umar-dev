# Sync .env file to Heroku config vars
# Usage: .\sync-env-to-heroku.ps1 your-heroku-app-name

param(
    [Parameter(Mandatory=$true)]
    [string]$AppName
)

Write-Host "Syncing .env to Heroku app: $AppName" -ForegroundColor Green

if (-not (Test-Path ".env")) {
    Write-Host "Error: .env file not found!" -ForegroundColor Red
    exit 1
}

# Read .env file
$envVars = Get-Content .env | Where-Object { 
    $_ -match '^\s*[^#]' -and $_ -match '=' 
}

$successCount = 0
$skipCount = 0

foreach ($line in $envVars) {
    $parts = $line.Split('=', 2)
    if ($parts.Count -eq 2) {
        $key = $parts[0].Trim()
        $value = $parts[1].Trim()
        
        # Skip empty values
        if ([string]::IsNullOrWhiteSpace($value)) {
            Write-Host "Skipping $key (empty value)" -ForegroundColor Yellow
            $skipCount++
            continue
        }
        
        # Skip DATABASE_URL and REDIS_URL (Heroku manages these)
        if ($key -eq "DATABASE_URL" -or $key -eq "REDIS_URL") {
            Write-Host "Skipping $key (managed by Heroku addons)" -ForegroundColor Yellow
            $skipCount++
            continue
        }
        
        Write-Host "Setting $key..." -ForegroundColor Cyan
        
        # Use heroku config:set for each variable individually to avoid escaping issues
        try {
            heroku config:set "${key}=${value}" --app $AppName
            $successCount++
        }
        catch {
            Write-Host "Failed to set $key : $_" -ForegroundColor Red
        }
    }
}

Write-Host "`n================================" -ForegroundColor Green
Write-Host "Sync Complete!" -ForegroundColor Green
Write-Host "Success: $successCount variables" -ForegroundColor Green
Write-Host "Skipped: $skipCount variables" -ForegroundColor Yellow
Write-Host "================================" -ForegroundColor Green
Write-Host "`nVerify with: heroku config --app $AppName" -ForegroundColor Cyan
