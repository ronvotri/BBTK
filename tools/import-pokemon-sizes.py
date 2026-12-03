"""Snapshot canonical Kanto dimensions; runtime has no network dependency."""
import base64,csv,gzip,hashlib,io,json,urllib.request
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
url='https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon.csv'
raw=urllib.request.urlopen(url,timeout=30).read()
all_rows=list(csv.DictReader(io.StringIO(raw.decode())))
rows=[r for r in all_rows if 1<=int(r['id'])<=151 and r['is_default']=='1']
assert len(rows)==151
speed_url='https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_stats.csv'
speed_raw=urllib.request.urlopen(speed_url,timeout=30).read()
speeds={int(r['pokemon_id']):int(r['base_stat']) for r in csv.DictReader(io.StringIO(speed_raw.decode())) if r['stat_id']=='6'}
s=(ROOT/'assets/data.js').read_text(encoding='utf-8');data=json.loads(s.removeprefix('const GAME_DATA=').rstrip().removesuffix(';'))
content=json.loads(gzip.decompress(base64.b64decode((ROOT/'assets/content.json.gz.b64').read_bytes())))
def bounds(src,w,h,rows=4):
 im=Image.open(io.BytesIO(base64.b64decode(src.split(',')[1]))).convert('RGBA')
 out=[]
 for row in range(rows):
  b=im.crop((0,row*h,w,(row+1)*h)).getchannel('A').getbbox()
  out.append(list(b or (0,0,w,h)))
 return out
out={'schema':1,'trainerMeters':1.7,'source':{'url':url,'sha256':hashlib.sha256(raw).hexdigest(),'heightUnit':'decimetres','weightUnit':'hectograms','officialDragonite':'https://ph.portal-pokemon.com/pokedex/0149/'},'species':{},'nativeBounds':{}}
for r in rows:
 i=int(r['id']);s=next(s for s in data['species'] if s['id']==i);m=data['pkmsvvSprites'][str(i)]['Idle']
 out['species'][str(i)]={'key':s['key'],'heightMeters':int(r['height'])/10,'weightKg':int(r['weight'])/10,'baseSpeed':speeds[i],'idleBounds':bounds(m['src'],m['w'],m['h'],8)}
# Original native sheets provide grounded alpha bounds, separate from transparent frame size.
for k,m in content['outfits'].items():out['nativeBounds'][k]=bounds(m['src'],m['w'],m['h'])
extra=next(r for r in all_rows if r['id']=='236' and r['is_default']=='1')
out['speedSource']={'url':speed_url,'sha256':hashlib.sha256(speed_raw).hexdigest(),'statId':6}
out['humanSpeedReference']=60
out['extraSpecies']={'236':{'baseSpeed':speeds[236],'key':'tyrogue','heightMeters':int(extra['height'])/10,'weightKg':int(extra['weight'])/10}}
out['trainerPixels']=max(b[3]-b[1] for b in out['nativeBounds']['159'])
p=ROOT/'assets/pokemon-sizes.json';p.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
print('Imported',len(rows),'Kanto dimensions; trainer pixels',out['trainerPixels'],'Dragonite',out['species']['149']['heightMeters'])
