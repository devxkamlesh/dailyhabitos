# Quick script to get auth token via Supabase Auth API
# Usage: .\scripts\get-auth-token.ps1 -Email "your-email@example.com" -Password "your-password"

param(
    [Parameter(Mandatory=$false)]
    [string]$Email = "kamleshgchoudhary007@gmail.com",
    
    [Parameter(Mandatory=$true)]
    [string]$Password
)

Write-Host "🔐 Getting auth token for $Email..." -ForegroundColor Cyan
Write-Host ""

$body = @{
    email = $Email
    password = $Password
} | ConvertTo-Json

$headers = @{
    "apikey" = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpra3ZybGVscnVoeHZ6bHVkdWhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5OTUyNzIsImV4cCI6MjA4MTU3MTI3Mn0.tyK_51VTQNY8yRbQaVSH8_7xn8Jybe5boujBbLRcEpg"
    "Content-Type" = "application/json"
}

try {
    $response = Invoke-RestMethod -Uri "https://zkkvrlelruhxvzluduhk.supabase.co/auth/v1/token?grant_type=password" `
        -Method Post `
        -Headers $headers `
        -Body $body
    
    Write-Host "✅ Successfully authenticated!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 Copy this token to your Postman environment:" -ForegroundColor Yellow
    Write-Host "────────────────────────────────────────────────────────────────────────────────"
    Write-Host $response.access_token -ForegroundColor White
    Write-Host "────────────────────────────────────────────────────────────────────────────────"
    Write-Host ""
    
    $expiresAt = [DateTimeOffset]::FromUnixTimeSeconds($response.expires_at).LocalDateTime
    Write-Host "📝 Token expires at: $expiresAt" -ForegroundColor Gray
    Write-Host ""
    Write-Host "🔧 To use in Postman:" -ForegroundColor Cyan
    Write-Host "1. Open Postman"
    Write-Host "2. Select 'Daily Habit OS - Production' environment"
    Write-Host "3. Set auth_token variable to the token above"
    Write-Host "4. Run your collection!"
    
} catch {
    Write-Host "❌ Authentication failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Make sure:" -ForegroundColor Yellow
    Write-Host "  - Email is correct"
    Write-Host "  - Password is correct"
    Write-Host "  - User exists in the database"
}
