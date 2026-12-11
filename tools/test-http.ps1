# HTTP test for A2 and A3 (mock data only). Holds no secret: it reads it from the clipboard.
$ErrorActionPreference = 'Stop'
Read-Host 'Copy the PASSWORD from the password manager, then press Enter here' | Out-Null
$secret = "$(Get-Clipboard)".Trim()

if ($secret.Length -ne 44) {
    Write-Host "Clipboard holds $($secret.Length) characters, expected 44. Copy the password again and rerun." -ForegroundColor Yellow
    return
}

$headers = @{ 'X-Corella-Secret' = $secret }
$base = 'https://YOUR-INSTANCE.app.n8n.cloud/webhook/corella'
$callId = "HTTP-$(Get-Date -Format HHmmss)"

try {
    $lookupBody = @{ call_id = $callId; account_number = '12345678'; verify = @{ postcode = '2000'; date_of_birth = '1980-04-12' } } | ConvertTo-Json
    $lookup = Invoke-RestMethod -Method Post "$base/customer-lookup" -Headers $headers -ContentType 'application/json' -Body $lookupBody
    Write-Host "A2 ok=$($lookup.ok) code=$($lookup.code) name=$($lookup.customer.first_name)"

    $caseBody = @{ call_id = $callId; case_type = 'billing_query'; verification_token = $lookup.verification_token; details = @{ note = 'http test' } } | ConvertTo-Json
    $case = Invoke-RestMethod -Method Post "$base/create-case" -Headers $headers -ContentType 'application/json' -Body $caseBody
    Write-Host "A3 ok=$($case.ok) code=$($case.code) reference=$($case.reference)"
}
catch {
    Write-Host "Request failed: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host '403 means the Value or Name in the n8n credential does not match.' -ForegroundColor Red
}
