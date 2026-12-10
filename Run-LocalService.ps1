param(
  [ValidateSet('discovery_server','api-gateway','identity_service','profile_service','property_service','booking_service','demand_service','payment_service','notification_service')]
  [string]$Service,
  [string]$Profile = 'local'
)
$ErrorActionPreference = 'Stop'
$taskRoot = $PSScriptRoot

# Tự động dùng JDK 25 nếu máy đang mặc định JDK < 25 (không ảnh hưởng máy đã cài sẵn JDK 25+)
$currentJavaExe = if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
  Join-Path $env:JAVA_HOME 'bin\java.exe'
} else {
  (Get-Command java -ErrorAction SilentlyContinue).Source
}
$javaMajor = 0
if ($currentJavaExe) {
  $verLine = (& $currentJavaExe -version 2>&1 | Select-Object -First 1) -as [string]
  if ($verLine -match 'version "(\d+)') { $javaMajor = [int]$Matches[1] }
}
if ($javaMajor -lt 25) {
  $jdk25 = @(
    Get-ChildItem 'C:\Program Files\Java\jdk-25*','C:\Program Files\Eclipse Adoptium\jdk-25*',(Join-Path $env:USERPROFILE '.jdk\jdk-25*'),'C:\Program Files\JetBrains\IntelliJ IDEA*\jbr' -Directory -ErrorAction SilentlyContinue
  ) | Where-Object { Test-Path (Join-Path $_.FullName 'bin\javac.exe') } | Select-Object -First 1
  if (-not $jdk25) {
    throw 'JDK 25 or newer is required. Install JDK 25 and set JAVA_HOME before starting a service.'
  }
  $env:JAVA_HOME = $jdk25.FullName
  $env:Path = (Join-Path $jdk25.FullName 'bin') + ';' + $env:Path
}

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
