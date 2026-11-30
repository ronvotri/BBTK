"""Export the original unmounted trainer outfits, not lookType 128 (Arcanine).
Only needed when re-importing art; normal Node builds use player-sprites.json.
"""
from pathlib import Path
import argparse,struct,json,io,base64
from PIL import Image
parser=argparse.ArgumentParser();parser.add_argument('game',type=Path);args=parser.parse_args()
root=Path(__file__).resolve().parents[1];b=(args.game/'OTClient/data/things/854/tibia.dat').read_bytes();p=12;sizes={0:2,9:2,10:2,22:4,25:4,26:2,29:2,30:2,33:2};trainers={}
for category,count in enumerate(struct.unpack_from('<4H',b,4)):
    for ident in range(100 if category==0 else 1,count+1):
        while b[p]!=255:a=b[p];p+=1+sizes.get(a,0)
        p+=1;w,h=b[p:p+2];p+=2
        if w>1 or h>1:p+=1
        layers,px,py,pz,frames=b[p:p+5];p+=5;n=w*h*layers*px*py*pz*frames;sprites=struct.unpack_from('<'+'H'*n,b,p);p+=2*n
        if category==1 and ident in (159,160):trainers[ident]=dict(w=w,h=h,layers=layers,px=px,py=py,pz=pz,frames=frames,sprites=sprites)
assert p==len(b)
spr=(args.game/'OTClient/data/things/854/tibia.spr').read_bytes();cache={}
def sprite(sid):
    if sid in cache:return cache[sid]
    im=Image.new('RGBA',(32,32));cache[sid]=im
    if not sid:return im
    offset=struct.unpack_from('<I',spr,6+(sid-1)*4)[0]
    if not offset:return im
    p=offset+3;end=p+2+struct.unpack_from('<H',spr,p)[0];p+=2;pixel=0;pixels=im.load()
    while p<end:
        transparent,colored=struct.unpack_from('<HH',spr,p);p+=4;pixel+=transparent
        for _ in range(colored):pixels[pixel%32,pixel//32]=tuple(spr[p:p+3])+(255,);p+=3;pixel+=1
    return im
results={}
for look,t in trainers.items():
    w,h=t['w'],t['h'];sheet=Image.new('RGBA',(w*32*t['frames'],h*32*4))
    for frame in range(t['frames']):
        for direction in range(4):
            for sy in range(h):
                for sx in range(w):
                    index=((((frame*t['pz']*t['py']*t['px']+direction)*t['layers'])*h+sy)*w+sx)
                    sheet.alpha_composite(sprite(t['sprites'][index]),(frame*w*32+(w-sx-1)*32,direction*h*32+(h-sy-1)*32))
    out=io.BytesIO();sheet.save(out,format='PNG',optimize=True);results[look]=dict(lookType=look,w=w*32,h=h*32,n=t['frames'],src='data:image/png;base64,'+base64.b64encode(out.getvalue()).decode())
(root/'assets/player-sprites.json').write_text(json.dumps(dict(male=results[159],female=results[160],source='data/XML/outfits.xml: default trainer lookTypes 159/160'),separators=(',',':')),encoding='utf8')
print('Exported walking trainers 159/160')
