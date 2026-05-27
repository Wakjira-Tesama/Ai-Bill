$base = "http://localhost:4000/api/v1"
$passed = 0
$failed = 0

function Test-Endpoint {
  param([string]$Name, [scriptblock]$Action)
  try {
    & $Action
    Write-Host "[PASS] $Name" -ForegroundColor Green
    $script:passed++
  } catch {
    Write-Host "[FAIL] $Name - $($_.Exception.Message)" -ForegroundColor Red
    $script:failed++
  }
}

Test-Endpoint -Name "Login (demo user)" -Action {
  $script:login = Invoke-RestMethod -Uri "$base/auth/login" -Method POST `
    -ContentType "application/json" `
    -Body '{"email":"demo@telebirr-bills.et","password":"User123!"}'
  if (-not $script:login.accessToken) { throw "No access token" }
}

$headers = @{ Authorization = "Bearer $($script:login.accessToken)" }

Test-Endpoint -Name "Dashboard stats" -Action {
  Invoke-RestMethod -Uri "$base/bills/dashboard-stats" -Headers $headers | Out-Null
}

Test-Endpoint -Name "List bills" -Action {
  $b = Invoke-RestMethod -Uri "$base/bills" -Headers $headers
  if ($b.Count -lt 1) { throw "Expected seeded bill" }
  $script:billId = $b[0].id
}

Test-Endpoint -Name "Wallet balance" -Action {
  $w = Invoke-RestMethod -Uri "$base/wallet/balance" -Headers $headers
  if ($w.balance -le 0) { throw "Invalid balance" }
}

Test-Endpoint -Name "User profile" -Action {
  Invoke-RestMethod -Uri "$base/users/me" -Headers $headers | Out-Null
}

Test-Endpoint -Name "Monthly reports" -Action {
  Invoke-RestMethod -Uri "$base/reports/monthly" -Headers $headers | Out-Null
}

Test-Endpoint -Name "Notifications" -Action {
  Invoke-RestMethod -Uri "$base/notifications" -Headers $headers | Out-Null
}

Test-Endpoint -Name "Payment history" -Action {
  Invoke-RestMethod -Uri "$base/payments/history" -Headers $headers | Out-Null
}

Test-Endpoint -Name "Manual payment" -Action {
  Invoke-RestMethod -Uri "$base/payments/pay" -Method POST -Headers $headers `
    -ContentType "application/json" `
    -Body (@{ billId = $script:billId } | ConvertTo-Json) | Out-Null
  Start-Sleep -Seconds 3
}

Test-Endpoint -Name "Receipts after payment" -Action {
  $r = Invoke-RestMethod -Uri "$base/receipts" -Headers $headers
  if ($r.items.Count -lt 1) { throw "No receipt generated" }
}

Test-Endpoint -Name "Admin login" -Action {
  $admin = Invoke-RestMethod -Uri "$base/auth/login" -Method POST `
    -ContentType "application/json" `
    -Body '{"email":"admin@telebirr-bills.et","password":"Admin123!"}'
  $ah = @{ Authorization = "Bearer $($admin.accessToken)" }
  Invoke-RestMethod -Uri "$base/admin/analytics" -Headers $ah | Out-Null
}

Test-Endpoint -Name "Swagger docs" -Action {
  $s = Invoke-WebRequest -Uri "http://localhost:4000/api/docs" -UseBasicParsing
  if ($s.StatusCode -ne 200) { throw "Swagger not reachable" }
}

Test-Endpoint -Name "Frontend home" -Action {
  $f = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing
  if ($f.StatusCode -ne 200) { throw "Frontend not reachable" }
}

Write-Host ""
Write-Host "--- Results: $passed passed, $failed failed ---"
if ($failed -gt 0) { exit 1 }
