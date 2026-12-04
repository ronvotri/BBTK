/* Verified local-client evidence. Never executes original Lua. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function read(root){const e=JSON.parse(fs.readFileSync(path.join(root,'assets/local-source-036/evidence.json'),'utf8'));for(const [file,v]of Object.entries(e.files)){assert(!file.includes('..'));assert.equal(sha(Buffer.from(v.rawBase64,'base64')),v.sha256,file);}assert(e.sourceUnchanged);return e;}
function parseRegistration(source){
 // The original module is literal calls only. Comments are not activation.
 const text=source.replace(/--\[\[[\s\S]*?\]\]/g,'').replace(/--[^\n]*/g,''),programs=[],textures=[];
 for(const m of text.matchAll(/g_shaders\.create(Outfit)?Shader\(\s*"([a-z_]+)"\s*,\s*"(\/shaders\/[a-z_]+)"\s*,\s*"(\/shaders\/[a-z_]+)"\s*\)/g))programs.push({name:m[2],kind:m[1]?'outfit':'map',vertex:'OTClient/data'+m[3]+'.frag',fragment:'OTClient/data'+m[4]+'.frag'});
 for(const m of text.matchAll(/g_shaders\.addTexture\(\s*"([a-z_]+)"\s*,\s*"(\/images\/shaders\/[a-z_]+\.png)"\s*\)/g))textures.push({program:m[1],path:'OTClient/data'+m[2]});
 assert.equal(new Set(programs.map(p=>p.name)).size,programs.length,'Duplicate source program registration');
 for(const t of textures)assert(programs.some(p=>p.name===t.program),'Texture without registered source program');
 return {programs,textures};
}
function registration(root){const e=read(root),file='OTClient/modules/game_shaders/shaders.lua',text=Buffer.from(e.files[file].rawBase64,'base64').toString('utf8'),result=parseRegistration(text);
 const module=Buffer.from(e.files['OTClient/modules/game_shaders/shaders.otmod'].rawBase64,'base64').toString(),dependencies=Buffer.from(e.files['OTClient/modules/game_interface/interface.otmod'].rawBase64,'base64').toString();
 assert(/@onLoad:\s*init\(\)/.test(module));assert(/^\s*-\s*game_shaders\s*$/m.test(dependencies));
 return {...result,path:file,sha256:e.files[file].sha256,moduleOnLoad:'init',scope:'Client program registration only; not server entitlement or automatic gameplay activation.'};
}
module.exports={read,parseRegistration,registration};
