#!/usr/bin/env python3
"""Read-only, allowlisted local Lua evidence. No database or client execution."""
import hashlib
import json
import pathlib
import re
import sys

repo = pathlib.Path(__file__).resolve().parents[1]
source = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'D:/3rd bbtk lvl') / 'data'
names = {
    'rage', 'agility', 'strafe', 'harden', 'calm mind', 'defense curl', 'focus',
    'war dog', 'protect', 'reflect', 'magic coat', 'iron defenses', 'furious legs',
    'ultimate champion', 'fighter spirit', 'invisible', 'miracle eye', 'dark accurate',
    'protection', 'emergency call', 'charm', 'acid armor', 'recover', 'rest', 'roost',
    'softboiled', 'healarea', 'sleep talk', 'hp', 'snore', 'splash', 'follow me',
}
files = sorted(p for p in (source / 'spells/scripts').rglob('*.lua') if p.stem.lower() in names)
files += [source / p for p in ['lib/vocation.lua', 'lib/move effect.lua',
                              'lib/area function.lua', 'lib/bbtk function.lua', 'lib/poke info.lua',
                              'spells/spells.xml', 'creaturescripts/scripts/wild rechange.lua',
                              'monster/pokemon/normal/snorlax.xml', 'monster/pokemon/water/magikarp.xml']]
evidence = []
for file in files:
    blob = file.read_bytes()
    text = blob.decode('utf-8', errors='replace')
    evidence.append({'path': file.relative_to(source).as_posix(), 'bytes': len(blob),
                     'sha256': hashlib.sha256(blob).hexdigest(),
                     'calls': [{'line': i, 'text': line.strip()} for i, line in enumerate(text.splitlines(), 1)
                               if re.search(r'getChanceCast|math.random|doCreatureAddHealth|doDamageElement|doIncreases|doProtect|doRemoveEffect|doFollowMe|doReflect|isSleep|isFreeze|isSilence|maxhealth|<defense|<health|name="hide"', line)]})
out = repo / 'docs/generated/wild-helper-local-evidence-036.json'
out.write_text(json.dumps({'scope': 'Allowlisted original files read only; no engine scheduler defaults inferred.',
                           'files': evidence}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'PASS {len(files)} allowlisted source helper/defense files; evidence: {out.relative_to(repo)}')
