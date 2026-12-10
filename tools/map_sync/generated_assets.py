"""Checked, public generated dependencies for the current approved gameplay.

Only exact whitelisted assets are copied. No recursive private-source copying.
"""
import json
import os
from pathlib import Path
import subprocess


def generated_environment(repository, environment=None):
    env = dict(os.environ if environment is None else environment)
    if (Path(repository) / 'tools/pack-shiny-pmd.cjs').is_file():
        env.update(BBTK_REQUIRE_AUDIO_PILOT='1', BBTK_REQUIRE_MUSIC='1', BBTK_REQUIRE_MUSIC_SOURCE_PIN='1',
                   BBTK_MUSIC_SOURCE_AUDIT=str(Path(repository).resolve()/'assets/music-runtime/source-proof.json'))
    return env


def validated_generated(repository):
    root = Path(repository).resolve()
    if (root / 'tools/pack-shiny-pmd.cjs').is_file():
        code = """const fs=require('fs'),z=require('zlib'),c=require('crypto');
const m=JSON.parse(fs.readFileSync('assets/data-parts.json'));
const raw=z.gunzipSync(Buffer.from(m.parts.map(n=>fs.readFileSync('assets/data-parts/'+n,'utf8')).join(''),'base64'));
if(c.createHash('sha256').update(raw).digest('hex')!==m.sha256)throw Error('Normal source hash');
const d=JSON.parse(raw.toString('utf8').trim().replace(/^const GAME_DATA=/,'').replace(/;$/,''));
require('./tools/pack-shiny-pmd.cjs').load(process.cwd(),d,m.sha256);
require('./tools/pack-environment-music.cjs').load({required:true});"""
        names = ['assets/shiny-pmd/'+n for n in ('manifest.json','report.json','credits.json','runtime.json.gz.b64')]
        names += ['assets/music-runtime/pack.json','assets/music-runtime/source-proof.json']
    elif (root / 'tools/pack-shiny-fallback.cjs').is_file():
        code="const p=require('./docs/shiny-candidate-plan-20261207.json');require('./tools/pack-shiny-fallback.cjs').load(process.cwd(),p)"
        folder=root/'assets/shiny-fallback'
        manifest=json.loads((folder/'manifest.json').read_text(encoding='utf8'))
        names=['assets/shiny-fallback/'+n for n in ['manifest.json',manifest['payload']['file']]+['credits/'+n for n in manifest['credits']]]
    else:
        return []
    check=subprocess.run(['node','-e',code],cwd=root,capture_output=True,env=generated_environment(root))
    if check.returncode:
        raise ValueError('Verified generated gameplay assets unavailable/invalid: '+check.stderr.decode('utf8',errors='replace')[-900:])
    for name in names:
        path=(root/name).resolve()
        if not path.is_relative_to(root/'assets') or not path.is_file():
            raise ValueError('Unsafe/missing generated asset: '+name)
    return names
