param([Parameter(Mandatory=$true)][string]$ProjectRoot,[string]$LanIp='', [ValidateRange(1,60)][int]$QrMinutes=5,[switch]$LocalOnly,[switch]$AskGeminiKey,[string]$GeminiModel='gemini-3.5-flash-lite')
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $ProjectRoot).Path
$runner=Join-Path $root 'Run-LocalService.ps1';if(!(Test-Path -LiteralPath $runner)){throw 'Incorrect project root.'}
if($LocalOnly){$LanIp='127.0.0.1'}
if(!$LanIp){$cfg=Get-NetIPConfiguration|Where-Object {$_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up'}|Select-Object -First 1;if($cfg){$LanIp=@($cfg.IPv4Address.IPAddress)[0]}}
$ip=$null;if(![Net.IPAddress]::TryParse($LanIp,[ref]$ip) -or $ip.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork){throw 'No usable IPv4. Run ipconfig and supply -LanIp with your Wi-Fi IPv4, or use -LocalOnly.'}
$b=$ip.GetAddressBytes();if(!($b[0] -eq 127 -or $b[0] -eq 10 -or ($b[0] -eq 172 -and $b[1] -ge 16 -and $b[1] -le 31) -or ($b[0] -eq 192 -and $b[1] -eq 168))){throw 'Private LAN IPv4 only.'}
if($LanIp -ne '127.0.0.1' -and !(Get-NetIPAddress -IPAddress $LanIp -AddressFamily IPv4 -ErrorAction SilentlyContinue)){throw 'LAN IP not assigned to this machine.'}
$env:EUREKA_INSTANCE_PREFERIPADDRESS='true';$env:EUREKA_INSTANCE_IPADDRESS='127.0.0.1';$env:PAYMENT_DEMO_ENABLED='true';$env:PAYMENT_QR_EXPIRY_MINUTES=[string]$QrMinutes;$env:LANDVISTA_DEMO_CHECKOUT_BASE="http://${LanIp}:8086";$env:LANDVISTA_AI_MODEL=$GeminiModel
# Local classroom signing secret, never stored in project or printed. Old links from before V2 may no longer validate.
$secretDir=Join-Path $env:LOCALAPPDATA 'LandVistaDemo';New-Item -ItemType Directory -Path $secretDir -Force|Out-Null;$secretPath=Join-Path $secretDir 'qr-signing-key.txt'
if(!(Test-Path -LiteralPath $secretPath)){$bytes=New-Object byte[] 48;$rng=[Security.Cryptography.RandomNumberGenerator]::Create();try{$rng.GetBytes($bytes)}finally{$rng.Dispose()};[IO.File]::WriteAllText($secretPath,[Convert]::ToBase64String($bytes))}
$env:LANDVISTA_DEMO_SIGNING_KEY=[IO.File]::ReadAllText($secretPath).Trim()
if($AskGeminiKey){
 $null=Read-Host 'Copy Gemini API key to clipboard, then press ENTER only (do not paste into terminal)'
 $key=([string](Get-Clipboard -Raw)).Trim()
 if($key -notmatch '^[A-Za-z0-9._-]{20,}$'){throw 'Clipboard does not contain a valid-looking API key.'}
 $env:GEMINI_API_KEY=$key;$key=$null;Set-Clipboard -Value 'LandVista'
}
$services=[ordered]@{discovery_server=8761;identity_service=8081;profile_service=8082;property_service=8083;demand_service=8084;booking_service=8085;payment_service=8086;notification_service=8087;'api-gateway'=8080}
foreach($name in $services.Keys){$port=$services[$name];if(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue){throw "Port $port already occupied. Stop the previous LandVista instance deliberately before V2 startup. No processes were stopped."}}
Push-Location -LiteralPath $root
try{
 & docker compose up -d mysql-server
 if($LASTEXITCODE -ne 0){throw 'Docker/MySQL failed. Open Docker Desktop and retry.'}
 $healthy=$false;for($i=0;$i -lt 45;$i++){ $state=& docker inspect --format '{{.State.Health.Status}}' realestate-mysql 2>$null;if($state -eq 'healthy'){$healthy=$true;break};Start-Sleep -Seconds 2 };if(!$healthy){throw 'MySQL did not become healthy. Check docker ps and logs. Do not reset the database.'}
 $logDir=Join-Path $root 'scratch';New-Item -ItemType Directory -Path $logDir -Force|Out-Null
 $stamp=Get-Date -Format yyyyMMdd-HHmmss
 foreach($name in $services.Keys){$port=$services[$name];$argsList=@('-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$runner`"",'-Service',$name,'-Profile','default');$out=Join-Path $logDir "$name-$stamp.out.log";$err=Join-Path $logDir "$name-$stamp.err.log";Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList $argsList -RedirectStandardOutput $out -RedirectStandardError $err|Out-Null;Write-Host "START $name : $port" -ForegroundColor Cyan
  $ready=$false;for($i=0;$i -lt 120;$i++){if(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue){$ready=$true;break};Start-Sleep -Seconds 2};if(!$ready){throw "Service $name did not listen. Read the last lines in scratch/$name-$stamp.out.log and .err.log. Existing running services were not stopped."};Write-Host "LISTEN $port" -ForegroundColor Green
 }
 Write-Host "Backend started. QR checkout base: $env:LANDVISTA_DEMO_CHECKOUT_BASE; expiry $QrMinutes minutes."
 Write-Host 'Open Eureka: http://localhost:8761. Check eight registered UP apps. Launch FE/index.html with VS Code Live Server on port 5500.'
 Write-Host 'Keep phone and PC on trusted same Wi-Fi; no public port forwarding. If AI key not configured, only domain refusal works.'
}finally{Pop-Location;Remove-Item Env:GEMINI_API_KEY -ErrorAction SilentlyContinue;Remove-Item Env:LANDVISTA_DEMO_SIGNING_KEY -ErrorAction SilentlyContinue}
