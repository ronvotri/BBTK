'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{appSource,audioPack,validateAudio}=require('../tools/verify-build21-public-audio.cjs');
test('release guard decodes exact escaped bootstrap and rejects optional Pokemon audio',()=>{
 const p={designCount:33,cryByDex:{},assets:{'step-1':{gain:.4},'design-impact':{}},routes:{hit:['design-impact']}};
 for(let i=0;i<47;i++)p.assets['asset-'+i]={base64:'T2dnUw=='};
 const source='const other="quotes; \\\\n";\nconst BBTK_AUDIO_PACK='+JSON.stringify(p)+';\nconst ending="ok";';
 const html='<script>const app=document.createElement(\'script\');app.textContent='+JSON.stringify(source)+';document.body.append(app);</script>';
 a.equal(appSource(html),source);a.deepEqual(audioPack(html),p);validateAudio(audioPack(html));
 a.throws(()=>validateAudio({...p,cryByDex:{25:'cry-25'}}));a.throws(()=>validateAudio({...p,assets:{...p.assets,'cry-25':{}}}));a.throws(()=>appSource(html+html));
});
