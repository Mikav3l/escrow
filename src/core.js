export const validSlug = s => /^[a-z0-9][a-z0-9-]{2,95}$/.test(s);
export const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,68).replace(/-$/,'');
export function makeSlug(title){const bytes=crypto.getRandomValues(new Uint8Array(12));return (slugify(title)||'delivery')+'-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');}
export const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const amount = (n,c) => `${c} ${Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
export function sizeLabel(bytes){if(bytes>=1073741824)return (bytes/1073741824).toFixed(2)+' GB';if(bytes>=1048576)return (bytes/1048576).toFixed(1)+' MB';return Math.ceil(bytes/1024)+' KB';}
export const totals = rows => rows.filter(p=>p.payment_status==='paid').reduce((r,p)=>(r[p.currency]=(r[p.currency]||0)+Number(p.price_amount),r),{});
export const safeUrl = url => {try{const u=new URL(url,globalThis.location?.origin||'http://localhost');return ['https:','http:','blob:'].includes(u.protocol)?u.href:'';}catch{return '';}};
export const methods = ['Commercial Bank of Ethiopia','Telebirr'];
