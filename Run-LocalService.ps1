param(
  [ValidateSet('discovery_server','api-gateway','identity_service','profile_service','property_service','booking_service','demand_service','payment_service','notification_service')]
  [string]$Service,
  [string]$Profile = 'local'
)
$ErrorActionPreference = 'Stop'
$taskRoot = $PSScriptRoot

$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
if ($mvnCmd) {
  $mavenExe = $mvnCmd.Source
} else {
  $mvnw = Join-Path $taskRoot "BE/$Service/mvnw.cmd"
  if (Test-Path $mvnw) { $mavenExe = $mvnw }
  else { throw "Không tìm thấy Maven (mvn) trong PATH hoặc mvnw.cmd trong BE/$Service." }
}

Set-Location -LiteralPath (Join-Path $taskRoot "BE/$Service")
if ($Service -in @('discovery_server','api-gateway') -or [string]::IsNullOrWhiteSpace($Profile)) {
  & $mavenExe spring-boot:run
} else {
  & $mavenExe spring-boot:run "-Dspring-boot.run.profiles=$Profile"
}
exit $LASTEXITCODE
