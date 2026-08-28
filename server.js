import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root=process.cwd(), port=Number(process.env.PORT)||4173;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
createServer(async(req,res)=>{try{const requestPath=req.url==='/'?'index.html':req.url.split('?')[0].slice(1);const safe=normalize(requestPath).replace(/^(\.\.[/\\])+/, '');const file=join(root,safe);const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('Not found')}}).listen(port,()=>console.log(`Chuckie Egg running at http://localhost:${port}`));
