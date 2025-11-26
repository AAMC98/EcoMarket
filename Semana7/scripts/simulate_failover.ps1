# Simulate failover: stop primary, promote replica1, run a short load test against new primary
# Usage: run from repo root in PowerShell

Write-Host "Stopping primary container 'pg_primary'..."
docker stop pg_primary

Write-Host "Promoting replica1 (pg_replica1)..."
docker exec -u postgres pg_replica1 psql -c "SELECT pg_promote();"

Write-Host "Waiting for promotion to complete..."
Start-Sleep -Seconds 5

# Run a short load test pointing to new primary (replica1 host is mapped to host port 5433)
$venv = Join-Path -Path $PSScriptRoot -ChildPath "..\.venv311\Scripts\python.exe"
if (-Not (Test-Path $venv)) { $venv = "python" }

Write-Host "Running short load test against promoted node (host: localhost port 5433)..."
$env:PG_PRIMARY_HOST = "localhost"
$env:PG_PRIMARY_PORT = "5433"
$env:PG_REPLICA1_HOST = "localhost"
$env:PG_REPLICA1_PORT = "5434"
& $venv "tools/load_test.py" --writes 10 --reads 20 --delay 0.05

Write-Host "Failover simulation complete. To restore original topology, bring back original primary container and re-bootstrap it as a replica."