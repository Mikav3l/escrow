import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.mp4':'video/mp4','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const isRoute=path==='/'||path==='/admin'||/^\/v\/[a-z0-9-]+\/?$/.test(path);
 const allowed=isRoute||path==='/config.js'||(/^\/(src|assets)\/[a-zA-Z0-9._/-]+$/.test(path)&&!path.split('/').includes('..'));
 const file=resolve(root,'.'+(isRoute?'/index.html':path));
 if(!allowed||!file.startsWith(root+'/'))throw Error('not found');
 const st=await stat(file); if(!st.isFile())throw Error('not found');
 const type=mime[extname(file)]||'application/octet-stream';
 const headers={'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Accept-Ranges':'bytes'};
 const bytes=await readFile(file);
 if(req.headers.range&&extname(file)==='.mp4') {const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!m){res.writeHead(416);return res.end();}const start=+m[1],end=Math.min(m[2]?+m[2]:st.size-1,st.size-1);if(start>end){res.writeHead(416);return res.end();}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${st.size}`,'Content-Length':end-start+1});return res.end(bytes.subarray(start,end+1));}
 res.writeHead(200,{...headers,'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404);res.end('Not found');}}).listen(Number(process.env.PORT)||5173,()=>console.log('VaultDrop: http://localhost:'+(process.env.PORT||5173)));
