# Backup DSpace PostgreSQL database and assetstore volume
param(
    [string]$BackupRoot = "$PSScriptRoot\..\backups"
)

$ErrorActionPreference = "Stop"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$dest = Join-Path $BackupRoot $timestamp
New-Item -ItemType Directory -Force -Path $dest | Out-Null

Write-Host "Backing up PostgreSQL database (dspacedb)..."
docker exec dspacedb pg_dump -U dspace -Fc dspace -f /tmp/dspace.dump
docker cp dspacedb:/tmp/dspace.dump (Join-Path $dest "dspace.dump")
docker exec dspacedb rm -f /tmp/dspace.dump

Write-Host "Backing up assetstore volume (d10_assetstore)..."
docker run --rm `
    -v d10_assetstore:/source:ro `
    -v "${dest}:/backup" `
    alpine:3.20 tar -czf /backup/assetstore.tar.gz -C /source .

Write-Host "Backup completed: $dest"
Get-ChildItem $dest | Format-Table Name, Length
