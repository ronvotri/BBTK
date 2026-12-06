param([Parameter(Mandatory=$true)][string]$Request)
$ErrorActionPreference='Stop'
function Digest([string]$p){$stream=[IO.File]::OpenRead($p);$sha=[Security.Cryptography.SHA256]::Create();try{return ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose();$stream.Dispose()}}
$r=Get-Content -LiteralPath $Request -Raw -Encoding UTF8|ConvertFrom-Json
$target=[IO.Path]::GetFullPath($r.target);$candidate=[IO.Path]::GetFullPath($r.candidate)
if([IO.Path]::GetExtension($target)-ne '.exe' -or $target-eq $candidate){throw 'Invalid executable target'}
if((Digest $candidate)-ne $r.sha256){throw 'Candidate checksum changed'}
try{Wait-Process -Id ([int]$r.pid) -Timeout 60 -ErrorAction SilentlyContinue}catch{}
if(Get-Process -Id ([int]$r.pid) -ErrorAction SilentlyContinue){throw 'Game still running'}
if((Digest $target)-ne $r.previousSha256){throw 'Installed executable changed'}
$staging=$target+'.bbtk-new';$backup=$target+'.bbtk-previous';$replaced=$false
try{
 Copy-Item -LiteralPath $candidate -Destination $staging -Force
 if((Digest $staging)-ne $r.sha256){throw 'Staging checksum changed'}
 for($n=0;$n-lt 80;$n++){try{[IO.File]::Replace($staging,$target,$backup,$true);$replaced=$true;break}catch{if($n-eq 79){throw};Start-Sleep -Milliseconds 250}}
 if($r.restart-eq $true){Start-Process -FilePath $target -WorkingDirectory ([IO.Path]::GetDirectoryName($target))}
 @{success=$true;build=$r.build}|ConvertTo-Json|Set-Content -LiteralPath ($Request+'.result') -Encoding UTF8
}catch{
 if($replaced-and(Test-Path -LiteralPath $backup)){[IO.File]::Replace($backup,$target,$target+'.bbtk-failed',$true)}
 @{success=$false}|ConvertTo-Json|Set-Content -LiteralPath ($Request+'.result') -Encoding UTF8
 exit 1
}
