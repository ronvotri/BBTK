"""Create a disposable real-client room/stair/UID QA map, never edit owner data."""
from pathlib import Path
import argparse
import copy
import json
import shutil
import struct
from map_sync.export_support import reference_world,reference_data
from map_sync.inventory import xml
from map_sync.otbm import records,sidecars,resolve_sidecar
from map_sync.runtime_validation import RuntimeTiles
from map_sync.terrain_source import SourceTerrain
from map_sync.terrain_world import contents
from map_sync.terrain_routes import graph,flood


def node(raw,children=()):
    escaped=b''.join(bytes((253,v)) if v in (253,254,255) else bytes((v,)) for v in raw)
    return b'\xfe'+escaped+b''.join(children)+b'\xff'


def attrs(values):
    out=b''
    for tag,raw in values.items():
        for value in raw if isinstance(raw,list) else [raw]:
            data=bytes.fromhex(value);out+=bytes([int(tag)])
            if int(tag) in {1,2,6,7,11,13,19}:out+=len(data).to_bytes(2,'little')
            out+=data
    return out


def item(value):
    if value[0]!='item':raise ValueError('Fixture refuses opaque edits')
    return node(b'\x06'+struct.pack('<H',value[1])+attrs(value[2]),[item(i) for i in value[3]])


def tile(value,x,y,ax,ay):
    head=bytes([5 if value[1] is None else 14,x-ax,y-ay])
    if value[1] is not None:head+=struct.pack('<I',value[1])
    return node(head+attrs(value[2]),[item(i) for i in value[3]])


def patch_map(raw,edits,added):
    # Locate raw byte spans with a streaming token stack. Unrelated bytes,
    # opaque extensions and all original node order remain completely exact.
    stack=[];at=4;spans=[];seen=set();end=None
    while at<len(raw):
        token=raw[at];start=at;at+=1
        if token==254:stack.append([start,bytearray()])
        elif token==255:
            begin,prefix=stack.pop()
            if prefix[0] in (5,14) and stack and stack[-1][1][0]==4:
                ax,ay,z=struct.unpack_from('<HHB',stack[-1][1],1);x,y=ax+prefix[1],ay+prefix[2];key=(x,y,z)
                if key in edits:spans.append((begin,at,tile(edits[key],x,y,ax,ay)));seen.add(key)
            if prefix[0]==2 and len(stack)==1:end=start
        else:
            if token==253:token=raw[at];at+=1
            if stack and len(stack[-1][1])<8:stack[-1][1].append(token)
    if stack or end is None or seen!=set(edits):raise ValueError('Could not locate exact fixture edit spans')
    areas={}
    for (x,y,z),value in added.items():areas.setdefault((x&~255,y&~255,z),[]).append(tile(value,x,y,x&~255,y&~255))
    spans.append((end,end,b''.join(node(b'\x04'+struct.pack('<HHB',*p),rows) for p,rows in areas.items())))
    output=[];last=0
    for begin,end,data in sorted(spans):
        if begin<last:raise ValueError('Overlapping fixture byte edits')
        output.extend([raw[last:begin],data]);last=end
    output.append(raw[last:]);return b''.join(output)


def main():
    p=argparse.ArgumentParser();p.add_argument('--map',type=Path,required=True);p.add_argument('--source',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--repository',type=Path,default=Path(__file__).resolve().parents[1]);args=p.parse_args()
    original=args.map.resolve();output=args.output.resolve();repo=args.repository.resolve();source=args.source.resolve()
    if output.exists() or any(output.is_relative_to(v) or v.is_relative_to(output) for v in (original.parent,source,repo)):raise ValueError('Fixture must use a NEW separate directory')
    pack=reference_world(repo);terrain=RuntimeTiles(pack,16384);catalog=SourceTerrain(source)
    content=contents(repo);rules=json.loads((repo/'assets/source-rules.json').read_text(encoding='utf8'))
    walk,edges=graph(pack,content,rules['tiles']);reachable=flood(reference_data(repo)['start'],walk,edges)
    occupied={(a['x'],a['y'],a['z']) for k in ('spawns','npcs') for a in pack[k]}
    entry=None
    for code in sorted(reachable):
        z=code>>32;x=(code>>16)&65535;y=code&65535
        if not 1<=z<=14 or x<5 or y<5 or (x,y,z) in occupied:continue
        if any((x+dx,y+dy,z) in occupied or terrain.flags(x+dx,y+dy,z) is None or not terrain.flags(x+dx,y+dy,z)&1 for dx in range(-1,2) for dy in range(-1,2)):continue
        if any(terrain.value(a,b,z-1) is not None or (a,b,z-1) in occupied for a in range(x-3,x+6) for b in range(y-1,y+6)):continue
        if f'{x},{y},{z}' in pack['specials']:continue
        entry=(x,y,z);break
    if entry is None:raise ValueError('No safe empty upper-floor fixture location')
    originals={};quest=None
    for kind,key,value in records(original):
        if kind!='tile':continue
        point=tuple(map(int,key.split(',')))
        if point==entry:originals[point]=value
        for i in value[3]:
            if i[0]=='item' and int.from_bytes(bytes.fromhex(i[2].get('5','00')),'little')==55000:
                if quest is not None:raise ValueError('Quest UID is not unique')
                quest=(point,copy.deepcopy(i));originals[point]=value
    if quest is None:raise ValueError('Missing exact source UID55000')
    base=originals[entry];ground=next((i[1] for i in base[3] if i[0]=='item' and catalog.items[i[1]]['group']==1),None)
    if ground is None:raise ValueError('Missing source floor')
    lower=copy.deepcopy(base);lower[3].append(['item',1386,{},[]])
    if not catalog.tile(lower,entry,True)[1]&1:raise ValueError('Fixture ladder would block its landing')
    old_quest=copy.deepcopy(originals[quest[0]])
    for i in old_quest[3]:
        if i[0]=='item' and int.from_bytes(bytes.fromhex(i[2].get('5','00')),'little')==55000:i[2].pop('5')
    edits={entry:lower,quest[0]:old_quest};added={};x,y,z=entry
    for a in range(x-3,x+6):
        for b in range(y-1,y+6):
            items=[['item',ground,{},[]]]
            if a in (x-3,x+5) or b in (y-1,y+5):items.append(['item',356,{},[]])
            added[(a,b,z-1)]=['tile',None,copy.deepcopy(base[2]),items]
    stair=(x,y,z-1);added[stair][3].append(['item',428,{},[]])
    chest=(x+3,y+3,z-1);added[chest][3].append(quest[1])
    pc=(x+3,y+1,z-1);added[pc][3].append(['item',2631,{},[]])
    depot=(x+4,y+3,z-1);added[depot][3].append(['item',2589,{},[]])
    portal=(x+2,y+4,z-1);added[portal][3].append(['item',1387,{'8':struct.pack('<HHB',*entry).hex()},[]])
    output.mkdir();target=output/original.name
    target.write_bytes(patch_map(original.read_bytes(),edits,added))
    for name in sidecars(original).values():
        to=output/name.replace('\\','/');to.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(resolve_sidecar(original,name),to)
    proof=dict(disposable=True,source=str(original),map=str(target),entry=entry,arrival=[x,y+1,z-1],stair=stair,chest=chest,previousQuest=quest[0],pc=pc,depot=depot,portal=portal,uid=55000,addedTiles=len(added),originalWritten=False)
    (output/'fixture.json').write_text(json.dumps(proof,indent=2),encoding='utf8');print(json.dumps(proof))


if __name__=='__main__':main()
