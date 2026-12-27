# Start (or rebuild) the DSpace 10.1 production stack
param(
    [switch]$Build
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    if ($Build) {
        & docker compose --env-file .env -p d10 -f DSpace-dspace-10.1/docker-compose.yml -f production/docker-compose.prod.yml build dspace-angular
        if ($LASTEXITCODE -ne 0) { throw "Angular production build failed" }
    }
    & docker compose --env-file .env -p d10 -f DSpace-dspace-10.1/docker-compose.yml -f production/docker-compose.prod.yml up -d --no-build
} finally {
    Pop-Location
}
