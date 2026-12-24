# Starts the Flask backend API (port 5000) and Vite frontend dev server (port 5173)
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting Flask backend on http://127.0.0.1:5000 ..." -ForegroundColor Cyan
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\backend'; python app.py"

Write-Host "Starting Vite frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\frontend'; npm run dev"

Write-Host "Both servers launched! Open http://localhost:5173 in your browser." -ForegroundColor Green
