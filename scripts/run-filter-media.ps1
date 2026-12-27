# Run DSpace media-filter (generates PDF thumbnails and extracts full text for Solr search)
# Can be scheduled in Windows Task Scheduler to run daily/hourly.
$ErrorActionPreference = "Stop"

Write-Host "Running DSpace filter-media..."
docker exec dspace /dspace/bin/dspace filter-media
if ($LASTEXITCODE -ne 0) {
    throw "filter-media failed with exit code $LASTEXITCODE"
}
Write-Host "filter-media completed successfully."
