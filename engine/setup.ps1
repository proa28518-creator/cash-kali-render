# Cartoon Studio: one-time setup (Windows). Safe to run again.
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
Write-Host "`n== Cartoon Studio setup =="
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host "Node.js is missing. Install the LTS version from https://nodejs.org, restart the Claude app, then run this again."; exit 1 }
$major = [int]((node --version).TrimStart("v").Split(".")[0])
if ($major -lt 20) { Write-Host "Node.js $(node --version) is too old. Install the LTS version from https://nodejs.org"; exit 1 }
Write-Host "`n[1/3] The video engine (a few minutes)..."
npm ci --no-audit --no-fund --loglevel=error
if ($LASTEXITCODE -ne 0) { Write-Host "That did not work. Check the internet connection and run setup again."; exit 1 }
Write-Host "`n[2/3] Word timing (about 150 MB)..."
node tools/whisper.mjs
Write-Host "`n[3/3] A test picture..."
node tools/test-picture.mjs
if ($LASTEXITCODE -ne 0) { Write-Host "The test picture failed. Tell Claude: something's wrong."; exit 1 }
node cartoon.mjs doctor
Write-Host "`nReady."
exit 0
