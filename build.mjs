import {cp,mkdir,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist');for(const p of ['index.html','config.js','src','assets','_redirects','vercel.json'])await cp(p,'dist/'+p,{recursive:true});console.log('Static frontend in dist/. Deploy that folder only.');
