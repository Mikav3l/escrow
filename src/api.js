import {validSlug} from './core.js';
const cfg=window.VAULTDROP_CONFIG||{};
const base=(cfg.supabaseUrl||'').replace(/\/$/,'');
const key=cfg.supabasePublishableKey||'';
export const demo=!base&&!key&&cfg.demo===true;
export const configured=!!base&&!!key;
const sessionKey='vaultdrop-admin-session';
let session; try{session=JSON.parse(sessionStorage.getItem(sessionKey)||'null');}catch{session=null;}
let refreshing;
const saveSession=s=>{session=s; if(s)sessionStorage.setItem(sessionKey,JSON.stringify(s));else sessionStorage.removeItem(sessionKey);};
async function request(path,{method='GET',body,token,headers={}}={}){
 const response=await fetch(base+path,{method,headers:{apikey:key,...(token?{Authorization:`Bearer ${token}`}:{ }),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 let data;try{data=await response.json();}catch{data=null;}
 if(!response.ok)throw Error(data?.message||data?.error_description||data?.error||`Request failed (${response.status})`);
 return data;
}
async function authToken(){
 if(!session)throw Error('Please sign in again.');
 if(session.expires_at*1000>Date.now()+60000)return session.access_token;
 if(!refreshing)refreshing=request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}).then(s=>{saveSession(s);return s.access_token;}).catch(e=>{saveSession(null);throw e;}).finally(()=>refreshing=null);
 return refreshing;
}
const rpc=(name,body,token)=>request('/rest/v1/rpc/'+name,{method:'POST',body,token});
const adminRequest=async(path,opts={})=>request(path,{...opts,token:await authToken()});
const fields='id,slug,client_name,project_title,price_amount,currency,payment_methods,preview_video_url,master_file_size,master_file_name,payment_status,transaction_ref,client_note,receipt_path,receipt_submitted_at,created_at';
const sampleMethods=[{name:'Commercial Bank of Ethiopia',account_name:'Demo account · not for payment',account:'1000 0000 0000 0',instructions:'Example only'},{name:'Telebirr',account_name:'Demo account',account:'0900 000 000',instructions:'Example only'}];
const demoSeed=[{id:'demo1',slug:'brand-promo-v1',client_name:'Studio North',project_title:'Brand campaign — Final edit',price_amount:18500,currency:'ETB',payment_methods:sampleMethods,preview_video_url:'/assets/preview.mp4',master_file_name:'Brand-campaign-final.mp4',master_file_size:'248 MB',payment_status:'unpaid',transaction_ref:null,client_note:null,created_at:'2026-12-05T08:00:00Z'},{id:'demo2',slug:'launch-film-demo',client_name:'Forma Collective',project_title:'Launch film',price_amount:950,currency:'USD',payment_methods:sampleMethods,preview_video_url:'/assets/preview.mp4',master_file_name:'Launch-film.mp4',master_file_size:'530 MB',payment_status:'verifying',transaction_ref:'DEMO-481029',client_note:'Sample payment reference',created_at:'2026-12-04T08:00:00Z'},{id:'demo3',slug:'social-cut-demo',client_name:'Fieldwork',project_title:'Social campaign cut',price_amount:12500,currency:'ETB',payment_methods:sampleMethods,preview_video_url:'/assets/preview.mp4',master_file_name:'Social-campaign.mp4',master_file_size:'120 MB',payment_status:'paid',transaction_ref:'DEMO-917320',client_note:null,created_at:'2026-12-03T08:00:00Z'}];
function demoRows(){const raw=localStorage.getItem('vaultdrop-demo-v1');return raw?JSON.parse(raw):structuredClone(demoSeed);}
const writeDemo=rows=>localStorage.setItem('vaultdrop-demo-v1',JSON.stringify(rows));
export const api={
 async login(email,password){if(demo)return true;const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});saveSession(s);if(!await this.isAdmin()){await this.logout();throw Error('This account is not an authorized VaultDrop admin.');}return true;},
 async isAdmin(){if(demo)return true;if(!session)return false;try{return await rpc('is_vault_admin',{},await authToken())===true;}catch{return false;}},
 async logout(){if(session&&!demo){try{await adminRequest('/auth/v1/logout',{method:'POST'});}catch{}}saveSession(null);},
 async projects(){return demo?demoRows():await adminRequest('/rest/v1/projects?select='+fields+'&order=created_at.desc');},
 async delivery(slug){if(!validSlug(slug))return null;if(demo)return demoRows().find(p=>p.slug===slug)||null;return rpc('get_delivery',{p_slug:slug});},
 async submit(slug,ref,note,file){if(!file||!file.size||file.size>5242880||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPG or WebP payment screenshot (max 5 MB).');if(!demo){const form=new FormData();form.set('slug',slug);form.set('reference',ref);form.set('note',note);form.set('receipt',file);const r=await fetch(base+'/functions/v1/submit-payment-receipt',{method:'POST',headers:{apikey:key},body:form});const data=await r.json();if(!r.ok)throw Error(data.error||'Screenshot upload failed');return data;}const rows=demoRows(),p=rows.find(x=>x.slug===slug);if(!p||p.payment_status==='paid')throw Error('Delivery already unlocked or missing.');Object.assign(p,{payment_status:'verifying',transaction_ref:ref,client_note:note,receipt_path:crypto.randomUUID(),receipt_received:true});writeDemo(rows);return p;},
 async receipt(path){if(demo)throw Error('Receipt viewing requires live storage.');if(!path||!/^[-a-f0-9]{36}\/[-a-f0-9]{36}\.(png|jpg|webp)$/.test(path))throw Error('Invalid receipt.');const r=await fetch(base+'/storage/v1/object/authenticated/payment-receipts/'+path,{headers:{apikey:key,Authorization:'Bearer '+await authToken()}});if(!r.ok)throw Error('Unable to open receipt.');return URL.createObjectURL(await r.blob());},
 async approve(id,expectedReceipt){if(demo){const rows=demoRows(),p=rows.find(x=>x.id===id);if(!p||p.payment_status!=='verifying'||!expectedReceipt||p.receipt_path!==expectedReceipt)throw Error('Delivery changed. Refresh and verify again.');p.payment_status='paid';writeDemo(rows);return;}const ok=await rpc('approve_vault_receipt',{p_id:id,p_receipt_path:expectedReceipt},await authToken());if(ok!==true)throw Error('Receipt changed or delivery is not awaiting approval. Refresh and verify again.');},
 async settings(){if(demo)return JSON.parse(localStorage.getItem('vaultdrop-demo-methods')||JSON.stringify(sampleMethods));const rows=await adminRequest('/rest/v1/vault_settings?id=eq.1&select=payment_methods');return rows[0]?.payment_methods||[];},
 async saveSettings(payment_methods){if(demo){localStorage.setItem('vaultdrop-demo-methods',JSON.stringify(payment_methods));return;}await adminRequest('/rest/v1/vault_settings?id=eq.1',{method:'PATCH',body:{payment_methods},headers:{Prefer:'return=minimal'}});},
 async create(p,master,progress){if(demo){const rows=demoRows();if(rows.some(x=>x.slug===p.slug))throw Error('That slug is already taken.');progress('master',100);rows.unshift({...p,id:crypto.randomUUID(),payment_status:'unpaid',created_at:new Date().toISOString()});writeDemo(rows);return;}
 const id=crypto.randomUUID();const ext=master.name.split('.').pop().toLowerCase();const masterPath=id+'/master.'+ext;
 // Paths are generated for the admin upload, never returned to public clients or persisted in browser state.
 
 try{await upload('masters',masterPath,master,({mp4:'video/mp4',mov:'video/quicktime',zip:'application/zip'})[ext],v=>progress('master',v));
 await adminRequest('/rest/v1/projects',{method:'POST',body:{...p,id,master_file_path:masterPath},headers:{Prefer:'return=minimal'}});
 }catch(e){/* Do not delete on ambiguous insert failure: an accepted request may have lost its response. */throw Error(`${e.message} — if upload succeeded but publishing failed, check Storage for folder ${id} before retrying.`);}
 },
 async download(slug,play=false){if(demo){const p=await this.delivery(slug);if(p?.payment_status!=='paid')throw Error('Master is locked.');return '/assets/preview.mp4';}const r=await request('/functions/v1/get-master-download',{method:'POST',body:{slug,play}});return r.url;}
};
// Native TUS client: 6 MiB chunks, byte-level progress, recover offset after transient failure.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const CHUNK=6*1024*1024;
function xhr(method,url,headers,body,onProgress){return new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open(method,url);x.timeout=120000;Object.entries(headers).forEach(([k,v])=>x.setRequestHeader(k,v));if(onProgress)x.upload.onprogress=e=>{if(e.lengthComputable)onProgress(e.loaded);};x.onload=()=>resolve({status:x.status,get:n=>x.getResponseHeader(n)});x.onerror=x.ontimeout=()=>reject(Error('Upload connection interrupted'));x.send(body);});}
const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s)));
async function upload(bucket,path,file,type,progress){
 const common=async()=>({Authorization:`Bearer ${await authToken()}`,apikey:key});
 if(file.size<=CHUNK){const r=await xhr('POST',`${base}/storage/v1/object/${bucket}/${path}`,{...await common(),'Content-Type':type,'x-upsert':'false'},file,n=>progress(Math.round(n/file.size*100)));if(r.status<200||r.status>=300)throw Error(`Upload failed (${r.status})`);progress(100);return;}
 const endpoint=cfg.storageUploadUrl||(/\.supabase\.co$/.test(base)?base.replace(/\.supabase\.co$/,'.storage.supabase.co')+'/storage/v1/upload/resumable':base+'/storage/v1/upload/resumable');
 const tus=async()=>({...await common(),'Tus-Resumable':'1.0.0'});
 const metadata=Object.entries({bucketName:bucket,objectName:path,contentType:type,cacheControl:'3600'}).map(([k,v])=>`${k} ${b64(v)}`).join(',');
 const start=await xhr('POST',endpoint,{...await tus(),'Upload-Length':String(file.size),'Upload-Metadata':metadata,'x-upsert':'false'},null);
 if(start.status!==201||!start.get('Location'))throw Error(`Could not start resumable upload (${start.status})`);
 const url=new URL(start.get('Location'),endpoint).href;
 if(new URL(url).origin!==new URL(endpoint).origin && new URL(url).origin!==new URL(base).origin)throw Error('Unexpected storage upload host');
 let offset=Number(start.get('Upload-Offset')||0),failures=0;
 while(offset<file.size){const begin=offset;try{const part=file.slice(begin,Math.min(begin+CHUNK,file.size));const r=await xhr('PATCH',url,{...await tus(),'Upload-Offset':String(begin),'Content-Type':'application/offset+octet-stream'},part,n=>progress(Math.min(99,Math.round((begin+n)/file.size*100))));if(r.status!==204)throw Error(`Upload interrupted (${r.status})`);offset=Number(r.get('Upload-Offset'));if(!Number.isFinite(offset)||offset<=begin||offset>file.size)throw Error('Invalid upload offset');failures=0;}catch(e){if(++failures>5)throw e;await wait(600*2**failures);try{const h=await xhr('HEAD',url,await tus(),null);if(h.status===200||h.status===204){const next=Number(h.get('Upload-Offset'));if(h.get('Upload-Offset')!==null&&Number.isFinite(next)&&next>=begin&&next<=file.size)offset=next;}}catch{} }}
 progress(100);
}
