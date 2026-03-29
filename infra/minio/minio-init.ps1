# Folio — MinIO bootstrap for Windows (PowerShell).
# Equivalent to `make minio-init` when GNU Make uses cmd.exe and breaks on `until`/`/dev/null`.
# Usage (from repo root):  pwsh -File infra\minio\minio-init.ps1
# Requires: Docker Desktop, Python on PATH, D:\folio\.env with MINIO_ROOT_* set.

$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $Root

Write-Host "[minio-init.ps1] Generating seed cover files..."
python (Join-Path $Root "infra\minio\prepare_seed_covers.py")

$healthUrl = "http://localhost:9000/minio/health/live"
Write-Host "[minio-init.ps1] Waiting for MinIO at $healthUrl ..."
$deadline = (Get-Date).AddMinutes(2)
while ((Get-Date) -lt $deadline) {
    try {
        Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 5 | Out-Null
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}
try {
    Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 5 | Out-Null
} catch {
    throw "MinIO did not become healthy at $healthUrl"
}

Write-Host "[minio-init.ps1] Configuring bucket and mirroring seed covers..."
$seedPath = Join-Path $Root "infra\minio\seed-covers"
docker run --rm `
    --network folio_folio-net `
    --env-file (Join-Path $Root ".env") `
    -v "${seedPath}:/seed" `
    --entrypoint sh `
    minio/mc:latest `
    -c 'mc alias set folio http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" && mc mb --ignore-existing folio/folio-covers && mc anonymous set download folio/folio-covers && mc mirror --overwrite /seed/ folio/folio-covers/'

Write-Host "[minio-init.ps1] Done. Console: http://localhost:9001"
