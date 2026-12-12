#!/usr/bin/env python3
"""Inventory original archived monster XML and spawn Lua. Never execute Lua."""
import base64, collections, gzip, hashlib, json, pathlib, re, xml.etree.ElementTree as ET
root = pathlib.Path(__file__).resolve().parents[1]
packed = root / 'assets/content.json.gz.b64'
content = json.loads(gzip.decompress(base64.b64decode(packed.read_bytes())))
archive = {p.lower().replace('\\', '/'): (p, raw) for p, raw in content['monsterArchive'].items()}
definitions = content['monsterDefinitions']
records, missing, invalid, flag_drift = {}, [], [], []
attack_names, attack_attributes, defense_names, flag_names = (collections.Counter() for _ in range(4))
for name, meta in sorted(definitions.items()):
    path = 'monster/' + meta['source'].lower().replace('\\', '/').removeprefix('monster/')
    row = archive.get(path)
    if row is None:
        missing.append(name)
        continue
    original_path, raw = row
    try:
        monster = ET.fromstring(raw)
    except ET.ParseError as exc:
        invalid.append({'name': name, 'error': str(exc)})
        continue
    flags = {}
    for node in monster.findall('flags/flag'):
        flags.update(node.attrib)
    if flags != meta.get('flags', {}):
        flag_drift.append(name)
    attacks = [{'attributes': dict(n.attrib), 'children': [dict(c.attrib) for c in n]} for n in monster.findall('attacks/attack')]
    defenses = [{'attributes': dict(n.attrib), 'children': [dict(c.attrib) for c in n]} for n in monster.findall('defenses/defense')]
    changes = [dict(n.attrib) for n in list(monster) if n.tag.lower() in ('targetchange', 'changetarget', 'strategy')]
    attack_names.update(str(a['attributes'].get('name', '(unnamed)')) for a in attacks)
    attack_attributes.update(k for a in attacks for k in a['attributes'])
    defense_names.update(str(a['attributes'].get('name', '(unnamed)')) for a in defenses)
    flag_names.update(flags.keys())
    records[name] = {'path': original_path, 'sha256_utf8': hashlib.sha256(raw.encode()).hexdigest(),
                     'root': dict(monster.attrib), 'flags': flags, 'target_rules': changes,
                     'attacks': attacks, 'defenses': defenses}
spawn = content['scripts'].get('creaturescripts/scripts/mspawn.lua')
if not spawn or not records:
    raise SystemExit('Missing original source archive')
peace_body = re.search(r'local\s+peace\s*=\s*\{([^}]+)\}', spawn).group(1)
peace_names = []
for token in peace_body.split(','):
    token = token.strip()
    if len(token) >= 2 and token[0] in ("'", '"') and token[-1] == token[0]:
        name = token[1:-1].strip().lower().replace("\\'", "'").replace('\\"','"')
        if re.fullmatch(r"[a-z0-9][a-z0-9 .'\-]*", name) and name not in peace_names:
            peace_names.append(name)
if not peace_names or "farfetch'd" not in peace_names or 'doduo' not in peace_names:
    raise SystemExit('Original peace table did not preserve Farfetch\'d and Doduo')
summary = {'packed_sha256': hashlib.sha256(packed.read_bytes()).hexdigest(), 'archive_xml': len(archive),
           'registered': len(definitions), 'matched': len(records), 'missing': missing,
           'invalid': invalid, 'exported_flag_drift': flag_drift,
           'attack_names': dict(attack_names), 'attack_attributes': dict(attack_attributes),
           'defense_names': dict(defense_names), 'flag_names': dict(flag_names),
           'registered_with_attacks': sum(bool(x['attacks']) for x in records.values()),
           'registered_with_target_rules': sum(bool(x['target_rules']) for x in records.values()),
           'spawn_lua_sha256_utf8': hashlib.sha256(spawn.encode()).hexdigest(),
           'peace_count': len(peace_names), 'legacy_packed_peace_count': len(content['peace']),
           'scope': 'Original XML and Lua data only. Native server scheduler implementation is not inferred.'}
out = root / 'test-results'
out.mkdir(exist_ok=True)
(out / 'wild-ai-source-inventory.json').write_text(json.dumps({'summary': summary, 'definitions': records, 'mspawn_lua': spawn, 'peace_names': peace_names}, ensure_ascii=False, indent=2), encoding='utf-8')
print('WILD_AI_SOURCE_SUMMARY', json.dumps(summary, ensure_ascii=False))
print('BUILD29_ORIGINAL_PEACE', json.dumps(peace_names, ensure_ascii=False))
print('BUILD29_EXPLICIT_BASIC_RANGES', json.dumps({name: [a['attributes'] for a in row['attacks'] if a['attributes'].get('name','').lower() in ('atk','range') and 'range' in a['attributes']] for name,row in records.items() if any(a['attributes'].get('name','').lower() in ('atk','range') and 'range' in a['attributes'] for a in row['attacks'])}, ensure_ascii=False))
for rel in ['creaturescripts/scripts/wild rechange.lua','spells/scripts/passive/range.lua','spells/scripts/passive/atk.lua']:
    source=content['scripts'].get(rel,'')
    print('BUILD29_SOURCE_DISTANCE_LINES', rel, json.dumps([(i,line.strip()) for i,line in enumerate(source.splitlines(),1) if re.search(r'distance|range|follow|target|chase|spectat|attack|passive',line,re.I)], ensure_ascii=False)[:6000])
for species in ('rattata', 'pidgey', 'gastly', 'abra', 'onix', 'charizard', 'snorlax', 'mewtwo'):
    names = [n for n in records if n == species or n.startswith(species + ' ')]
    if names:
        name = names[0]
        print('WILD_AI_SOURCE_EXAMPLE', name, json.dumps(records[name], ensure_ascii=False)[:2400])
for i, line in enumerate(spawn.splitlines(), 1):
    if re.search(r'peace|setMonster|setCreature|attack|target|addEvent|registerCreature|doAddWild', line, re.I):
        print('MSPAWN', i, line[:300])

# Optional local evidence. Explicit gameplay-only whitelist; never inspect DB,
# accounts, configuration, saves or executable files.
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--local-source',type=pathlib.Path);args=parser.parse_args()
if args.local_source:
    game=args.local_source.resolve()
    source_files=['data/creaturescripts/creaturescripts.xml','data/creaturescripts/scripts/mspawn.lua','data/creaturescripts/scripts/wild rechange.lua','data/spells/spells.xml','data/spells/scripts/passive/atk.lua','data/spells/scripts/passive/range.lua','data/spells/scripts/passive/hp.lua','data/spells/scripts/passive/snore.lua','data/lib/bbtk function.lua','data/lib/poke name.lua','data/lib/vocation.lua']
    evidence={}
    for rel in source_files:
        file=game/rel
        if not file.is_file():evidence[rel]={'missing':True};continue
        raw=file.read_bytes();text=raw.decode('utf-8-sig',errors='replace')
        evidence[rel]={'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'lines':len(text.splitlines()),'calls':[{'line':i,'text':line.strip()} for i,line in enumerate(text.splitlines(),1) if re.search(r'Wild(Dir|Cast|Attack|Target)|CONDITION_INFIGHT|onAttack|onCast|onDirection|onTarget|doDamageElement|doSendDistanceShoot|local life',line)]}
    local_missing=[];local_drift=[]
    for name,row in records.items():
        file=game/'data'/row['path']
        if not file.is_file():local_missing.append(name);continue
        blob=file.read_bytes()
        try:text=blob.decode('utf-8')
        except UnicodeDecodeError:
            legacy=json.loads((root/'assets/legacy-font-map.json').read_text(encoding='utf-8'));text=''.join(legacy.get(str(c),chr(c)) for c in blob)
        if hashlib.sha256(text.encode()).hexdigest()!=row['sha256_utf8']:local_drift.append(name)
    local={'registeredChecked':len(records),'missing':local_missing,'utf8TextDrift':local_drift,'handlers':evidence,'scope':'Read-only allowlisted source files; native scheduler absent, no external engine defaults inferred.'}
    (out/'wild-ai-local-evidence.json').write_text(json.dumps(local,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('WILD_AI_LOCAL',json.dumps({'registeredChecked':len(records),'missing':len(local_missing),'textDrift':len(local_drift),'handlerFiles':len(evidence)}))
