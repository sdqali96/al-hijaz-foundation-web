import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {localDb} from './local-db.mjs';
execFileSync('bash',['scripts/build.sh'],{stdio:'inherit'});
const worker=(await import('../dist/server/index.js')).default;
const idx=process.argv.indexOf('--port');const port=Number(process.env.PORT|| (idx>=0?process.argv[idx+1]:3000));
const {env}=localDb();
createServer(async(req,res)=>{
 try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=chunks.length?Buffer.concat(chunks):undefined;const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(body?{body,duplex:'half'}:{})});const response=await worker.fetch(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(e){console.error(e);res.writeHead(500);res.end('Preview error')}
}).listen(port,'0.0.0.0',()=>console.log('Local preview listening on '+port));
