'use strict';
// Package the exact unpacked runtime; schema2 never creates a standalone EXE.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
assert.equal(process.platform,'win32');
const cfg=require('../native/desktop/native-config.json'),single=cfg.schema===2,build=Number(process.env.BBTK_NATIVE_BUILD||cfg.build),commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.match(commit,/^[a-f0-9]{40}$/);assert(Number.isSafeInteger(build)&&build>0);
const out=path.resolve('native/desktop/output'),source=path.join(out,'win-unpacked'),root=path.resolve('test-results/native-fast-root'),name='app-'+build,app=path.join(root,name),zip=path.join(out,`BBTK-PC-${single?'':'Fast-'}b${build}-${commit.slice(0,12)}.zip`);
assert.equal(cfg.build,build);assert.equal(cfg.commit,commit);
if(single){assert(!fs.readdirSync(out).some(n=>/\.exe$/i.test(n)),'Separate EXE package forbidden');}
else{const report=JSON.parse(fs.readFileSync('test-results/native-desktop-package.json','utf8'));assert(report.smoke.ok&&report.smoke.packaged);}
assert(!fs.existsSync(root)&&!fs.existsSync(zip),'Use a fresh build folder');
function plain(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){assert(!e.isSymbolicLink()&&(e.isDirectory()||e.isFile()));if(e.isDirectory())plain(path.join(dir,e.name));}}
plain(source);for(const rel of ['BBTK.exe','resources/app.asar','resources.pak','icudtl.dat'])assert(fs.statSync(path.join(source,rel)).size>0);
fs.mkdirSync(root,{recursive:true});fs.cpSync(source,app,{recursive:true,errorOnExist:true,force:false});
fs.writeFileSync(path.join(app,'BBTK-FAST-APP.json'),JSON.stringify({format:'BBTK-FAST-1',build,commit})+'\n');
fs.writeFileSync(path.join(root,'BBTK-FAST.txt'),'BBTK-FAST-1\n');fs.writeFileSync(path.join(root,'current.txt'),name+'\n');
// Windows ships .NET Framework 4.x; compile a tiny native GUI-entry PE with the existing icon.
const csc=path.join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),launcher=path.join(root,'BBTK.exe');
assert(fs.existsSync(csc),'Windows .NET Framework compiler missing');
execFileSync(csc,['/nologo','/target:winexe','/optimize+','/platform:anycpu','/reference:System.Web.Extensions.dll','/reference:System.Windows.Forms.dll','/win32icon:'+path.resolve('native/desktop/build/icon.ico'),'/out:'+launcher,path.resolve('native/desktop/FastLauncher.cs')],{stdio:'inherit',timeout:60000});
assert(fs.statSync(launcher).size<1024*1024,'Launcher must not contain the packaged game');
fs.writeFileSync(path.join(root,'README-FAST-START.txt'),[
 single?'BUU BOI THAN KY - PC':'BUU BOI THAN KY - WINDOWS FAST START',
 'Giai nen toan bo ZIP vao thu muc rieng co quyen ghi. Mo BBTK.exe o thu muc ngoai.',
 'BBTK.exe o thu muc ngoai la launcher nho, mo thang game da giai nen, khong chay CMD.',
 'Khong tach rieng EXE khoi thu muc. Launcher luon mo phien ban trong current.txt.',
 'Update tu tai ZIP co chu ky, Luu va cai ban moi se giai nen mot lan sang thu muc moi.',
 'Save dung chung voi cac ban PC cu tai %APPDATA%\\BBTK-Offline. Khong xoa AppData.',
 'Ban cu duoc giu lai. Neu can khoi phuc: dong game, copy previous.txt thanh current.txt.',
 'Build '+build+' | Commit '+commit].join('\r\n')+'\r\n');
execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:FAST_ROOT,$env:FAST_ZIP,[IO.Compression.CompressionLevel]::Optimal,$false)'],{env:{...process.env,FAST_ROOT:root,FAST_ZIP:zip},stdio:'inherit',timeout:360000});
assert(!fs.existsSync(path.join(root,'START-BBTK.cmd'))&&!fs.existsSync(path.join(root,'start-fast.ps1')));
const bytes=fs.statSync(zip).size;assert(bytes>1000000&&bytes<=500000000);const sha256=crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex');
fs.writeFileSync('test-results/native-fast-package.json',JSON.stringify({format:'fast-start-v1',name:path.basename(zip),build,commit,bytes,sha256},null,2));
console.log('BBTK_FAST_PACKAGE='+JSON.stringify({build,commit,bytes,sha256}));
