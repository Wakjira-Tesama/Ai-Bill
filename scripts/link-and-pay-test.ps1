# Links Telebirr 0987269592 and runs a mock payment test
$base = "http://localhost:4000/api/v1"
$phone = "0987269592"

Write-Host "=== Telebirr link & payment test ===" -ForegroundColor Cyan

$login = Invoke-RestMethod -Uri "$base/auth/login" -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"demo@telebirr-bills.et","password":"User123!"}'
$h = @{ Authorization = "Bearer $($login.accessToken)" }

$status = Invoke-RestMethod -Uri "$base/telebirr/status"
Write-Host "Integration: $($status.message)"

$linked = Invoke-RestMethod -Uri "$base/telebirr/link-account" -Method PUT `
  -Headers $h -ContentType "application/json" `
  -Body (@{ phone = $phone } | ConvertTo-Json)
Write-Host "Linked: $($linked.telebirrPhone)" -ForegroundColor Green

$profile = Invoke-RestMethod -Uri "$base/users/me" -Headers $h
Write-Host "Profile telebirr: $($profile.telebirrPhone)"

$bills = Invoke-RestMethod -Uri "$base/bills" -Headers $h
$billId = $bills[0].id
Write-Host "Paying bill: $($bills[0].name) ($($bills[0].amount) ETB)"

Invoke-RestMethod -Uri "$base/payments/pay" -Method POST -Headers $h `
  -ContentType "application/json" `
  -Body (@{ billId = $billId } | ConvertTo-Json) | Out-Null
Start-Sleep -Seconds 2

$history = Invoke-RestMethod -Uri "$base/payments/history" -Headers $h
$last = $history.items[0]
Write-Host "Last txn: $($last.status) | Telebirr ID: $($last.telebirrTxnId)" -ForegroundColor Green

$receipts = Invoke-RestMethod -Uri "$base/receipts" -Headers $h
if ($receipts.items.Count -gt 0) {
  Write-Host "Receipt OK: $($receipts.items[0].reference)" -ForegroundColor Green
} else {
  Write-Host "No receipt yet" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Note: TELEBIRR_MOCK=true - no real money moved from $phone" -ForegroundColor Yellow
Write-Host "For REAL pay: add Fabric keys in .env, TELEBIRR_MOCK=false, POST payments/checkout"
