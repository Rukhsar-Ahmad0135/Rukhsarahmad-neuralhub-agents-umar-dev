# Test script for FastAPI backend
param(
    [string]$BaseUrl = "http://localhost:5003",
    [string]$UserId = "test_user_123"
)

Write-Host "Testing FastAPI Backend at: $BaseUrl" -ForegroundColor Green
Write-Host ""

# Test 1: Root endpoint
Write-Host "Test 1: GET /" -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/" -Method Get
    Write-Host "✅ Success: $($response.message)" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 2: Health endpoint
Write-Host "Test 2: GET /health" -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
    Write-Host "✅ Success: Status = $($response.status)" -ForegroundColor Green
    Write-Host "   Database: $($response.checks.database)" -ForegroundColor Yellow
    Write-Host "   Redis: $($response.checks.redis)" -ForegroundColor Yellow
} catch {
    Write-Host "❌ Failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 3: Get PDFs
Write-Host "Test 3: GET /pdfs/$UserId" -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/pdfs/$UserId" -Method Get
    Write-Host "✅ Success: Found $($response.pdfs.Count) PDFs" -ForegroundColor Green
    if ($response.pdfs.Count -gt 0) {
        Write-Host "   First PDF: $($response.pdfs[0].originalName)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Failed: $_" -ForegroundColor Red
}
Write-Host ""

# Test 4: Chat endpoint (only if documents exist)
Write-Host "Test 4: GET /chat?question=test&userId=$UserId" -ForegroundColor Cyan
try {
    $encodedQuestion = [System.Web.HttpUtility]::UrlEncode("What is in the documents?")
    $response = Invoke-RestMethod -Uri "$BaseUrl/chat?question=$encodedQuestion&userId=$UserId" -Method Get
    Write-Host "✅ Success: Got response" -ForegroundColor Green
    Write-Host "   Message length: $($response.message.Length) chars" -ForegroundColor Yellow
    if ($response.isEmpty) {
        Write-Host "   ℹ️  No documents uploaded yet" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Failed: $_" -ForegroundColor Red
}
Write-Host ""

Write-Host "Testing complete!" -ForegroundColor Green
