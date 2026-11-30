"""Read original effect frames. Lua effect IDs are zero-based; DAT IDs start at 1."""
from pathlib import Path
import json
decoder=Path(__file__).with_name('export-world.py')
scope={'__file__':str(decoder),'__name__':'__catch_export__'}
exec(compile(decoder.read_text(encoding='utf-8').split('\nconstants=')[0],str(decoder),'exec'),scope)
Image=scope['Image'];result={}
for name,server_id in [('success',3),('failure',4),('successTrainer',195),('failureTrainer',196),('greatSuccess',15),('greatFailure',16),('superSuccess',9),('superFailure',10),('ultraSuccess',12),('ultraFailure',13)]:
    t=scope['things'][2][server_id+1];w,h=t['w'],t['h']
    sheet=Image.new('RGBA',(w*32*t['frames'],h*32))
    for frame in range(t['frames']):
        for layer in range(t['layers']):
            for sy in range(h):
                for sx in range(w):
                    index=((((frame*t['pz'])*t['py'])*t['px']*t['layers']+layer)*h+sy)*w+sx
                    sheet.alpha_composite(scope['sprite'](t['sprites'][index]),(frame*w*32+(w-sx-1)*32,(h-sy-1)*32))
    result[name]={'serverId':server_id,'clientId':server_id+1,'w':w*32,'h':h*32,'frames':t['frames'],'src':scope['uri'](sheet)}
(decoder.parents[1]/'assets/catch-effects.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')
print({k:{a:b for a,b in v.items() if a!='src'} for k,v in result.items()})
