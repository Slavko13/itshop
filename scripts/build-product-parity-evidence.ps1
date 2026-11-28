$ErrorActionPreference = 'Stop'

node scripts/capture-product-parity.mjs 13PB-0 13XJ-0 142J-0 144H-0 1465-0 1483-0
if ($LASTEXITCODE -ne 0) { throw 'Base product capture failed.' }

docker compose exec -T -e ITSOFT_PAPER_REVIEW_CHECK=1 wordpress wp eval-file /workspace/scripts/setup-paper-review-fixture.php --allow-root
if ($LASTEXITCODE -ne 0) {
    throw 'Start with a local database without existing Paper review fixtures.'
}

try {
    docker compose exec -T -e ITSOFT_PAPER_REVIEW_COUNT=5 wordpress wp eval-file /workspace/scripts/setup-paper-review-fixture.php --allow-root
    if ($LASTEXITCODE -ne 0) { throw 'Five-review fixture failed.' }
    node scripts/capture-product-parity.mjs 1394-0 13KB-0
    if ($LASTEXITCODE -ne 0) { throw 'Five-review capture failed.' }

    docker compose exec -T wordpress wp eval-file /workspace/scripts/setup-paper-review-fixture.php --allow-root
    if ($LASTEXITCODE -ne 0) { throw 'Eight-review fixture failed.' }
    node scripts/capture-product-parity.mjs 1ZX0-0 200D-0 203Q-0 209H-0
    if ($LASTEXITCODE -ne 0) { throw 'Eight-review capture failed.' }
} finally {
    docker compose exec -T wordpress wp eval-file /workspace/scripts/cleanup-paper-review-fixture.php --allow-root
    if ($LASTEXITCODE -ne 0) { throw 'Local fixture cleanup failed.' }
}

node scripts/compare-product-parity.mjs
if ($LASTEXITCODE -ne 0) { throw 'Product image comparison failed.' }
