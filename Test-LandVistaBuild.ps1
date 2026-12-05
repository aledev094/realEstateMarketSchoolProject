param([Parameter(Mandatory=$true)][string]$ProjectRoot,[switch]$UnitTests,[string]$JavaHome)
$ErrorActionPreference='Stop'
if($JavaHome){
 $resolvedJava=(Resolve-Path -LiteralPath $JavaHome).Path
 if(-not (Test-Path -LiteralPath (Join-Path $resolvedJava 'bin/javac.exe'))){throw 'JavaHome must point to a JDK with javac.'}
 $env:JAVA_HOME=$resolvedJava
 $env:PATH=(Join-Path $resolvedJava 'bin')+';'+$env:PATH
}
$root=(Resolve-Path -LiteralPath $ProjectRoot).Path
$services=@('discovery_server','api-gateway','identity_service','profile_service','property_service','demand_service','booking_service','payment_service','notification_service')
$units=@{identity_service='RegistrationWorkflowTests';payment_service='PaymentServiceUnitTest,AccountPlanTests,DemoCheckoutControllerTests';property_service='PropertyCoordinatesTest,PropertyMediaResponseTests,PropertyEditAccessTests,PropertyModerationTests,PropertyUploadServiceTests,LandVistaAiScopeTest';notification_service='NotificationServiceUnitTest';profile_service='VerificationWorkflowTests';booking_service='BookingLifecycleTests';demand_service='DemandFieldsTests'}
$fail=@()
foreach($s in $services){
 Push-Location (Join-Path $root "BE/$s")
 try{
  $mvn=Get-Command mvn -ErrorAction SilentlyContinue
  $exe=if($mvn){$mvn.Source}else{(Join-Path (Get-Location).Path 'mvnw.cmd')}
  Write-Host "COMPILING $s" -ForegroundColor Cyan
  & $exe -q '-DskipTests' compile
  if($LASTEXITCODE -ne 0){$fail+=$s;Write-Host "FAIL $s compile" -ForegroundColor Red;continue}
  Write-Host "PASS $s compile" -ForegroundColor Green
  if($UnitTests -and $units.ContainsKey($s)){
    & $exe -q "-Dtest=$($units[$s])" test
    if($LASTEXITCODE -ne 0){$fail+="$s tests";Write-Host "FAIL $s tests" -ForegroundColor Red}else{Write-Host "PASS $s selected unit tests" -ForegroundColor Green}
  }
 }finally{Pop-Location}
}
$node=Get-Command node -ErrorAction SilentlyContinue
if($node){foreach($f in Get-ChildItem (Join-Path $root 'FE/js') -Filter '*.js' -File -Recurse){& $node.Source --check $f.FullName;if($LASTEXITCODE -ne 0){$fail+=$f.Name}}}
else{Write-Warning 'Node.js is unavailable; JS syntax check skipped.'}
if($fail.Count){$fail|ForEach-Object {Write-Host "FAILED: $_" -ForegroundColor Red};exit 1}
Write-Host 'BUILD CHECK PASSED. This is not a full end-to-end test.' -ForegroundColor Green
