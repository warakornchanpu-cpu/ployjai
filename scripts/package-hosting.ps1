$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$projectRoot = Split-Path -Parent $PSScriptRoot
$stageDir = Join-Path $projectRoot '.hosting-stage'
$zipPath = Join-Path $projectRoot 'ploijai-hosting-upload.zip'

Set-Location $projectRoot
$env:VITE_BASE = '/'
npm run build

if (Test-Path $stageDir) { Remove-Item -Recurse -Force $stageDir }
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

New-Item -ItemType Directory -Force -Path $stageDir | Out-Null
Copy-Item -Path (Join-Path $projectRoot 'dist\*') -Destination $stageDir -Recurse -Force

$phpStage = Join-Path $stageDir 'php-api'
New-Item -ItemType Directory -Force -Path $phpStage | Out-Null
foreach ($file in @('index.php', 'db.php', 'config.php', 'config.local.example.php', 'schema.sql', '.htaccess')) {
  Copy-Item -Path (Join-Path $projectRoot "php-api\$file") -Destination $phpStage -Force
}

$rootHtaccess = @"
RewriteEngine On
RewriteBase /

# Block direct web access to PHP config, DB helper, SQL schema, and ephemeral voice files
RewriteRule ^php-api/(config|db|schema|voice_tmp) - [F,L]

# Route all /api/* requests to PHP API router
RewriteRule ^api/(.*)$ php-api/index.php [QSA,L]

# React SPA fallback for client-side routes
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [QSA,L]
"@
[System.IO.File]::WriteAllText((Join-Path $stageDir '.htaccess'), $rootHtaccess, [System.Text.UTF8Encoding]::new($false))

# Build ZIP with POSIX forward-slash entry names so Linux DirectAdmin/cPanel extracts folders cleanly (including dotfiles)
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  $stagePrefix = (Resolve-Path $stageDir).Path.TrimEnd('\') + '\'
  Get-ChildItem -Path $stageDir -Recurse -File -Force | ForEach-Object {
    $entryName = $_.FullName.Substring($stagePrefix.Length).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally {
  $zip.Dispose()
}
Remove-Item -Recurse -Force $stageDir

$sizeKb = [Math]::Round((Get-Item $zipPath).Length / 1KB, 1)
Write-Host "Created $zipPath ($sizeKb KB) — ready to upload & extract into public_html/ or htdocs/" -ForegroundColor Green
