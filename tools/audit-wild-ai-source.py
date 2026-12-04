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
summary = {'packed_sha256': hashlib.sha256(packed.read_bytes()).hexdigest(), 'archive_xml': len(archive),
           'registered': len(definitions), 'matched': len(records), 'missing': missing,
           'invalid': invalid, 'exported_flag_drift': flag_drift,
           'attack_names': dict(attack_names), 'attack_attributes': dict(attack_attributes),
           'defense_names': dict(defense_names), 'flag_names': dict(flag_names),
           'registered_with_attacks': sum(bool(x['attacks']) for x in records.values()),
           'registered_with_target_rules': sum(bool(x['target_rules']) for x in records.values()),
           'spawn_lua_sha256_utf8': hashlib.sha256(spawn.encode()).hexdigest(),
           'peace_count': len(content['peace']),
           'scope': 'Original XML and Lua data only. Native server scheduler implementation is not inferred.'}
out = root / 'test-results'
out.mkdir(exist_ok=True)
(out / 'wild-ai-source-inventory.json').write_text(json.dumps({'summary': summary, 'definitions': records, 'mspawn_lua': spawn}, ensure_ascii=False, indent=2), encoding='utf-8')
print('WILD_AI_SOURCE_SUMMARY', json.dumps(summary, ensure_ascii=False))
for species in ('rattata', 'pidgey', 'gastly', 'abra', 'onix', 'charizard', 'snorlax', 'mewtwo'):
    names = [n for n in records if n == species or n.startswith(species + ' ')]
    if names:
        name = names[0]
        print('WILD_AI_SOURCE_EXAMPLE', name, json.dumps(records[name], ensure_ascii=False)[:2400])
for i, line in enumerate(spawn.splitlines(), 1):
    if re.search(r'peace|setMonster|setCreature|attack|target|addEvent|registerCreature|doAddWild', line, re.I):
        print('MSPAWN', i, line[:300])
