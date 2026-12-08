"""Import the custom corpse-loot table (this game does not use monster XML loot)."""
from pathlib import Path
import argparse,re,json,hashlib
parser=argparse.ArgumentParser();parser.add_argument('game',type=Path);args=parser.parse_args()
root=Path(__file__).resolve().parents[1];source=args.game/'data/creaturescripts/scripts/addoption.lua';raw=source.read_bytes();text=raw.decode('latin1');loot={}
for name,body in re.findall(r"\['([^']+)'\]\s*=\s*\{(.*?)\n\},",text,re.S):
    drops=[]
    for fields in re.findall(r'\{([^{}]*itemid[^{}]*)\}',body):
        values={k:int(v) for k,v in re.findall(r'(\w+)\s*=\s*(\d+)',fields)}
        assert 'itemid' in values and 'chance' in values
        drops.append(dict(id=values['itemid'],chance=values['chance'],**({'countmax':values['max']} if 'max' in values else {})))
    loot[name]=drops
assert len(loot)>100 and any(d['id']==8866 for d in loot['charizard'])
# BBTK offline balance: fossil loot belongs to its own evolution line.
# Keep the original Lua source hash for provenance, but retain these overrides on export.
for drop in loot['aerodactyl']:
    if drop['id']==2177:
        drop['chance']=1000
loot['snorlax']=[drop for drop in loot['snorlax'] if drop['id']!=2177]
out=dict(source='data/creaturescripts/scripts/addoption.lua',sha256=hashlib.sha256(raw).hexdigest(),loot=loot)
(root/'assets/story-rules.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Imported custom loot for',len(loot),'species')
