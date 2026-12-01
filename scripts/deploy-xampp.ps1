$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$target = 'C:\xampp\htdocs\ploijai'

Set-Location $projectRoot
$env:VITE_BASE = '/ploijai/'
npm run build

New-Item -ItemType Directory -Force -Path $target | Out-Null
Remove-Item -Path (Join-Path $target 'assets'), (Join-Path $target 'cat-patch-*.webp'), (Join-Path $target 'logo-full.png') -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item -Path (Join-Path $projectRoot 'dist\*') -Destination $target -Recurse -Force
Copy-Item -Path (Join-Path $projectRoot 'php-api') -Destination $target -Recurse -Force

$ht = @"
RewriteEngine On
RewriteBase /ploijai/
RewriteRule ^api/(.*)$ php-api/index.php [QSA,L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [QSA,L]
"@
[System.IO.File]::WriteAllText((Join-Path $target '.htaccess'), $ht, [System.Text.UTF8Encoding]::new($false))
Write-Host "Deployed PloiJai to $target (http://localhost/ploijai/)" -ForegroundColor Green
