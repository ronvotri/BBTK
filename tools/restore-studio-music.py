"""Restore exact owner-approved Build28 music, never re-encode or change gain."""
import argparse
import hashlib
import json
from pathlib import Path

MUSIC_SHA='69347b6e10a39ce1e5071c6218c3d61515945279c2bac7f8a2e86410d0c68e27'
AUDIT_SHA='1d9c2bcf46940d125e409702518961fab57a3e894cdb1e51f4b916f1f21d005c'


def restore(web,qa,repository):
    files=list(Path(web).rglob('native-music.*.js'));assert len(files)==1,'One exact music pack required'
    audits=list(Path(qa).rglob('environment-music-audit.json'));assert len(audits)==1
    raw,audit=files[0].read_bytes(),audits[0].read_bytes()
    assert hashlib.sha256(raw).hexdigest()==MUSIC_SHA,'Approved music bytes changed'
    assert hashlib.sha256(audit).hexdigest()==AUDIT_SHA,'Approved music QA proof changed'
    prefix=b'const NATIVE_MUSIC_PACK=';assert raw.startswith(prefix)
    runtime=json.loads(raw[len(prefix):].rstrip(b';\n'))
    selection=json.loads((Path(repository)/'docs/environment-music-selection.json').read_text(encoding='utf8'))
    records=json.loads(audit)['tracks'];assert len(records)==17
    output=Path(repository)/'assets/music-runtime';output.mkdir(parents=True,exist_ok=True)
    (output/'source-proof.json').write_bytes(audit)
    (output/'pack.json').write_text(json.dumps(dict(schema=1,source=selection['source'],records=records,assets=runtime['assets']),sort_keys=True,separators=(',',':')),encoding='utf8',newline='\n')
    print('PASS restored exact verified Build28 music:17 tracks, unchanged PCM/gain')


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--web',required=True,type=Path);p.add_argument('--qa',required=True,type=Path);a=p.parse_args()
    restore(a.web,a.qa,Path(__file__).resolve().parents[1])
