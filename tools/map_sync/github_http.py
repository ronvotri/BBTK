"""GitHub HTTPS requests using the OS trust store on Windows.

Credentials pass through stdin only; never command arguments, files or logs.
TLS validation is retained (no certificate bypass).
"""
import json
import os
import shutil
import subprocess
import urllib.request

WINDOWS_REQUEST = r"""$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';
$q=[Console]::In.ReadToEnd()|ConvertFrom-Json;
try {
 $a=@{Uri=$q.url;Method=$q.method;Headers=@{Authorization=('Bearer '+$q.token);Accept='application/vnd.github+json';'User-Agent'='BBTK-Map-Studio'};TimeoutSec=30};
 if($null -ne $q.body){$a.Body=($q.body|ConvertTo-Json -Depth 100 -Compress);$a.ContentType='application/json'};
 $r=Invoke-RestMethod @a;
 if($null -eq $r){Write-Output '{}'}else{$r|ConvertTo-Json -Depth 100 -Compress};
} catch {Write-Error 'GitHub HTTPS request failed; check network, certificate trust or account permissions';exit 2}
finally {$q.token=$null}
"""


def request(url,token,body=None):
    if not url.startswith('https://api.github.com/repos/ronvotri/BBTK/'):
        raise ValueError('Unexpected GitHub API destination')
    if os.name == 'nt':
        shell=shutil.which('pwsh.exe') or shutil.which('powershell.exe')
        if not shell:raise ValueError('Windows PowerShell is required for system-trusted HTTPS')
        payload=json.dumps(dict(url=url,token=token,body=body,method='GET' if body is None else 'POST')).encode('utf8')
        result=subprocess.run([shell,'-NoLogo','-NoProfile','-NonInteractive','-Command',WINDOWS_REQUEST],
                              input=payload,capture_output=True,timeout=50)
        if result.returncode:raise ValueError('GitHub HTTPS request failed; check system certificate trust/network/account permissions')
        raw=result.stdout.decode('utf-8-sig').strip()
        return json.loads(raw) if raw else {}
    req=urllib.request.Request(url,data=None if body is None else json.dumps(body).encode(),
        headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json',
                 'Content-Type':'application/json','User-Agent':'BBTK-Map-Studio'})
    with urllib.request.urlopen(req,timeout=30) as response:
        raw=response.read()
        return json.loads(raw) if raw else {}
