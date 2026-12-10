param([string]$Action='menu')
$ErrorActionPreference='Stop'
try {
  $studio=Split-Path -Parent $PSScriptRoot
  $cfg=Get-Content -LiteralPath (Join-Path $studio 'studio-config.json') -Raw | ConvertFrom-Json
  $repo=if([IO.Path]::IsPathRooted($cfg.repository)){$cfg.repository}else{Join-Path $studio $cfg.repository}
  $script=Join-Path $repo 'tools\map-studio.py'
  if(-not(Test-Path -LiteralPath $script)){throw "Khong tim thay cong cu: $script"}
  New-Item -ItemType Directory -Force (Join-Path $studio 'Logs') | Out-Null
  $log=Join-Path $studio ('Logs\studio-'+(Get-Date -Format yyyyMMdd-HHmmss-fff)+'.log')
  $env:PYTHONUTF8='1'
  Write-Host "BBTK MAP STUDIO: $studio"
  Write-Host "LOG: $log"
  if(Get-Command py.exe -ErrorAction SilentlyContinue){ & py.exe -3 -u $script --studio $studio $Action 2>&1 | Tee-Object -FilePath $log }
  elseif(Get-Command python.exe -ErrorAction SilentlyContinue){ & python.exe -u $script --studio $studio $Action 2>&1 | Tee-Object -FilePath $log }
  else{throw 'Thieu Python 3.12+; cai Python roi mo lai. Node 20+ va Git cung can cho Build Test.'}
  $code=$LASTEXITCODE
  if($code -eq 0){Write-Host '[PASS] Hoan tat thao tac.' -ForegroundColor Green}
  else{Write-Host "[FAIL] Xem loi cu the ben tren va log: $log" -ForegroundColor Red}
  exit $code
} catch {Write-Host ('[FAIL] '+$_.Exception.Message) -ForegroundColor Red;exit 2}
