"""Read-only evidence audit of an explicitly supplied original game folder.

Never executes Lua or reads accounts, config, databases or saves. Output is
metadata only; source scripts and assets are not copied into the Web payload.
"""
from pathlib import Path
import argparse, hashlib, json, re, xml.etree.ElementTree as ET

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('game', type=Path)
p.add_argument('--output', type=Path, required=True)
args = p.parse_args()
game = args.game.resolve()
proof = {}

def read(relative):
    raw = (game / relative).read_bytes()
    proof[relative] = hashlib.sha256(raw).hexdigest()
    return raw

death = read('data/creaturescripts/scripts/gym.lua').decode('latin1')
table = re.search(r'local\s+gym_badge\s*=\s*\{(.*?)\n\}', death, re.S)
assert table, 'Missing reward table'
rows = re.findall(r'\["([^"]+)"\]\s*=\s*\{after\s*=\s*(\d+),\s*before\s*=\s*(\d+)\s*\}', table[1])
assert rows and len(rows) == table[1].count('after'), 'Unparsed reward table row'
assert len({r[1] for r in rows}) == len(rows), 'Duplicate reward IDs'
npcs = []
for file in sorted((game / 'data/npc').glob('*.xml')):
    relative = file.relative_to(game).as_posix()
    root = ET.fromstring(read(relative))
    npcs.append({'name': root.get('name'), 'script': root.get('script'), 'file': relative})
spawns = ET.fromstring(read('data/world/spawn.xml'))
placements = {}
for spawn in spawns:
    for npc in spawn.findall('npc'):
        pos = [int(spawn.get('centerx')) + int(npc.get('x', 0)),
               int(spawn.get('centery')) + int(npc.get('y', 0)),
               int(npc.get('z', spawn.get('centerz')))]
        placements.setdefault(npc.get('name'), []).append(pos)
gym_npcs = [n for n in npcs if n['script'] == 'gym.lua']
badges = [{'leader': name, 'earned': int(after), 'unearned': int(before),
           'placements': placements.get(name, []),
           'registeredGymNpc': any(n['name'] == name for n in gym_npcs)}
          for name, after, before in rows]
quests = ET.fromstring(read('data/XML/quests.xml'))
elite = [{'name': q.get('name'), 'storage': q.get('startstorageid'),
          'missions': [{'name': m.get('name'), 'storage': m.get('storageid')} for m in q]}
         for q in quests if q.get('name') == 'Elite Four']
special = [dict(n, placements=placements.get(n['name'], [])) for n in npcs
           if n['name'] in ('Shirye', 'Helix', 'Craven')]
for relative in ['data/creaturescripts/scripts/login.lua', 'data/npc/scripts/gym.lua',
                 'data/lib/gym lib.lua', 'data/npc/scripts/champion booster.lua',
                 'data/npc/scripts/helix.lua', 'data/npc/scripts/saffari.lua',
                 'data/talkactions/scripts/add.lua', 'data/items/items.xml',
                 'data/world/poke.otbm']:
    read(relative)
result = {
    'schema': 1,
    'scope': 'This supplied source revision only; not proof of every revision of the owner server.',
    'rewardTable': 'data/creaturescripts/scripts/gym.lua:local gym_badge',
    'earnedBadgeCount': len(badges), 'badgeStateItemCount': len(badges) * 2,
    'badges': badges, 'gymNpcDefinitions': gym_npcs,
    'gymNpcNamesWithoutReward': [n['name'] for n in gym_npcs if n['name'] not in {r[0] for r in rows}],
    'eliteFourQuest': elite, 'otherNpcEvidence': special,
    'ownerGeography': {'Safari': 'Fuchsia', 'Fighting Tower': 'Fuchsia',
                       'provenance': 'Owner confirmation in chat; exact source tower placement unresolved.'},
    'limits': [
        'Before/after items are not separate Gym badges.',
        'Elite Four quests, Champion conversion NPCs, move names and costume titles are distinct systems.',
        'No city names, NPC coordinates, rewards or costume gates changed by this audit.',
        'Existing web campaign NPC placements are offline adapters, not certified original placements.'
    ], 'sourceSha256': proof
}
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
print(json.dumps({'earnedBadgeCount': len(badges), 'badgeStateItemCount': len(badges) * 2,
                  'gymNpcs': [n['name'] for n in gym_npcs], 'output': str(args.output)}))
