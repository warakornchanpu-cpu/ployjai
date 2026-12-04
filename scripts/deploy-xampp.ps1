# PloiJai (ปล่อยใจ) — Deploy Pure HTML/CSS/JS + PHP/MySQL to local XAMPP (zero build!)
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Target = "C:\xampp\htdocs\ploijai"

Write-Host "Deploying PloiJai to $Target ..." -ForegroundColor Cyan

New-Item -ItemType Directory -Force -Path $Target | Out-Null

# Copy HTML pages, manifest, and .htaccess
Get-ChildItem -Path $Root -File | Where-Object {
    $_.Extension -in ".html", ".webmanifest" -or $_.Name -eq ".htaccess"
} | ForEach-Object {
    Copy-Item -Force $_.FullName (Join-Path $Target $_.Name)
}

# Adjust RewriteBase for /ploijai/ subfolder in XAMPP
$htaccessPath = Join-Path $Target ".htaccess"
(Get-Content $htaccessPath -Raw) -replace "RewriteBase /", "RewriteBase /ploijai/" -replace "ErrorDocument 404 /404.html", "ErrorDocument 404 /ploijai/404.html" |
    Set-Content -Path $htaccessPath -NoNewline -Encoding UTF8

# Copy assets/ (CSS, JS, Images)
if (Test-Path (Join-Path $Target "assets")) { Remove-Item -Recurse -Force (Join-Path $Target "assets") }
Copy-Item -Recurse -Force (Join-Path $Root "assets") (Join-Path $Target "assets")

# Copy php-api/ (preserve existing config.local.php in XAMPP if already set)
$targetApi = Join-Path $Target "php-api"
New-Item -ItemType Directory -Force -Path $targetApi | Out-Null
Get-ChildItem -Path (Join-Path $Root "php-api") | Where-Object {
    $_.Name -ne "voice_tmp" -and ($_.Name -ne "config.local.php" -or -not (Test-Path (Join-Path $targetApi "config.local.php")))
} | ForEach-Object {
    Copy-Item -Recurse -Force $_.FullName (Join-Path $targetApi $_.Name)
}

Write-Host "Done! Open http://localhost/ploijai/ in your browser." -ForegroundColor Green
