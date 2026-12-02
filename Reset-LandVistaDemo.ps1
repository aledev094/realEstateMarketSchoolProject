param([string]$ProjectRoot = (Get-Location).Path, [switch]$ResetDemo, [switch]$VerifyClean)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $ProjectRoot).Path
$src = Join-Path $PSScriptRoot 'demo'
$sqlFile = Join-Path $src 'demo-data.sql'
$assetSrc = Join-Path $src 'assets'
$dest = Join-Path $root 'FE/pictures/demo'
if (!(Test-Path -LiteralPath (Join-Path $root 'Run-LocalService.ps1')) -or !(Test-Path -LiteralPath (Join-Path $root 'docker-compose.yml')) -or !(Test-Path -LiteralPath (Join-Path $root 'FE/property-detail.html'))) { throw 'Run from the LandVista project root.' }
if (!(Test-Path -LiteralPath $sqlFile) -or !(Test-Path -LiteralPath (Join-Path $src 'demo-accounts.csv'))) { throw 'Extract the whole ZIP first; do not run script alone.' }
$expected = @(Import-Csv -LiteralPath (Join-Path $src 'demo-accounts.csv'))
if ($expected.Count -ne 14 -or @(Get-ChildItem -LiteralPath $assetSrc -Filter 'lv-property-*.jpg' -File).Count -ne 72) { throw 'Incomplete demo package.' }
$known = @($expected | ForEach-Object {$_.id})
$knownProfiles = @($known | ForEach-Object {$_ -replace '^acc-','prof-'})
$required = @('acc-admin-01','acc-seller-01','acc-seller-02','acc-buyer-01')
$container = 'realestate-mysql'
$image = & docker inspect --format '{{.Config.Image}}' $container
if ($LASTEXITCODE -ne 0 -or [string]$image -ne 'mysql:8.0') { throw 'Expected local mysql:8.0 container realestate-mysql. Nothing changed.' }
$port = & docker port $container '3306/tcp'
if ($LASTEXITCODE -ne 0 -or !(@($port) -match ':3307$')) { throw 'Expected MySQL local port 3307. Nothing changed.' }
function Db([string]$query) {
    # Only ASCII preflight queries are sent through the PowerShell pipeline. UTF-8 data is copied as a file.
    $result = $query | & docker exec -i realestate-mysql sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -u root --default-character-set=utf8mb4 --batch --raw --skip-column-names'
    if ($LASTEXITCODE -ne 0) { throw 'Database query failed.' }
    return $result
}
$accountIds = @(Db 'SELECT id FROM realestate_identity.accounts ORDER BY id;')
$profilePairs = @(Db 'SELECT CONCAT(id,CHAR(9),account_id) FROM realestate_profile.profiles ORDER BY id;')
foreach ($id in $accountIds) { if ($known -cnotcontains $id) { throw "Unknown/non-seeded account detected: $id. Nothing changed; do not bypass this safety check." } }
foreach ($id in $required) { if ($accountIds -cnotcontains $id) { throw "Missing original account $id. Nothing changed." } }
foreach ($line in $profilePairs) { $parts = $line -split "`t"; if ($parts.Count -ne 2 -or $knownProfiles -cnotcontains $parts[0] -or $known -cnotcontains $parts[1] -or ($parts[0] -replace '^prof-','acc-') -cne $parts[1]) { throw 'Unknown or mismatched profile. Nothing changed.' } }
foreach ($id in $required) { $pair = ($id -replace '^acc-','prof-') + "`t" + $id; if ($profilePairs -cnotcontains $pair) { throw "Missing original profile for $id. Nothing changed." } }
$engines = @(Db "SELECT CONCAT(TABLE_SCHEMA,'.',TABLE_NAME,':',COALESCE(ENGINE,'')) FROM information_schema.TABLES WHERE TABLE_SCHEMA IN ('realestate_identity','realestate_profile','realestate_property','realestate_demand','realestate_booking','realestate_payment','realestate_notification') AND TABLE_TYPE='BASE TABLE';")
$tables = @('realestate_identity.accounts','realestate_identity.refresh_tokens','realestate_identity.verification_tokens','realestate_profile.profiles','realestate_profile.seller_verifications','realestate_profile.saved_properties','realestate_profile.reviews','realestate_profile.reports','realestate_property.properties','realestate_property.property_images','realestate_property.property_comments','realestate_property.property_documents','realestate_demand.demands','realestate_demand.demand_proposals','realestate_demand.demand_saves','realestate_booking.appointments','realestate_booking.booking_notices','realestate_payment.wallets','realestate_payment.vip_memberships','realestate_payment.transactions','realestate_notification.notifications')
foreach ($t in $tables) { if ($engines -notcontains ($t+':InnoDB')) { throw "Missing expected InnoDB table: $t. Nothing changed." } }
# Catch email/phone changes to seeded accounts before any reset. New account IDs cannot collide with original identities.
$originalEmails = @(Db "SELECT CONCAT(id,CHAR(9),email) FROM realestate_identity.accounts WHERE id IN ('acc-admin-01','acc-seller-01','acc-seller-02','acc-buyer-01');")
foreach($p in $expected | Where-Object {$required -contains $_.id}) { if ($originalEmails -cnotcontains ($p.id+"`t"+$p.email)) { throw "Original demo email changed: $($p.id). Nothing changed." } }
# Guard against non-demo property owners, including orphaned rows.
$owners = @(Db 'SELECT DISTINCT profile_id FROM realestate_property.properties;')
foreach($o in $owners) { if ($knownProfiles -cnotcontains $o) { throw "Non-seeded property owner $o. Nothing changed." } }
Write-Host 'PREFLIGHT OK - local demo database, expected InnoDB tables, seeded accounts only.' -ForegroundColor Green
function Assert-CleanDemo {
    $expectedClean = @('properties=24', 'all_properties=24', 'images=72', 'accounts=14', 'profiles=14', 'verified_sellers=5', 'approved_seed_kyc=5', 'all_kyc=5', 'wallets=14', 'nonzero_wallets=0', 'nonfree_profiles=0', 'invalid_property_owners=0', 'orphan_images=0', 'booking_notices=0', 'appointments=0', 'demand_saves=0', 'demand_proposals=0', 'demands=0', 'saved_properties=0', 'reviews=0', 'reports=0', 'property_documents=0', 'property_comments=0', 'notifications=0', 'transactions=0', 'vip_memberships=0', 'refresh_tokens=0', 'verification_tokens=0')
    $actualClean = @(Db "SELECT CONCAT('properties=', (SELECT COUNT(*) FROM realestate_property.properties WHERE status='AVAILABLE' AND priority_until IS NULL)); SELECT CONCAT('all_properties=', (SELECT COUNT(*) FROM realestate_property.properties)); SELECT CONCAT('images=', (SELECT COUNT(*) FROM realestate_property.property_images)); SELECT CONCAT('accounts=', (SELECT COUNT(*) FROM realestate_identity.accounts)); SELECT CONCAT('profiles=', (SELECT COUNT(*) FROM realestate_profile.profiles)); SELECT CONCAT('verified_sellers=', (SELECT COUNT(*) FROM realestate_profile.profiles p JOIN realestate_identity.accounts a ON p.account_id=a.id WHERE a.role='SELLER' AND p.kyc_status='VERIFIED')); SELECT CONCAT('approved_seed_kyc=', (SELECT COUNT(*) FROM realestate_profile.seller_verifications WHERE status='APPROVED')); SELECT CONCAT('all_kyc=', (SELECT COUNT(*) FROM realestate_profile.seller_verifications)); SELECT CONCAT('wallets=', (SELECT COUNT(*) FROM realestate_payment.wallets)); SELECT CONCAT('nonzero_wallets=', (SELECT COUNT(*) FROM realestate_payment.wallets WHERE balance<>0)); SELECT CONCAT('nonfree_profiles=', (SELECT COUNT(*) FROM realestate_profile.profiles WHERE COALESCE(account_tier,'')<>'FREE')); SELECT CONCAT('invalid_property_owners=', (SELECT COUNT(*) FROM realestate_property.properties p LEFT JOIN realestate_profile.profiles x ON p.profile_id=x.id LEFT JOIN realestate_identity.accounts a ON x.account_id=a.id WHERE x.id IS NULL OR a.id IS NULL OR a.role<>'SELLER' OR x.kyc_status<>'VERIFIED')); SELECT CONCAT('orphan_images=', (SELECT COUNT(*) FROM realestate_property.property_images i LEFT JOIN realestate_property.properties p ON i.property_id=p.id WHERE p.id IS NULL)); SELECT CONCAT('booking_notices=', (SELECT COUNT(*) FROM realestate_booking.booking_notices)); SELECT CONCAT('appointments=', (SELECT COUNT(*) FROM realestate_booking.appointments)); SELECT CONCAT('demand_saves=', (SELECT COUNT(*) FROM realestate_demand.demand_saves)); SELECT CONCAT('demand_proposals=', (SELECT COUNT(*) FROM realestate_demand.demand_proposals)); SELECT CONCAT('demands=', (SELECT COUNT(*) FROM realestate_demand.demands)); SELECT CONCAT('saved_properties=', (SELECT COUNT(*) FROM realestate_profile.saved_properties)); SELECT CONCAT('reviews=', (SELECT COUNT(*) FROM realestate_profile.reviews)); SELECT CONCAT('reports=', (SELECT COUNT(*) FROM realestate_profile.reports)); SELECT CONCAT('property_documents=', (SELECT COUNT(*) FROM realestate_property.property_documents)); SELECT CONCAT('property_comments=', (SELECT COUNT(*) FROM realestate_property.property_comments)); SELECT CONCAT('notifications=', (SELECT COUNT(*) FROM realestate_notification.notifications)); SELECT CONCAT('transactions=', (SELECT COUNT(*) FROM realestate_payment.transactions)); SELECT CONCAT('vip_memberships=', (SELECT COUNT(*) FROM realestate_payment.vip_memberships)); SELECT CONCAT('refresh_tokens=', (SELECT COUNT(*) FROM realestate_identity.refresh_tokens)); SELECT CONCAT('verification_tokens=', (SELECT COUNT(*) FROM realestate_identity.verification_tokens));")
    foreach($entry in $expectedClean){ if($actualClean -cnotcontains $entry){ throw "Clean baseline mismatch: $entry. Do not publish." } }
    $actualClean | ForEach-Object { Write-Host $_ }
    Write-Host 'CLEAN BASELINE VERIFIED' -ForegroundColor Green
}
if ($VerifyClean) { Assert-CleanDemo; return }
if (!$ResetDemo) { Write-Host 'CHECK ONLY. To apply the replacement, rerun with -ResetDemo.'; return }
$stamp = (Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[guid]::NewGuid().ToString('N').Substring(0,6)
$backup = Join-Path $HOME ('LVBackups/Demo-'+$stamp)
New-Item -ItemType Directory -Path $backup -Force | Out-Null
$tmpBackup = '/tmp/lv-backup-'+$stamp+'.sql'
$tmpSeed = '/tmp/lv-seed-'+$stamp+'.sql'
$labelPath = Join-Path $root 'FE/property-detail.html'
$utf8 = [Text.UTF8Encoding]::new($false)
try {
    # Use docker exec shell redirection and docker cp so UTF-8 backup bytes are not altered by PS 5.1.
    $dump = 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysqldump -u root --default-character-set=utf8mb4 --single-transaction --set-gtid-purged=OFF --no-tablespaces --databases realestate_identity realestate_profile realestate_property realestate_demand realestate_booking realestate_payment realestate_notification > '+$tmpBackup
    & docker exec $container sh -c $dump
    if ($LASTEXITCODE -ne 0) { throw 'Backup failed. Database unchanged.' }
    $localBackup = Join-Path $backup 'database-before.sql'
    & docker cp "${container}:${tmpBackup}" $localBackup
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $localBackup) -or (Get-Item -LiteralPath $localBackup).Length -lt 1000) { throw 'Backup not verified. Database unchanged.' }
    $tail = Get-Content -LiteralPath $localBackup -Tail 5
    if (!($tail -match 'Dump completed')) { throw 'Backup completion marker missing. Database unchanged.' }
    Write-Host "BACKUP READY: $localBackup" -ForegroundColor Green
    Copy-Item -LiteralPath $labelPath -Destination (Join-Path $backup 'property-detail.html') -Force
    if (Test-Path -LiteralPath $dest) { Copy-Item -LiteralPath $dest -Destination (Join-Path $backup 'previous-demo-assets') -Recurse -Force }
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    Get-ChildItem -LiteralPath $assetSrc -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $dest $_.Name) -Force }
    # Neutral label for all listing pictures; generated reference imagery carries its own demo watermark.
    $html = [IO.File]::ReadAllText($labelPath)
    $old = 'Ảnh thực tế'
    $new = 'Hình ảnh bất động sản'
    if ($html.Contains($old)) { [IO.File]::WriteAllText($labelPath,$html.Replace($old,$new),$utf8) }
    # Install reusable source files for Git and future reset, without overwriting init_dbs.sql.
    $projectDemo = Join-Path $root 'demo'
    if ([IO.Path]::GetFullPath($src).TrimEnd('\') -ine [IO.Path]::GetFullPath($projectDemo).TrimEnd('\')) {
        New-Item -ItemType Directory -Path $projectDemo -Force | Out-Null
        Get-ChildItem -LiteralPath $src | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $projectDemo -Recurse -Force }
        Copy-Item -LiteralPath $PSCommandPath -Destination (Join-Path $root 'Reset-LandVistaDemo.ps1') -Force
    }
    & docker cp $sqlFile "${container}:${tmpSeed}"
    if ($LASTEXITCODE -ne 0) { throw 'Could not copy seed SQL. Database unchanged.' }
    # No --force: MySQL stops on SQL error and disconnect rolls back uncommitted DML.
    & docker exec $container sh -c ('MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -u root --default-character-set=utf8mb4 --batch < '+$tmpSeed)
    if ($LASTEXITCODE -ne 0) { throw 'Seed SQL failed. Uncommitted DML rolls back; backup retained. Do not rerun blindly.' }
    Write-Host 'DEMO SQL COMMITTED' -ForegroundColor Green
    Assert-CleanDemo
    Write-Host 'DEMO RESET SUCCESS. Log out, sign in again and Ctrl+F5. No service restarted.' -ForegroundColor Green
} finally {
    & docker exec $container rm -f $tmpBackup $tmpSeed | Out-Null
}
