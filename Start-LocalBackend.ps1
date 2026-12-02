param(
  [switch]$WithGateway
)
$ErrorActionPreference = 'Stop'
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
$taskDocker = if ($dockerCmd) { $dockerCmd.Source } else { Join-Path $env:LOCALAPPDATA 'Programs/DockerDesktop/resources/bin/docker.exe' }
if (!(Test-Path $taskDocker)) { throw 'Không tìm thấy Docker CLI. Hãy cài hoặc bật Docker Desktop.' }

Push-Location -LiteralPath $PSScriptRoot
try {
  & $taskDocker compose up -d mysql-server
  if ($LASTEXITCODE -ne 0) { throw 'Docker chưa sẵn sàng. Hãy mở Docker Desktop rồi chạy lại.' }

  $taskLogs = Join-Path $PSScriptRoot 'scratch'
  New-Item -ItemType Directory -Path $taskLogs -Force | Out-Null
  $taskRunner = Join-Path $PSScriptRoot 'Run-LocalService.ps1'

  # Register services by loopback IP when running locally through Eureka.
  if ($WithGateway) {
    $env:EUREKA_INSTANCE_PREFERIPADDRESS = 'true'
    $env:EUREKA_INSTANCE_IPADDRESS = '127.0.0.1'
  }
  $services = @()
  if ($WithGateway) {
    $services += @{ Name = 'discovery_server'; Port = 8761; Profile = '' }
  }
  $services += @(
    @{ Name = 'identity_service'; Port = 8081; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'profile_service'; Port = 8082; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'property_service'; Port = 8083; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'demand_service'; Port = 8084; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'booking_service'; Port = 8085; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'payment_service'; Port = 8086; Profile = if ($WithGateway) { '' } else { 'local' } },
    @{ Name = 'notification_service'; Port = 8087; Profile = if ($WithGateway) { '' } else { 'local' } }
  )
  if ($WithGateway) {
    $services += @{ Name = 'api-gateway'; Port = 8080; Profile = '' }
  }

  foreach ($svc in $services) {
    if (Get-NetTCPConnection -State Listen -LocalPort $svc.Port -ErrorAction SilentlyContinue) {
      Write-Host "$($svc.Name) đang chạy tại cổng $($svc.Port)."
      continue
    }
    $stamp = Get-Date -Format yyyyMMdd-HHmmss
    $argsList = @('-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$taskRunner`"",'-Service',$svc.Name)
    if ($svc.Profile) {
    $argsList += @('-Profile', $svc.Profile)
} elseif ($WithGateway -and $svc.Name -notin @('discovery_server','api-gateway')) {
    $argsList += @('-Profile', 'default')
}
    Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList $argsList `
      -RedirectStandardOutput (Join-Path $taskLogs "$($svc.Name)-$stamp.out.log") `
      -RedirectStandardError (Join-Path $taskLogs "$($svc.Name)-$stamp.err.log")
    Write-Host "Đang khởi động $($svc.Name) tại cổng $($svc.Port)..."
    if ($svc.Name -eq 'discovery_server') { Start-Sleep -Seconds 6 }
  }
} finally { Pop-Location }
