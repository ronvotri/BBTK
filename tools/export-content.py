"""Export read-only game rules, registered monsters, actions and native animation assets.
No accounts, database, credentials or player saves are read or copied.
"""
from pathlib import Path
import base64,collections,gzip,hashlib,json,re,struct,sys,xml.etree.ElementTree as ET
decoder=Path(__file__).with_name('export-world.py');s={'__file__':str(decoder),'__name__':'__content_export__'}
exec(compile(decoder.read_text(encoding='utf8').split('\nconstants=')[0],str(decoder),'exec'),s)
ROOT=decoder.parents[1];GAME=s['GAME'];Image=s['Image'];ids=s['ids'];things=s['things'];u16=s['u16']
# Reuse the source's legacy-font mapping, preserving the owner's Vietnamese text.
legacy={int(k):v for k,v in json.loads((ROOT/'assets/legacy-font-map.json').read_text(encoding='utf8')).items()}
def decode(b):
 try:return b.decode('utf8')
 except UnicodeDecodeError:return ''.join(legacy.get(c,chr(c)) for c in b)
def read(p):return decode((GAME/'data'/p).read_bytes()).replace('\r\n','\n')
def fields(t):
 result={}
 for k,q,v in re.findall(r'(\w+)\s*=\s*([\'"])(.*?)\2',t,re.S):result[k]=v
 for k,v in re.findall(r'(\w+)\s*=\s*(-?\d+(?:\.\d+)?)',t):result[k]=float(v) if '.' in v else int(v)
 return result
def expand(text):
 result=[]
 for token in (text or '').replace(' ','').split(';'):
  if not token:continue
  a,*b=token.split('-');result.extend(range(int(a),int(b[0] if b else a)+1))
 return result
def table(source,name):
 opening=re.search(r'local\s+'+re.escape(name)+r'\s*=\s*\{',source)
 if opening:
  first=source[opening.end():].split('\n',1)[0]
  if '}' in first:return first.rsplit('}',1)[0]
 match=re.search(r'local\s+'+re.escape(name)+r'\s*=\s*\{(.*?)\n\}',source,re.S)
 return match[1] if match else ''
out={'schema':1,'scripts':{},'actions':[],'movements':[],'monsterDefinitions':{},'outfitNames':{},'mounts':{},'evolution':{},'terrain':{},'mapItems':{},'itemMetadata':{},'images':{},'outfits':{},'effects':{},'moves':{},'issues':[]}
for folder in ['lib','npc/scripts','actions/scripts','movements/scripts','creaturescripts/scripts','talkactions/scripts']:
 for p in sorted((GAME/'data'/folder).glob('*.lua')):
  relative=p.relative_to(GAME/'data').as_posix();out['scripts'][relative]=decode(p.read_bytes())
for folder,key,tag in [('actions','actions','action'),('movements','movements','movevent')]:
 for e in ET.fromstring((GAME/'data'/folder/(folder+'.xml')).read_bytes()):
  if e.tag!=tag:continue
  entry=dict(e.attrib)
  for attr in ['itemid','uniqueid','actionid']:entry[attr]=expand(entry.get(attr))
  if e.get('fromid'):entry['itemid']=list(range(int(e.get('fromid')),int(e.get('toid',e.get('fromid')))+1))
  if entry.get('value'):entry['value']=entry['value'].replace('\\','/')
  out[key].append(entry)
for cid,name in re.findall(r'\[(\d+)\]\s*=\s*[\'"]([^\'\"]+)[\'"]',read('lib/poke name.lua')):out['outfitNames'][cid]=name
registry=ET.fromstring((GAME/'data/monster/monsters.xml').read_bytes());files={p.relative_to(GAME/'data/monster').as_posix().lower():p for p in (GAME/'data/monster').rglob('*.xml')}
for entry in registry:
 rel=entry.get('file','').replace('\\','/');path=files.get(rel.lower())
 if path is None:out['issues'].append('Missing registered monster: '+rel);continue
 monster=ET.fromstring(path.read_bytes());name=entry.get('name','').lower();look=monster.find('look');flag={}
 for f in monster.findall('flags/flag'):flag.update(f.attrib)
 out['monsterDefinitions'][name]={'name':monster.get('name'),'source':rel,'look':dict(look.attrib) if look is not None else {},'flags':flag,'health':dict(monster.find('health').attrib) if monster.find('health') is not None else {},'loot':[dict(i.attrib) for i in monster.findall('loot/item')],'voices':[dict(i.attrib) for i in monster.findall('voices/voice')]}
out['forms']={}
for path in sorted((GAME/'data/monster/pokemon').rglob('*.xml')):
 monster=ET.fromstring(path.read_bytes());look=monster.find('look')
 if look is None:continue
 cid=int(look.get('type','0'));display=out['outfitNames'].get(str(cid),monster.get('name'));base=monster.get('name','').lower()
 if display and display.lower()!=base:out['forms'][display.lower()]={'name':display,'base':base,'look':cid,'source':path.relative_to(GAME/'data').as_posix()}
out['ballRules']={sid:fields(body) for sid,body in re.findall(r'\[(\d+)\]\s*=\s*\{([^}]+)\}',table(read('actions/scripts/item/ball.lua'),'ballinfo'))}
out['shopBuy']={sid:int(cost) for sid,cost in re.findall(r'\[(\d+)\]\s*=\s*\{cost\s*=\s*(\d+)',table(read('npc/scripts/mark.lua'),'buy'))}
order=read('actions/scripts/tool/order.lua')
for mode,source in [('fly',order),('ride',order),('surf',read('movements/scripts/surf.lua'))]:
 out['mounts'][mode]={name.lower():int(cid) for name,cid in re.findall(r"\['([^']+)'\]\s*=\s*(\d+)",table(source,mode))}
exp=read('lib/poke exp.lua')
for mode in ['level','stone']:out['evolution'][mode]={name:fields(body) for name,body in re.findall(r'\["([^"]+)"\]\s*=\s*\{([^}]+)\}',table(exp,'list_'+mode))}
out['boxPools']={}
for label,table_name in {'fire':'fire','water':'water','grass':'grass','electric':'thunder','rock':'rock','ground':'earth','ice':'ice','fighting':'fight','flying':'fly','dragon':'dragon','poison':'poison','bug':'bug','normal':'normal','psychic':'psychic','ghost':'ghost'}.items():out['boxPools'][label]=[v.lower() for _,v in re.findall(r'\[\d+\]\s*=\s*([\"\'])(.*?)\1',table(read('actions/scripts/item/pro box.lua'),table_name))]
out['experience']={lvl:list(map(int,re.findall(r'\d+',values))) for lvl,values in re.findall(r'\[(\d+)\]\s*=\s*\{([\d, ]+)\}',table(exp,'exptable'))}
out['catchRates']={name:int(value) for name,value in re.findall(r"\['([^']+)'\]\s*=\s*(\d+)",table(read('lib/game rate.lua'),'rate'))}
# Source names contain apostrophes; parse complete comma-separated literals.
def peace_names(body):
 result=[]
 for token in body.split(','):
  token=token.strip()
  if len(token)<2 or token[0] not in ("'",'"') or token[-1]!=token[0]:continue
  name=token[1:-1].strip().lower().replace("\\'","'").replace('\\"','"')
  if re.fullmatch(r"[a-z0-9][a-z0-9 .'\-]*",name) and name not in result:result.append(name)
 return result
out['peace']=peace_names(table(read('creaturescripts/scripts/mspawn.lua'),'peace'))
move_source=read('actions/scripts/moves.lua')
matches=list(re.finditer(r"(?:if|elseif)\s+moves\s*==\s*(['\"])(.*?)\1\s+then",move_source))
for i,m in enumerate(matches):
 block=move_source[m.end():matches[i+1].start() if i+1<len(matches) else len(move_source)]
 fx=sorted(set(int(n) for n in re.findall(r'do(?:SendMagicEffect|Effect|SendMagicEffectArea)\([^\n]*?,\s*(\d+)\s*[,)]',block)))
 fx=sorted(set(fx+[int(n) for n in re.findall(r"doDamageElement\w*\([^\n]*?['\"]\w+['\"],\s*(\d+)",block)]))
 calls=sorted(set(re.findall(r'\b(do(?:Sleep|Freeze|Poison|Fire|Slow|Confusion|Leech|Silence|Scare|Protect|Reflect|IncreasesATK|IncreasesDEF|IncreasesSpeed|Invisible|Focus|Wrap)\w*)\s*\(',block)))
 damage=[float(n) for n in re.findall(r"doDamageElement\w*\([^\n]*?['\"]\w+['\"],\s*\d+,\s*(\d+(?:\.\d+)?)",block)] + [float(n) for n in re.findall(r'(?:damage|dano)\s*=\s*(\d+(?:\.\d+)?)',block,re.I)]
 out['moves'][m[2].lower()]={'effects':fx,'mechanics':calls,'sourcePower':damage[:3]}
for e in ET.fromstring((GAME/'data/items/items.xml').read_bytes()):
 if e.tag!='item':continue
 a=int(e.get('id',e.get('fromid','0')));b=int(e.get('toid',str(a)))
 attrs={x.get('key'):x.get('value') for x in e}
 for sid in range(a,b+1):out['itemMetadata'][str(sid)]={'name':e.get('name',str(sid)),**attrs}
terrain={'water':range(4820,4826),'underwater':range(5405,5411),'air':[460,1022,1023],'snow':[670,671,*range(6580,6609),*range(6683,6687),6967],'fishingWater':[4614,4615,4616,4617,4618,4619,*range(4608,4614),7236,*range(4620,4626),4665,4666,*range(4820,4826)],'rope':[384,418,8278,8592]}
out['bridgeClients']=sorted(set(ids[sid] for sid in ids if (3587<=sid<=3602 or 3756<=sid<=3791 or sid==1284) and ids[sid] in things[0] and 13 not in things[0][ids[sid]]['attrs']))
for kind,values in terrain.items():out['terrain'][kind]=sorted(set(ids[sid] for sid in values if sid in ids))
oven_sids={sid for rule in out['movements'] if rule.get('value')=='dough.lua' and rule.get('type')=='AddItem' for sid in rule['itemid']}
action_sids=set(v for e in out['actions'] if e.get('value') not in ['moves.lua','goback.lua','tool/dexinfo.lua'] for v in e['itemid'])
# Preserve precise server IDs and aid/uid on every actionable map object.
tree=s['nodes']((GAME/'data/world/poke.otbm').read_bytes())[0]
def attr(raw,p):
 result={}
 while p<len(raw):
  a=raw[p];p+=1
  if a==3:p+=4
  elif a in (4,5,9,22):result[{4:'aid',5:'uid',9:'ground',22:'depot'}[a]]=u16(raw,p);p+=2
  elif a==8:result['destination']=list(struct.unpack_from('<HHB',raw,p));p+=5
  elif a in (6,7):n=u16(raw,p);p+=2+n
  elif a in (15,16,17,18,19,20,23):p+=4
  elif a in (10,14,21):p+=1
  else:break
 return result
for raw,children in tree[1][0][1]:
 if raw[0]!=4:continue
 ax,ay,z=struct.unpack_from('<HHB',raw,1)
 for traw,items in children:
  if traw[0] not in (5,14):continue
  x,y=ax+traw[1],ay+traw[2];objects=[]
  for iraw,_ in items:
   if iraw[0]!=6:continue
   sid=u16(iraw,1);detail=attr(iraw,3)
   if sid in action_sids or sid in oven_sids or detail.get('aid') or detail.get('uid'):objects.append({'sid':sid,**detail})
  if objects:out['mapItems'][f'{x},{y},{z}']=objects
del tree
def export_art(sid):
 cid=ids.get(sid)
 if cid not in things[0]:return
 k=s['art'](cid);meta=s['images'][k].copy();im=s['slots'][meta.pop('slot')];out['images'][str(sid)]={**meta,'src':s['uri'](im),'clientId':cid,'walk':13 not in things[0][cid]['attrs'],'solid':15 in things[0][cid]['attrs']}
out['itemTraits']={str(cid):{'walk':13 not in thing['attrs'],'solid':15 in thing['attrs'],'ground':0 in thing['attrs']} for cid,thing in things[0].items()}
door_source=read('lib/000-constant.lua');door_row=re.search(r'^doors\s*=\s*\{([^\n]+)',door_source,re.M);out['doors']={a:int(b) for a,b in re.findall(r'\[(\d+)\]\s*=\s*(\d+)',door_row[1] if door_row else '')};out['specialDoors']=[int(n) for n in re.findall(r'\d+',re.search(r'^specialDoors\s*=\s*\{([^}]+)',door_source,re.M)[1])]
needed=set(action_sids)|oven_sids|{2693,2689,6216,2257,12882,469,482,484,460,1022,1023}
for sid in list(action_sids):needed.update([sid-1,sid+1])
needed.update([2269,2275,13097,2361,6569,2331,805,803,2120,2148,2152,2160,2157,2644,12645,12646,*range(2276,2291),2142,13087,13156,*range(13088,13092),1994,1997,1999,2003]);
out['furnitureIds']=sorted(set(int(n) for n in re.findall(r'\bid\s*=\s*(\d+)',table(read('npc/scripts/mite.lua'),'item_sell'))))
needed.update(out['furnitureIds']);needed.update([3924,3925,3926]);
for file in (GAME/'data/npc/scripts').glob('*.lua'):
 text=decode(file.read_bytes());needed.update(int(n) for n in re.findall(r'\[(\d{4,5})\]\s*=|\bid\s*=\s*(\d{4,5})',text) for n in n if n and int(n) in ids)
for sid in sorted(needed):export_art(sid)
def outfit(cid):
 t=things[1].get(cid)
 if not t:return
 w,h=t['w'],t['h'];n=t['frames'];sheet=Image.new('RGBA',(w*32*n,h*32*4))
 for direction in range(4):
  for frame in range(n):
   for sy in range(h):
    for sx in range(w):
     index=(((((frame*t['pz'])*t['py'])*t['px']+direction%t['px'])*t['layers'])*h+sy)*w+sx
     sheet.alpha_composite(s['sprite'](t['sprites'][index]),(frame*w*32+(w-sx-1)*32,direction*h*32+(h-sy-1)*32))
 out['outfits'][str(cid)]={'w':w*32,'h':h*32,'n':n,'src':s['uri'](sheet)}
out['clothes']=[]
for file in ['clothes.lua','clothes vip.lua']:
 for name,body in re.findall(r"\['([^']+)'\]\s*=\s*\{([^}]+)\}",table(read('npc/scripts/'+file),'outfit')):out['clothes'].append({'name':name,**fields(body)})
outfit_ids={int(n) for values in out['mounts'].values() for n in values.values()}|{800,801,810,811,159,160,1032,1033}
outfit_ids.update(v[k] for v in out['clothes'] for k in ['male','female']);outfit_ids.update([890,891]);outfit_ids.update(int(k) for k in out['outfitNames'])
for cid in sorted(outfit_ids):outfit(cid)
out['npcSprites']={}
for look in [159,160]:
 k=s['art'](look,2,0,cat=1);meta=s['images'][k].copy();im=s['slots'][meta.pop('slot')];out['npcSprites'][str(look)]={'src':s['uri'](im),'w':meta['w'],'h':meta['h']}
out['monsterArchive']={p.relative_to(GAME/'data').as_posix():decode(p.read_bytes()) for p in sorted((GAME/'data/monster').rglob('*.xml'))}
# Native effects include all original DAT animations, exported once and addressed by Lua ID.
for cid,t in things[2].items():
 w,h=t['w'],t['h'];n=t['frames'];sheet=Image.new('RGBA',(w*32*n,h*32))
 for frame in range(n):
  for layer in range(t['layers']):
   for sy in range(h):
    for sx in range(w):
     index=((((frame*t['pz'])*t['py'])*t['px']*t['layers']+layer)*h+sy)*w+sx
     sheet.alpha_composite(s['sprite'](t['sprites'][index]),(frame*w*32+(w-sx-1)*32,(h-sy-1)*32))
 out['effects'][str(cid-1)]={'w':w*32,'h':h*32,'frames':n,'src':s['uri'](sheet)}
encoded=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode('utf8');compressed=gzip.compress(encoded,mtime=0)
(ROOT/'assets/content.json.gz.b64').write_text(base64.b64encode(compressed).decode())
report={'registeredMonsters':len(out['monsterDefinitions']),'unregisteredXml':len(list((GAME/'data/monster').rglob('*.xml')))-1-len(out['monsterDefinitions']),'scripts':len(out['scripts']),'actions':len(out['actions']),'movements':len(out['movements']),'mapObjects':len(out['mapItems']),'effects':len(out['effects']),'outfits':len(out['outfits']),'moveRules':len(out['moves']),'bytes':len(encoded),'compressedBytes':len(compressed),'issues':out['issues']}
(ROOT/'docs/generated/content-import.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report),flush=True)
