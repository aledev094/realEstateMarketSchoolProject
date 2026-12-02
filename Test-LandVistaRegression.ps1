$ErrorActionPreference = 'Stop'
$api = 'http://127.0.0.1:8080/api'
$results = New-Object 'System.Collections.Generic.List[object]'
$log = Join-Path $env:TEMP ('LandVista-QA-Retest-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.txt')
function Record([string]$status,[string]$name,[string]$detail='') {
    $detail = $detail -replace '(?i)ticket=[^\s&]+','ticket=[REDACTED]'
    $detail = $detail -replace '(?i)Bearer\s+[^\s]+','Bearer [REDACTED]'
    $row = "$status | $name | $detail"
    $color = switch ($status) { 'PASS' {'Green'} 'FAIL' {'Red'} default {'Yellow'} }
    Write-Host $row -ForegroundColor $color
    Add-Content -LiteralPath $log -Value $row -Encoding UTF8
    $results.Add([pscustomobject]@{Status=$status;Name=$name})
}
function Assert-True($condition,[string]$message) { if (-not $condition) { throw $message } }
function Check([string]$name,[scriptblock]$test) {
    try { & $test | Out-Null; Record 'PASS' $name }
    catch { Record 'FAIL' $name $_.Exception.Message }
}
function Req([string]$path,[string]$token='', [string]$method='GET',$body=$null) {
    $p=@{Uri="$api/$path";Method=$method;TimeoutSec=20;ErrorAction='Stop'}
    if($token){$p.Headers=@{Authorization="Bearer $token"}}
    if($null -ne $body){$p.ContentType='application/json';$p.Body=($body|ConvertTo-Json -Depth 8 -Compress)}
    Invoke-RestMethod @p
}
function Expect-Denied([scriptblock]$test,[int[]]$codes=@(400,401,403,404,409)) {
    try { & $test | Out-Null } catch {
        if($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -in $codes){return}
        throw
    }
    throw 'Unexpectedly allowed'
}
function Login([string]$email,[string]$password,[string]$expectedId) {
    $res=Req 'auth/login' '' 'POST' @{loginIdentifier=$email;password=$password}
    Assert-True ($res.token) 'Missing token'
    $s=Req 'auth/session' $res.token
    Assert-True ($s.id -eq $expectedId -and $s.status -eq 'ACTIVE') 'Not the expected seeded ACTIVE demo account'
    $res.token
}
function Get-Notice([string]$kind,[string]$token,[string]$id,[string]$type) {
    $res=Req "$kind`?page=0&size=100" $token
    @($res.content | Where-Object {$_.relatedId -eq $id -and $_.type -eq $type})
}
function New-BookingBody([string]$prop,[string]$sellerProfile,[int]$days) {
    @{requestId=[guid]::NewGuid().ToString();propertyId=$prop;sellerProfileId=$sellerProfile;appointmentTime=(Get-Date).AddDays($days).ToString('yyyy-MM-ddTHH:mm:ss');meetingLocation='QA DEMO';notes='LandVista automated regression test'}
}
Write-Host 'LANDVISTA LOCAL QA - demo database only' -ForegroundColor Cyan
Write-Host 'Creates two demo bookings; one is cancelled and one rejected. Existing records are not deleted.'
Write-Host 'KYC is not modified; already tested in previous run.'
$secret=Read-Host 'Enter the shared demo account password (not printed)' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    $buyer=Login 'lequanc@gmail.com' $password 'acc-buyer-01'
    $seller=Login 'minhanh.nguyen@gmail.com' $password 'acc-seller-01'
    $admin=Login 'admin@landvista.com' $password 'acc-admin-01'
    $applicant=Login 'tranthib@gmail.com' $password 'acc-seller-02'
} catch { Record 'FAIL' 'Demo login/setup' $_.Exception.Message; Write-Host "Log: $log"; exit 1 }
finally { $password=$null; [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secret.Dispose() }
Record 'PASS' 'Demo login and seeded account IDs'
Check 'Eureka: 8 applications UP' {
    $r=Invoke-RestMethod 'http://127.0.0.1:8761/eureka/apps' -Headers @{Accept='application/json'} -TimeoutSec 15
    $names=@($r.applications.application | Where-Object {@($_.instance|Where-Object {$_.status -eq 'UP'}).Count -gt 0} | ForEach-Object {$_.name})
    foreach($n in @('API-GATEWAY','IDENTITY-SERVICE','PROFILE-SERVICE','PROPERTY-SERVICE','DEMAND-SERVICE','BOOKING-SERVICE','PAYMENT-SERVICE','NOTIFICATION-SERVICE')){Assert-True ($n -in $names) "Not UP: $n"}
}
Check 'Identity: wrong password rejected' {Expect-Denied {Req 'auth/login' '' 'POST' @{loginIdentifier='lequanc@gmail.com';password=[guid]::NewGuid().ToString()}} @(400,401,403)}
Check 'Profile: own seeded profiles' {
    Assert-True ((Req 'profiles/account/acc-buyer-01' $buyer).id -eq 'prof-buyer-01') 'Buyer profile mismatch'
    Assert-True ((Req 'profiles/account/acc-seller-01' $seller).id -eq 'prof-seller-01') 'Seller profile mismatch'
}
Check 'Property: public list and detail' {
    $p=Req 'properties?page=0&size=10';Assert-True (@($p.content).Count -gt 0) 'No properties'
    Assert-True ((Req ('properties/'+$p.content[0].id)).id -eq $p.content[0].id) 'Detail mismatch'
}
Check 'Demand: public list' { $d=Req 'demands?page=0&size=10';Assert-True ($null -ne $d) 'Missing demand response' }
Check 'Payment: anonymous wallet denied' {Expect-Denied {Req 'payments/wallet'} @(400,401,403)}
Check 'Payment: invalid amounts rejected by API' {
    foreach($n in @(-100000,0,1,5000001)) {Expect-Denied {Req 'payments/topups' $buyer 'POST' @{amount=$n}} @(400,422)}
    Expect-Denied {Req 'payments/topups' $buyer 'POST' @{}} @(400,422)
}
Check 'Notification: system inbox and unread count' {
    $n=Req 'notifications?page=0&size=100' $buyer;Assert-True ($null -ne $n.content) 'Missing page content'
    $c=Req 'notifications/unread-count' $buyer;Assert-True ($null -ne $c.unreadCount) 'Missing unread count'
    if($n.totalPages -le 1){Assert-True ($c.unreadCount -eq @($n.content|Where-Object {-not $_.read}).Count) 'Unread count mismatch'}
}
Check 'Notification: payment notices exist' {
    $n=Req 'notifications?page=0&size=100' $buyer
    Assert-True (@($n.content|Where-Object {$_.type -match 'PAYMENT|VIP|TOPUP|DEPOSIT|PLAN'}).Count -gt 0) 'No matching payment notice type'
}
Check 'Notification: anonymous denied' {Expect-Denied {Req 'notifications'} @(400,401,403)}
Check 'Notification: cross-account read denied' {
    $n=Req 'notifications?page=0&size=100' $buyer
    Assert-True (@($n.content).Count -gt 0) 'Need existing buyer notification'
    $id=$n.content[0].id
    Expect-Denied {Req "notifications/$id/read" $seller 'PATCH'} @(401,403,404)
    $s=Req 'notifications?page=0&size=100' $seller
    Assert-True (@($s.content|Where-Object {$_.id -eq $id}).Count -eq 0) 'Buyer notice leaked to seller'
}
Check 'KYC: prior approval persists and applicant notified' {
    $v=Req 'verifications/verif-02' $admin
    Assert-True ($v.status -eq 'APPROVED' -and $v.profileId -eq 'prof-seller-02') 'Expected previously approved demo verification'
    Assert-True ((Req 'profiles/account/acc-seller-02' $applicant).kycStatus -eq 'VERIFIED') 'KYC not synced'
    Assert-True (@(Get-Notice 'notifications' $applicant 'verif-02' 'KYC').Count -eq 1) 'Missing or duplicate KYC notice'
}
Check 'Frontend: Live Server' {
    $r=Invoke-WebRequest 'http://127.0.0.1:5500/FE/index.html' -UseBasicParsing -TimeoutSec 15
    Assert-True ($r.StatusCode -eq 200 -and $r.Content -match 'LandVista') 'Frontend not available'
}
Check 'Payment: three plans and correct codes' {
    $rawPlans=Req 'payments/plans'
    $plans=@($rawPlans | ForEach-Object { $_ })
    $codes=@($plans | ForEach-Object { $_.code })
    Assert-True ($plans.Count -eq 3 -and 'SILVER' -in $codes -and 'GOLD' -in $codes -and 'DIAMOND' -in $codes) ('Plan count/codes: '+$plans.Count+' / '+($codes -join ','))
}
Check 'Payment: wallet and history' {
    $w=Req 'payments/wallet' $buyer
    Assert-True ($null -ne $w.balance -and [decimal]$w.balance -ge 0) 'Missing or invalid wallet balance'
    $h=Req 'payments/transactions?page=0&size=10' $buyer
    Assert-True ($null -ne $h.PSObject.Properties['content']) 'Missing transaction history'
}
# No redirects: a login page with HTTP 200 is not proof of leaked admin data.
function Probe-Http([string]$url,[string]$token) {
    $r=[System.Net.HttpWebRequest]::Create($url)
    $r.Method='GET'; $r.AllowAutoRedirect=$false; $r.Timeout=15000; $r.ReadWriteTimeout=15000; $r.Accept='application/json'; $r.Proxy=$null
    if($token){$r.Headers['Authorization']='Bearer '+$token}
    $resp=$null
    try { $resp=$r.GetResponse() }
    catch {
        $e=$_.Exception
        while($e -and -not ($e -is [System.Net.WebException])){$e=$e.InnerException}
        if($e -and $e.Response){$resp=$e.Response}else{throw}
    }
    try {
        $loc=[string]$resp.Headers['Location']
        if($loc){$loc=($loc -split '[?#]',2)[0]}
        [pscustomobject]@{Code=[int]$resp.StatusCode; ContentType=[string]$resp.ContentType; Location=$loc}
    } finally { if($resp){$resp.Close()} }
}
Check 'Admin: seeded roles' {
    Assert-True ((Req 'auth/session' $admin).role -eq 'ADMIN') 'Expected admin role'
    Assert-True ((Req 'auth/session' $buyer).role -ne 'ADMIN') 'Buyer has admin role'
}
foreach($route in @(@{Path='auth/accounts';Port=8081},@{Path='verifications';Port=8082})) {
    $path=$route.Path
    Check "Admin: $path authorized administrator" {
        $r=Probe-Http "$api/$path" $admin
        Assert-True ($r.Code -eq 200 -and $r.ContentType -match 'json') ('HTTP '+$r.Code+' '+$r.ContentType)
    }
    foreach($base in @($api,('http://127.0.0.1:'+$route.Port+'/api'))) {
        try {
            $r=Probe-Http "$base/$path" $buyer
            $detail="HTTP $($r.Code); content=$($r.ContentType); redirect=$($r.Location)"
            if($r.Code -in @(401,403)){Record 'PASS' "Admin: buyer denied $base/$path" $detail}
            else {Record 'FAIL' "Admin: buyer denied $base/$path" $detail}
        }catch{Record 'FAIL' "Admin: probe $base/$path" $_.Exception.Message}
    }
}
# Two real booking flows. Each creates a new record, preserving old demo data.
$prop=$null
try {
    $raw=Req 'properties/seller/prof-seller-01' $seller
    $items=@($raw | ForEach-Object { $_ })
    foreach($item in $items) {
        if($item.status -ne 'AVAILABLE' -or -not $item.id -or $item.profileId -ne 'prof-seller-01'){continue}
        if($item.expiresAt){
            $expiry=[datetime]::MinValue
            if($item.expiresAt -is [array]){
                $v=$item.expiresAt
                if($v.Count -lt 5){continue}
                try { $expiry=Get-Date -Year ([int]$v[0]) -Month ([int]$v[1]) -Day ([int]$v[2]) -Hour ([int]$v[3]) -Minute ([int]$v[4]) -Second 0 -Millisecond 0 } catch {continue}
            } elseif(-not [datetime]::TryParse([string]$item.expiresAt,[ref]$expiry)){continue}
            if($expiry -le (Get-Date)){continue}
        }
        $prop=$item;break
    }
    Assert-True ($prop.id) ('No available unexpired listing; returned '+$items.Count+' items')
    Record 'PASS' 'Booking setup' ([string]$prop.id)
} catch { Record 'FAIL' 'Booking setup' $_.Exception.Message }
if($prop){
    $created=$null;$body=New-BookingBody $prop.id 'prof-seller-01' 5
    try {
        $created=Req 'bookings' $buyer 'POST' $body
        Assert-True ($created.id -and $created.status -eq 'PENDING') 'Booking not PENDING'
        Record 'PASS' 'Booking: create request' $created.id
    } catch { Record 'FAIL' 'Booking: create request' $_.Exception.Message }
    if($created.id){
        $id=$created.id
        Check 'Booking notification: seller receives exactly one request' {
            $n=@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_REQUEST');Assert-True ($n.Count -eq 1 -and -not $n[0].read) 'Missing, duplicated or already-read request notice'
            $u=Req 'booking-notifications/unread-count' $seller; Assert-True ($null -ne $u.count -and $u.count -ge 1) 'Missing unread count'
        }
        Check 'Booking: same request ID does not duplicate' {
            Assert-True ((Req 'bookings' $buyer 'POST' $body).id -eq $id) 'Different booking ID on replay'
            Assert-True (@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_REQUEST').Count -eq 1) 'Duplicate request notice'
        }
        Check 'Booking: buyer cannot approve own request' { Expect-Denied {Req "bookings/$id/status" $buyer 'PATCH' @{status='CONFIRMED'}} @(401,403) }
        Check 'Booking notification: other account cannot read seller notice' {
            $n=@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_REQUEST');Assert-True ($n.Count -eq 1) 'Missing seller notice'
            Expect-Denied {Req "booking-notifications/$($n[0].id)/read" $buyer 'PATCH'} @(401,403,404)
            Assert-True (@(Get-Notice 'booking-notifications' $buyer $id 'APPOINTMENT_REQUEST').Count -eq 0) 'Seller request leaked to buyer'
        }
        Check 'Booking notification: read persists' {
            $n=@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_REQUEST');Assert-True ($n.Count -eq 1) 'Missing seller notice'
            $null=Req "booking-notifications/$($n[0].id)/read" $seller 'PATCH'
            $n2=@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_REQUEST');Assert-True ($n2.Count -eq 1 -and $n2[0].read) 'Read not persisted'
        }
        Check 'Booking: seller confirms and buyer receives notice' {
            $r=Req "bookings/$id/status" $seller 'PATCH' @{status='CONFIRMED'};Assert-True ($r.status -eq 'CONFIRMED') 'Not confirmed'
            Assert-True (@(Get-Notice 'booking-notifications' $buyer $id 'APPOINTMENT_CONFIRMED').Count -eq 1) 'Missing confirmation notice'
        }
        Check 'Booking: cleanup by cancellation and seller notice' {
            $r=Req "bookings/$id/status" $buyer 'PATCH' @{status='CANCELLED'};Assert-True ($r.status -eq 'CANCELLED') 'Not cancelled'
            Assert-True (@(Get-Notice 'booking-notifications' $seller $id 'APPOINTMENT_CANCELLED').Count -eq 1) 'Missing cancellation notice'
        }
    }
    $id2=$null
    Check 'Booking: seller rejects second request and buyer receives notice' {
        $r=Req 'bookings' $buyer 'POST' (New-BookingBody $prop.id 'prof-seller-01' 6)
        $script:id2=$r.id;Assert-True ($r.id -and $r.status -eq 'PENDING') 'Second booking not pending'
        $r=Req "bookings/$id2/status" $seller 'PATCH' @{status='REJECTED';resultFeedback='QA DEMO'};Assert-True ($r.status -eq 'REJECTED') 'Not rejected'
        Assert-True (@(Get-Notice 'booking-notifications' $buyer $id2 'APPOINTMENT_REJECTED').Count -eq 1) 'Missing rejection notice'
    }
    # Cancel only a test booking if an earlier request left it pending or confirmed.
    foreach($testId in @($created.id,$id2)) {if($testId){try{$state=(Req "bookings/$testId" $buyer).status;if($state -in @('PENDING','CONFIRMED')){$null=Req "bookings/$testId/status" $buyer 'PATCH' @{status='CANCELLED'}}}catch{Record 'FAIL' 'Cleanup test booking' $_.Exception.Message}}}
    Check 'Booking: seller cannot book own listing' {
        $selfBooking=$null
        Expect-Denied {
            $selfBooking=Req 'bookings' $seller 'POST' (New-BookingBody $prop.id 'prof-seller-01' 7)
            if($selfBooking.id){
                try { $null=Req "bookings/$($selfBooking.id)/status" $seller 'PATCH' @{status='CANCELLED'} } catch { Write-Host 'Unexpected self-booking cleanup failed' -ForegroundColor Yellow }
            }
        } @(400,403,409)
    }
} else { Record 'SKIP' 'Booking and booking-notification flows' 'No usable seller listing' }
$p=@($results|Where-Object Status -eq 'PASS').Count
$f=@($results|Where-Object Status -eq 'FAIL').Count
$s=@($results|Where-Object Status -eq 'SKIP').Count
$summary="RESULT: $p PASS, $f FAIL, $s SKIP"
Write-Host $summary -ForegroundColor Cyan;Add-Content -LiteralPath $log -Value $summary -Encoding UTF8
Write-Host "Log: $log"
if($f -gt 0 -or $s -gt 0){exit 1}
exit 0
