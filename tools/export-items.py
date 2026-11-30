"""Re-export Pokébag icon pixels from the owner's read-only original game.
Usage: python tools/export-items.py <game-folder> (requires Pillow).
Item IDs, readable labels and local gameplay metadata stay in items.json.
"""
from pathlib import Path
import json

# Reuse the same DAT/SPR decoder as the map importer, stopping before map export.
decoder = Path(__file__).with_name('export-world.py')
scope = {'__file__': str(decoder), '__name__': '__bbtk_item_export__'}
exec(compile(decoder.read_text(encoding='utf-8').split('\nconstants=')[0], str(decoder), 'exec'), scope)
target = decoder.parents[1] / 'assets/items.json'
catalog = json.loads(target.read_text(encoding='utf-8'))
for sid, item in catalog.items():
    cid = scope['ids'].get(int(sid))
    if cid is None:
        raise ValueError('Missing original item: ' + sid)
    key = scope['art'](cid)
    item['src'] = scope['uri'](scope['slots'][scope['images'][key]['slot']])
target.write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print('Exported', len(catalog), 'original item icons; source files unchanged.')
