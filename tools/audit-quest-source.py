"""Read-only comparison of the supplied game source and the web quest ledger.

Only data/mods Lua/XML, the map and explicitly archived game assets are read.
No database, account, config, save, executable or external service is accessed.
Output is metadata, not a source dump or proof of complete gameplay parity.
"""
from pathlib import Path
import argparse, base64, gzip, hashlib, json, re
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('game', type=Path)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
repo = Path(__file__).resolve().parents[1]
game = args.game.resolve()
digest = lambda raw: hashlib.sha256(raw).hexdigest()


def archived(folder, field):
    manifest = json.loads((repo / 'assets' / folder / 'manifest.json').read_text())
    info = manifest[field]
    raw = (repo / 'assets' / folder / info['file']).read_bytes()
    assert digest(raw) == info['sha256'], folder + ' archive checksum'
    return json.loads(gzip.decompress(base64.b64decode(raw)))['files']


expected = {}
for name, entry in archived('original-library', 'sources').items():
    expected[name] = entry['sha256']
for name, entry in archived('source-spells', 'pack').items():
    expected['data/' + name] = entry['sha256']
chests = json.loads((repo / 'assets/map-chests-036/manifest.json').read_text())
for name, entry in chests['sources'].items():
    expected[name] = entry['sha256']
assert all((Path(name).parts[0] in ('data', 'mods') or name.startswith(('OTClient/data/shaders/', 'OTClient/data/images/shaders/')))
           and '..' not in Path(name).parts for name in expected)
changed, missing = [], []
for name, checksum in expected.items():
    file = game / name
    if not file.is_file():
        missing.append(name)
    elif digest(file.read_bytes()) != checksum:
        changed.append(name)

files = sorted(file for root in (game / 'data', game / 'mods') if root.exists()
               for file in root.rglob('*') if file.suffix.lower() in ('.lua', '.xml'))
inventory = [{'path': file.relative_to(game).as_posix(), 'sha256': digest(file.read_bytes())} for file in files]
quests = ET.fromstring((game / 'data/XML/quests.xml').read_bytes())
runtime = (repo / 'src/campaign.js').read_text(encoding='utf-8')
chapters = {int(storage): {'key': name, 'completedStage': int(done)} for name, storage, done in
            re.findall(r"\{key:'([^']+)',storage:(\d+),[^\n]*?done:(\d+)", runtime)}
missions = []
for group in quests:
    for mission in group:
        storage = int(mission.get('storageid'))
        assert storage in chapters, 'Unmapped original quest storage: ' + str(storage)
        missions.append({'group': group.get('name'), 'mission': mission.get('name'), 'storage': storage,
                         'xmlEndStage': int(mission.get('endvalue')), 'runtime': chapters[storage],
                         'sourceStages': [{'stage': int(state.get('id')), 'description': state.get('description')}
                                          for state in mission]})
npcs = [ET.fromstring(file.read_bytes()) for file in sorted((game / 'data/npc').glob('*.xml'))]
names = {npc.get('name') for npc in npcs}
quest_names = ['Lance', 'Bruno', 'Agatha', 'Lorelei', 'Captain Jimmy', 'Athena',
               'Nicholas', 'Aaron', 'Giant', 'Anthony', 'Kiyo', 'Chuck Norris']
eltie = (game / 'data/npc/scripts/eltie.lua').read_bytes().decode('latin1')
eltie_writes = [int(value) for value in re.findall(r'doPlayerSetStorageValue\(cid,\s*50005,\s*(\d+)\)', eltie)]
assert max(eltie_writes) == chapters[50005]['completedStage'], 'Eltie Lua/runtime completion mismatch'
report = {
    'schema': 1, 'scope': 'Current supplied source revision; inventory/crosswalk is not complete branch or engine parity.',
    'sourceFreshness': {'checkedArchivedFiles': len(expected), 'changed': changed, 'missing': missing},
    'sourceInventory': inventory,
    'questGroups': len(quests), 'missions': missions, 'webTrackedQuests': len(chapters) + 1,
    'extraWebQuest': 'Oak startup/survey guidance is an explicit offline adapter, not an eighth quests.xml mission.',
    'sourceConflicts': [{'storage': 50005, 'xmlEndStage': 2, 'luaFinalStage': max(eltie_writes),
                         'resolution': 'Use actual Eltie NPC Lua stage5, not stale XML endvalue2.'}],
    'originalNpcDefinitionsMissingQuestNames': [name for name in quest_names if name not in names],
    'npcLinkBoundary': 'Missing original definitions/teams use documented campaign adapters; names/stages alone do not prove original fights or geography.',
    'chestBoundary': 'Original map hash matches the strict full-container audit. Five registered placements; Venom is owner-confirmed web binding; UID1000 remains unplaced/incomplete.',
    'wardrobeBoundary': '24 original award writers remain unverified; owner-approved all-current-Gym adapter grants132 only. Other23 are not granted.',
    'sideBranches': ['Bill mastery', 'Time Maker Coliseum milestones', 'Helix duel', 'Champion conversion', 'Casino', 'Safari'],
    'privateDataRead': False, 'gameplayChanged': False,
}
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'checkedArchivedFiles': len(expected), 'changed': changed, 'missing': missing,
                  'sourceFiles': len(inventory), 'questGroups': len(quests), 'missions': len(missions),
                  'missingOriginalQuestNpcs': report['originalNpcDefinitionsMissingQuestNames']}))
assert not changed and not missing, 'Source drift: investigate before claiming old audit evidence is current'
