import { createServer, request } from 'node:http';
import { spawn } from 'node:child_process';
const revision=process.argv[2];
if(!/^[a-f0-9]{40}$/.test(revision||'')) throw Error('Invalid revision');
const child=spawn(process.execPath,['.output/server/index.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3100',NITRO_HOST:'127.0.0.1',NITRO_PORT:'3100'},stdio:'inherit'});
let healthy=false, stopping=false;
const server=createServer(async(req,res)=>{
  if(req.url==='/__skillor_review_ready'){
    try{
      const r=await fetch('http://127.0.0.1:3100/api/v1/health',{signal:AbortSignal.timeout(2000)});
      healthy=r.ok&&(await r.json()).status==='ok';
    }catch{healthy=false}
    res.writeHead(healthy?200:503,{'content-type':'application/json','cache-control':'no-store'});
    return res.end(JSON.stringify({status:healthy?'ok':'starting',revision}));
  }
  // Request activity is logged without URL, cookies or request headers.
  console.log('Review request',new Date().toISOString(),req.method);
  // The GitHub forwarding credential belongs to the transport, never the application.
  const headers={...req.headers};
  for(const key of Object.keys(headers))if(key==='x-github-token'||key.startsWith('cf-access-')||key==='cf-authorization')delete headers[key];
  const upstream=request({hostname:'127.0.0.1',port:3100,path:req.url,method:req.method,headers},r=>{
    res.writeHead(r.statusCode||502,r.headers);r.pipe(res);
  });
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503,{'cache-control':'no-store'});res.end('Skillor review is starting');});
  req.on('aborted',()=>upstream.destroy());
  req.pipe(upstream);
});
const stop=()=>{if(stopping)return;stopping=true;server.close();child.kill();setTimeout(()=>process.exit(0),1000).unref();};
process.on('SIGTERM',stop);process.on('SIGINT',stop);
child.on('exit',()=>{if(!stopping){server.close();process.exit(1);}});
server.listen(3000,'0.0.0.0');
