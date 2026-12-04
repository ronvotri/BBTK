"""Read-only original collision, spawn and badge evidence. No source mutations."""
from pathlib import Path
import base64,gzip,json,struct,hashlib,re,xml.etree.ElementTree as ET
decoder=Path(__file__).with_name('export-world.py')
scope={'__file__':str(decoder),'__name__':'__source_rules__'}
exec(compile(decoder.read_text(encoding='utf8').split('\nconstants=')[0],str(decoder),'exec'),scope)
root=decoder.parents[1];game=scope['GAME'];nodes=scope['nodes'];ids=scope['ids'];things=scope['things']
content=json.loads(gzip.decompress(base64.b64decode((root/'assets/content.json.gz.b64').read_text())))
manifest=json.loads((root/'assets/world-parts.json').read_text())
world=json.loads(gzip.decompress(base64.b64decode(''.join((root/'assets/world-parts'/p).read_text() for p in manifest['parts']))))
flags={};groups={}
for raw,_ in nodes((game/'data/items/items.otb').read_bytes())[0][1]:
    p=5;props={}
    while p+3<=len(raw):
        tag,size=struct.unpack_from('<BH',raw,p);p+=3;props[tag]=raw[p:p+size];p+=size
    if 16 in props:
        sid=struct.unpack('<H',props[16])[0];flags[sid]=struct.unpack_from('<I',raw,1)[0];groups[sid]=raw[0]
# XML "blocking" overrides the OTB solid flag in the original server loader.
for item in ET.fromstring((game/'data/items/items.xml').read_bytes()):
    overrides={a.get('key'):a.get('value') for a in item}
    if 'blocking' not in overrides:continue
    begin=int(item.get('id',item.get('fromid','0')));end=int(item.get('toid',str(begin)))
    for sid in range(begin,end+1):flags[sid]=(flags.get(sid,0)&~1)|(int(overrides['blocking'])!=0)
def attrs(raw,p):
    out={}
    while p<len(raw):
        a=raw[p];p+=1
        if a==0:break
        if a==3:p+=4
        elif a in (4,5,9,22):out[{4:'aid',5:'uid',9:'ground',22:'depot'}[a]]=struct.unpack_from('<H',raw,p)[0];p+=2
        elif a==8:p+=5
        elif a in (6,7):n=struct.unpack_from('<H',raw,p)[0];p+=2+n
        elif a in (15,16,17,18,19,20,23):p+=4
        elif a in (10,14,21):p+=1
        else:raise ValueError('Unknown map attribute '+str(a))
    return out
decoded={};patches={};counts={'tiles':0,'blocked':0,'unblocked':0};samples=[]
doors={int(a):b for a,b in content['doors'].items()}
for raw,children in nodes((game/'data/world/poke.otbm').read_bytes())[0][1][0][1]:
    if raw[0]!=4:continue
    ax,ay,z=struct.unpack_from('<HHB',raw,1)
    for traw,items in children:
        if traw[0] not in (5,14):continue
        x,y=ax+traw[1],ay+traw[2];info=attrs(traw,3 if traw[0]==5 else 7)
        sids=([info['ground']] if info.get('ground') else [])+[struct.unpack_from('<H',r,1)[0] for r,_ in items if r[0]==6]
        details=[attrs(r,3) for r,_ in items if r[0]==6]
        # Retain already approved ordinary-door opening; scripted doors keep exact identity.
        mapped=[doors.get(s,s) if not any(d.get('aid') or d.get('uid') for d in details) else s for s in sids]
        ck=f'{x//32},{y//32},{z}'
        if ck not in decoded:
            rows=json.loads(gzip.decompress(base64.b64decode(world['chunks'][ck])));decoded[ck]=dict(zip(rows[::2],rows[1::2]))
        old=bool(world['palette'][decoded[ck][y%32*32+x%32]][1]&1)
        ground=any(groups.get(s)==1 for s in mapped);blockers=[s for s in mapped if flags.get(s,0)&1]
        walk=ground and not blockers;counts['tiles']+=1
        if walk!=old:
            counts['unblocked' if walk else 'blocked']+=1
            # Do not open client-blocked sea/cliff cells merely because the
            # server relies on movement scripts rather than OTB solid flags.
            if not walk:
                patches[f'{x},{y},{z}']=0
                if len(samples)<30:samples.append({'position':[x,y,z],'sids':mapped,'oldWalk':old,'sourceWalk':walk,'blockers':blockers})
badges=[]
# Discover rewards from the actual death handler, not a fixed four-entry port list.
# An earned/unearned pair is one badge; additional source revisions may add rows.
gym_death=(game/'data/creaturescripts/scripts/gym.lua').read_text(encoding='latin1')
badge_table=re.search(r'local\s+gym_badge\s*=\s*\{(.*?)\n\}',gym_death,re.S)
assert badge_table, 'Missing source gym_badge table'
badge_rows=re.findall(r'\["([^"]+)"\]\s*=\s*\{after\s*=\s*(\d+),\s*before\s*=\s*(\d+)\s*\}',badge_table[1])
assert badge_rows and len(badge_rows)==badge_table[1].count('after'), 'Unparsed Gym reward row'
assert len({int(r[1]) for r in badge_rows})==len(badge_rows), 'Duplicate earned badge'
for name,earned,unearned in badge_rows:
    sid=int(earned)
    cid=ids[sid];key=scope['art'](cid);m=scope['images'][key];im=scope['slots'][m['slot']]
    badges.append({'name':name,'id':sid,'clientId':cid,'src':scope['uri'](im),'w':m['w'],'h':m['h']})
sources=['data/items/items.otb','data/items/items.xml','data/world/poke.otbm','OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr','data/npc/scripts/gym.lua','data/creaturescripts/scripts/gym.lua','data/actions/scripts/item/ball.lua','data/lib/bbtk function.lua','data/lib/game rate.lua']
checksums={p:hashlib.sha256((game/p).read_bytes()).hexdigest() for p in sources}
rate_source=(game/'data/lib/game rate.lua').read_bytes().decode('latin1')
catch_source=(game/'data/actions/scripts/item/ball.lua').read_bytes().decode('latin1')
assert 'math.floor(2*level*255)' in catch_source and 'maxchance*10/math.max(1, getPlayerLevel(cid))' in catch_source
catch_policy={k:re.findall(r"'([^']+)'",re.search(r'local '+k+r'\s*=\s*\{([^}]+)',rate_source)[1]) for k in ['legend','fossil']}
payload={'schema':1,'tiles':patches,'badges':badges,'catch':catch_policy,'source':checksums}
(root/'assets/source-rules.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')),encoding='utf8')
report={'scope':'Original OTB blockSolid + XML override and ground group, preserving approved ordinary door mapping. Only additional source blocks applied; client-blocked water/cliffs are not opened. No new art invented.','counts':counts,'appliedTiles':len(patches),'samples':samples,'badges':[{k:v for k,v in b.items() if k!='src'} for b in badges],'source':checksums,'reference':'https://github.com/otland/forgottenserver/blob/master/src/itemloader.h'}
(root/'docs/generated/source-rules.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print(json.dumps({'counts':counts,'badges':report['badges'],'bytes':(root/'assets/source-rules.json').stat().st_size}))
