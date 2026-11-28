param([ValidateSet('identity_service','profile_service','property_service','booking_service','demand_service','payment_service')][string]$Service)
$ErrorActionPreference='Stop'
$taskRoot=$PSScriptRoot
$taskJava='C:/Program Files/JetBrains/IntelliJ IDEA 2026.2.2/jbr'
if(Test-Path "$taskJava/bin/java.exe"){$env:JAVA_HOME=$taskJava}
$taskMaven=Get-ChildItem "$env:USERPROFILE/.m2/wrapper/dists/apache-maven-3.9.16" -Recurse -Filter mvn.cmd | Select-Object -First 1 -ExpandProperty FullName
Set-Location -LiteralPath (Join-Path $taskRoot "BE/$Service")
& $taskMaven "-Dmaven.repo.local=$env:USERPROFILE/.m2/repository" spring-boot:run '-Dspring-boot.run.profiles=local'
exit $LASTEXITCODE
