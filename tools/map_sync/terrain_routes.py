"""Static dry-foot route regression checks; actual gates stay in browser QA.

No teleport is invented. This potential-route graph ignores defeatable wild and
quest requirements, preserves both outbound and return paths, and reports new
isolated objectives for the owner rather than guessing Surf/Fly access.
"""
from collections import Counter,defaultdict,deque
from .runtime_validation import RuntimeTiles


def encode(p): return (p[2]<<32)|(p[0]<<16)|p[1]


def anchors(pack):
    result = {}
    counts = Counter((a['name'],a.get('script','')) for a in pack['npcs'])
    for a in pack['npcs']:
        tag = (a['name'],a.get('script',''))
        identity = 'npc:'+repr(tag) if counts[tag]==1 else 'npc:'+repr(tag)+':'+str((a['x'],a['y'],a['z']))
        result[identity] = ((a['x'],a['y'],a['z']),2)
    uids = defaultdict(list)
    items = pack.get('studioWorld',{}).get('mapItems')
    if items is None: items = {k:v.get('items',[]) for k,v in pack['specials'].items()}
    for k,rows in items.items():
        for item in rows:
            if item.get('uid'): uids[item['uid']].append(tuple(map(int,k.split(','))))
    for uid,positions in uids.items():
        if len(positions)==1: result['uid:'+str(uid)] = (positions[0],1)
    return result


def graph(pack, content, blocked):
    water = set()
    for kind in ('water','underwater','air','fishingWater'): water.update(content.get('terrain',{}).get(kind,[]))
    bridges = set(content.get('bridgeClients',[]))
    blocked = {encode(tuple(map(int,k.split(',')))) for k,v in blocked.items() if v==0}
    walk = set(); cache = {}
    for position,value in RuntimeTiles(pack).cells():
        signature = (tuple(value[0]),value[1])
        if signature not in cache:
            clients = {int(k.split(':')[1]) for k in value[0] if k.startswith('0:')}
            cache[signature] = bool(value[1]&1) and (not clients&water or bool(clients&bridges))
        code = encode(position)
        if cache[signature] and code not in blocked: walk.add(code)
    for npc in pack['npcs']: walk.discard(encode((npc['x'],npc['y'],npc['z'])))
    edges = defaultdict(set)
    for k,d in pack['transitions'].items():
        source = encode(tuple(map(int,k.split(',')))); destination = encode(d)
        if source in walk and destination in walk: edges[source].add(destination)
    for k,row in pack.get('studioWorld',{}).get('stairs',{}).items():
        x,y,z = map(int,k.split(',')); destination = encode(row['destination'])
        if destination not in walk: continue
        for dx in range(-1,2):
            for dy in range(-1,2):
                if 0<=x+dx<=65535 and 0<=y+dy<=65535:
                    code = encode((x+dx,y+dy,z))
                    if code in walk: edges[code].add(destination)
    return walk,edges


def flood(start,walk,edges):
    start = encode(start)
    if start not in walk: return set()
    seen = {start}; queue = deque([start])
    while queue:
        current = queue.popleft(); x=(current>>16)&65535;y=current&65535
        for dx,dy in ((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)):
            if not (0<=x+dx<=65535 and 0<=y+dy<=65535):continue
            to = current+(dx<<16)+dy
            if to in walk and to not in seen: seen.add(to);queue.append(to)
        for to in edges.get(current,()):
            if to not in seen:seen.add(to);queue.append(to)
    return seen


def states(pack,content,blocked,start):
    walk,edges = graph(pack,content,blocked)
    outward = flood(start,walk,edges)
    reverse = defaultdict(set)
    for a,rows in edges.items():
        for b in rows: reverse[b].add(a)
    inward = flood(start,walk,reverse)
    result = {}
    for name,(position,radius) in anchors(pack).items():
        x,y,z = position
        points = {encode((x+dx,y+dy,z)) for dx in range(-radius,radius+1) for dy in range(-radius,radius+1)
                  if 0<=x+dx<=65535 and 0<=y+dy<=65535}
        result[name] = (bool(points&outward),bool(points&inward))
    return result,dict(outwardTiles=len(outward),returnTiles=len(inward),startWalkable=encode(start) in walk)


def audit(previous,current,content,blocked,start):
    before,old_stats = states(previous,content,blocked,start)
    after,new_stats = states(current,content,current['studioWorld']['blocked'],start)
    if old_stats['startWalkable'] and not new_stats['startWalkable']:
        raise ValueError('Ô bắt đầu bị xóa/chặn hoặc đặt NPC lên: '+str(start))
    warnings = []
    for key,reached in after.items():
        old = before.get(key)
        if old and any(a and not b for a,b in zip(old,reached)):
            raise ValueError('Mất lối đi hoặc đường quay về của mục tiêu: '+key)
        if not all(reached): warnings.append(dict(code='OBJECTIVE_REQUIRES_FIELD_OR_ISOLATED_ROUTE',target=key,inherited=old==reached))
    return dict(checkedRouteObjectives=len(after),baselineRoute=old_stats,candidateRoute=new_stats,routeWarnings=warnings)
