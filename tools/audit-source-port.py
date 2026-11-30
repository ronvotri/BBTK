"""Inventory source inputs; a copied script or greeting is not gameplay parity."""
from pathlib import Path
import collections,hashlib,json,sys
root=Path(__file__).resolve().parents[1];source=Path(sys.argv[1])
patterns={'npcScripts':'data/npc/scripts/*.lua','actionScripts':'data/actions/scripts/**/*.lua','creatureScripts':'data/creaturescripts/scripts/**/*.lua','movementScripts':'data/movements/scripts/**/*.lua','monsterDefinitions':'data/monster/**/*.xml'}
inventory={}
for group,pattern in patterns.items():
    files=sorted(source.glob(pattern));inventory[group]={'count':len(files),'files':[{'path':p.relative_to(source).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in files]}
greetings=json.loads((root/'docs/generated/npc-compatibility.json').read_text(encoding='utf8'))['results']
field=json.loads((root/'assets/field-actions.json').read_text(encoding='utf8'))
report={'scope':'Inventory only. File presence and greeting checks do not certify every game branch.','sourceInventory':inventory,'mapImport':json.loads((root/'docs/generated/world-import.json').read_text(encoding='utf8')),'npcGreetingChecks':{'total':len(greetings),'passed':sum(bool(r['ok']) for r in greetings),'failed':[r['script'] for r in greetings if not r['ok']]},'webRuntime':{'species':151,'animations':['Idle','Walk','Attack','Shoot','Hurt'],'activeSlots':6,'maxMoves':10,'fieldObjects':len(field['targets']),'fieldAbilities':['Cut','Rock Smash'],'homeUseStairs':field['stairs']},'unported':['Every original Lua action/movement/creature callback','Surf, Fly, Dig, Headbutt, Ride and their transitions/forms','All 564 monster definitions, variants and species-specific combat behavior','All NPC branches and original shop/service items','Elite Four and Athena missing NPC links in original source']}
out=root/'docs/generated/source-port.json';out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print({k:v['count'] for k,v in inventory.items()})
