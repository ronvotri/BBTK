#!/usr/bin/env python3
"""Read-only literal Lua relay inventory; never infer a default engine interval."""
import hashlib, json, pathlib, re, sys
repo = pathlib.Path(__file__).resolve().parents[1]
source = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'D:/3rd bbtk lvl') / 'data'
rules, evidence = {}, []
for file in sorted((source / 'spells/scripts').rglob('*.lua')):
    raw = file.read_bytes()
    text = raw.decode('utf-8', errors='replace')
    calls = [(i, line.strip()) for i, line in enumerate(text.splitlines(), 1)
             if re.search(r'\bdoReflect(?:Target)?\(', line)]
    if not calls:
        continue
    if len(calls) != 1:
        raise ValueError(f'Ambiguous relay calls: {file}')
    line, call = calls[0]
    forms = {'doReflectTarget(cid, getCreatureTarget(cid), castspell)': 'target',
             'doReflect(cid, getThingPos(cid), castspell)': 'area'}
    if call not in forms:
        raise ValueError(f'Unreviewed relay shape: {file}:{line}')
    own_calls=[i for i,l in enumerate(text.splitlines(),1) if re.match(r'\s*castspell\(cid(?:\)|,)',l)]
    phase='beforeSelf' if own_calls and line<own_calls[-1] else 'afterSelf'
    name = re.sub('[^a-z]', '', file.stem.lower())
    if name in rules:
        raise ValueError(f'Duplicate relay name: {name}')
    rules[name] = forms[call]
    evidence.append({'name': name, 'source': file.relative_to(source).as_posix(),
                     'line': line, 'call': call, 'phase': phase, 'sha256': hashlib.sha256(raw).hexdigest()})
engine = {'name':'The Forgotten Server','version':'0.3.6','upstreamCommit':'cd2fdc0c4d6d4fd06037daedf2b284f5567d8f49','minimumTimerMs':50,'defaultSpellIntervalMs':2000,'binaryEquivalence':False}
before_self=[r['name'] for r in evidence if r['phase']=='beforeSelf']
payload = {'schema': 1, 'engineReference':engine, 'rules': rules, 'beforeSelf':before_self, 'unsupportedIndependentReplay':[]}
(repo / 'assets/source-relays.json').write_text(json.dumps(payload, separators=(',', ':')) + '\n', encoding='utf-8')
(repo / 'docs/generated/source-relays-036.json').write_text(json.dumps({'rules': evidence, 'engineReference':engine, 'localBinaryVersion':'0.3.6', 'scope':'Official historical source reference matches local PE version family, not proof of custom binary equivalence'}, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'literalRules': len(rules), 'target': list(rules.values()).count('target'), 'area': list(rules.values()).count('area')}))
