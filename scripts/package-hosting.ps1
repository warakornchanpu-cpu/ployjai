# PloiJai (ปล่อยใจ) — Package Pure HTML/CSS/JS + PHP/MySQL for Shared Hosting (DirectAdmin / cPanel)
# Uses POSIX forward-slash (/) ZIP entry names so Linux extractors never create literal backslash filenames.
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$ZipPath = Join-Path $Root "ploijai-hosting-upload.zip"

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    $addFile = {
        param([string]$FullPath, [string]$RelPath)
        $entryName = $RelPath.Replace('\', '/').TrimStart('/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip, $FullPath, $entryName, [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }

    # 1. Root HTML files, manifest.webmanifest, and .htaccess
    Get-ChildItem -Path $Root -File | Where-Object {
        $_.Extension -in ".html", ".webmanifest" -or $_.Name -eq ".htaccess"
    } | ForEach-Object {
        & $addFile $_.FullName $_.Name
    }

    # 2. All files in assets/ (css, js, images)
    Get-ChildItem -Path (Join-Path $Root "assets") -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1)
        & $addFile $_.FullName $rel
    }

    # 3. php-api/ (excluding config.local.php and ephemeral voice_tmp/)
    Get-ChildItem -Path (Join-Path $Root "php-api") -Recurse -File | Where-Object {
        $_.Name -ne "config.local.php" -and $_.FullName -notmatch "[\\/]voice_tmp[\\/]"
    } | ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1)
        & $addFile $_.FullName $rel
    }
} finally {
    $zip.Dispose()
}

$sizeKb = [Math]::Round((Get-Item $ZipPath).Length / 1KB, 1)
Write-Host "Created $ZipPath ($sizeKb KB) — Ready to upload and extract in public_html/" -ForegroundColor Green
