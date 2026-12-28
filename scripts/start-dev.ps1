# Start the DSpace 10.1 development stack (http://localhost:4000)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    & docker compose --env-file .env -p d10 -f DSpace-dspace-10.1/docker-compose.yml -f dev/docker-compose.dev.yml up -d --remove-orphans
    if ($LASTEXITCODE -ne 0) { throw "Failed to start DSpace dev stack" }
} finally {
    Pop-Location
}
