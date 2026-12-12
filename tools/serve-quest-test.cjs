/* Serve a previously completed quest test on loopback only. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {readLocalBuild}=require('./quest-test-build.cjs');
function serverFor(directory){
 const {record,web}=readLocalBuild(directory);
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
 const server=http.createServer((req,res)=>{
  const address=server.address(),host='127.0.0.1:'+address.port;
  if(req.headers.host!==host||!['GET','HEAD'].includes(req.method)){res.writeHead(403).end();return;}
  const prefix=record.route;
  if(req.url===prefix){res.writeHead(302,{Location:prefix+'index.html','Cache-Control':'no-store'}).end();return;}
  const name=req.url.startsWith(prefix)?req.url.slice(prefix.length):'';
  if(!Object.hasOwn(record.files,name)){res.writeHead(404).end();return;}
  const file=path.join(web,name);let stat;
  try{stat=fs.lstatSync(file);}catch{res.writeHead(409).end();return;}
  if(!stat.isFile()||stat.size!==record.files[name].bytes){res.writeHead(409).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':stat.size});
  if(req.method==='HEAD'){res.end();return;}
  const stream=fs.createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);
 });
 return {server,record};
}
if(require.main===module){
 const [directory,portText,...extra]=process.argv.slice(2),port=portText===undefined?0:Number(portText);
 if(!directory||extra.length||!Number.isInteger(port)||port<0||port>65535)throw Error('Usage: node tools/serve-quest-test.cjs QUEST_TEST_DIR [PORT]');
 const {server,record}=serverFor(directory);
 server.listen(port,'127.0.0.1',()=>console.log('LOCAL QUEST TEST ONLY: http://127.0.0.1:'+server.address().port+record.route+'index.html\nUse a dedicated browser profile; the same port preserves this test origin on restart. No update service.'));
}
module.exports={serverFor};
