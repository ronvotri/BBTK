"""Read-only Lua/XML inventory; lexical findings are not engine parity proof."""
from pathlib import Path
import hashlib
import json
import re
import sys

source = Path(sys.argv[1]).resolve()
repo = Path(__file__).resolve().parents[1]
files = sorted(p for folder in (source / 'data', source / 'mods')
               for p in folder.rglob('*') if p.suffix.lower() in ('.lua', '.xml'))
names = ('Seavell', 'Naturia', 'Orebound', 'Raibolt', 'Psycraft', 'Wingeon',
         'Malefic', 'Gardestrike', 'Volcanic')
clan_mentions = []
outfit_writers = []
vocation_writers = []
hashes = {}
for file in files:
    raw = file.read_bytes()
    name = file.relative_to(source).as_posix()
    hashes[name] = hashlib.sha256(raw).hexdigest()
    # Only record paths/line numbers, never publish unrelated raw source/config.
    for line, text in enumerate(raw.decode('utf-8', errors='replace').splitlines(), 1):
        found = [n for n in names if n.lower() in text.lower()]
        if found:
            clan_mentions.append({'file': name, 'line': line, 'clans': found})
        if re.search(r'(?:setPlayerStorageValue|doPlayerSetStorageValue)\([^\n]*,\s*(11[1-9]|12[0-8])\s*,', text):
            outfit_writers.append({'file': name, 'line': line})
        if re.search(r'\bdoPlayerSetVocation\s*\(', text):
            vocation_writers.append({'file': name, 'line': line})

gym = (source / 'data/lib/gym lib.lua').read_text(encoding='utf-8', errors='replace').split('local msgdefeated')[0]
leaders = re.findall(r'\["([^"]+)"\]\s*=', gym)
vocations = (source / 'data/XML/vocations.xml').read_bytes()
vocation_ids = [int(n) for n in re.findall(rb'<vocation\s+id="(\d+)"', vocations)]
report = {
    'schema': 1, 'sourceReadOnly': True, 'scope': 'data/ and mods/ Lua/XML only; no accounts, database, client execution or private saves',
    'fileCount': len(files), 'fileSha256': hashes,
    'clanNameMentions': clan_mentions, 'literalClanOutfitStorageWriters': outfit_writers,
    'vocationWriters': vocation_writers, 'vocationIds': vocation_ids, 'nativeGymTeams': leaders,
    'limits': ['Lexical search cannot exclude dynamically computed keys, binaries or an absent server revision.',
               'XML outfit names alone do not establish mission prerequisites or rewards.',
               'Internet PokeXGames references are not evidence of BBTK-native quest writers.'],
    'externalReferences': [
        {'url': 'https://wiki.pokexgames.com/index.php/Cl%C3%A3s', 'kind': 'official/current', 'finding': 'Clan rank progression and exclusive outfits; not BBTK-specific data.'},
        {'url': 'https://wiki.pokexgames.com/index.php/Naturia_Tasks', 'kind': 'official/current', 'finding': 'Modern tasks include non-Kanto Pokemon and Danger Rooms.'},
        {'url': 'https://wiki.pokexgames.com/index.php/Pok%C3%A9mon_League', 'kind': 'official/current', 'finding': 'Modern teams and eighth leader differ; cannot label as original BBTK.'},
        {'url': 'https://pokexgames.wikidot.com/tasks', 'kind': 'historical/community', 'finding': 'Kanto-era rank task reference; item IDs/conditions not verified against BBTK.'}
    ]
}
out = repo / 'docs/generated/feature-source-recheck-036.json'
out.write_bytes((json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode())
print(json.dumps({k: report[k] for k in ('fileCount', 'nativeGymTeams', 'vocationIds', 'vocationWriters', 'literalClanOutfitStorageWriters')}, ensure_ascii=False))
