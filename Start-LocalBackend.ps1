$ErrorActionPreference='Stop'
$taskDocker=Join-Path $env:LOCALAPPDATA 'Programs/DockerDesktop/resources/bin/docker.exe'
if(!(Test-Path $taskDocker)){$taskDocker=(Get-Command docker -ErrorAction Stop).Source}
Push-Location -LiteralPath $PSScriptRoot
try {
 & $taskDocker compose up -d mysql-server rabbitmq
 if($LASTEXITCODE -ne 0){throw 'Docker chưa sẵn sàng. Hãy mở Docker Desktop rồi chạy lại.'}
 $taskLogs=Join-Path $PSScriptRoot 'scratch';New-Item -ItemType Directory -Path $taskLogs -Force | Out-Null
 foreach($taskService in @(@{Name='identity_service';Port=8081},@{Name='profile_service';Port=8082},@{Name='property_service';Port=8083},@{Name='demand_service';Port=8084},@{Name='booking_service';Port=8085},@{Name='payment_service';Port=8086})){
  if(Get-NetTCPConnection -State Listen -LocalPort $taskService.Port -ErrorAction SilentlyContinue){Write-Host "$($taskService.Name) đang chạy.";continue}
  $taskStamp=Get-Date -Format yyyyMMdd-HHmmss
  $taskRunner=Join-Path $PSScriptRoot 'Run-LocalService.ps1'
  Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$taskRunner`"",'-Service',$taskService.Name) -RedirectStandardOutput (Join-Path $taskLogs "$($taskService.Name)-$taskStamp.out.log") -RedirectStandardError (Join-Path $taskLogs "$($taskService.Name)-$taskStamp.err.log")
  Write-Host "Đang khởi động $($taskService.Name) tại cổng $($taskService.Port)."
 }
} finally {Pop-Location}
