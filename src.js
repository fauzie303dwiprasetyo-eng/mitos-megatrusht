const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json',...h}});
const enc=new TextEncoder(),ST=['pending','accepted','rejected'],RANKS=['Member','Stone','Iron','Gold','Diamond','VIP'];
const str=(v,n)=>String(v??'').replace(/[\r\n\t]+/g,' ').trim().slice(0,n);
async function sign(env,v){const k=await crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const s=await crypto.subtle.sign('HMAC',k,enc.encode(v));return btoa(String.fromCharCode(...new Uint8Array(s))).replace(/[^A-Za-z0-9]/g,'')}
async function authed(req,env){const m=(req.headers.get('cookie')||'').match(/ms=(\d+)\.([A-Za-z0-9]+)/);return !!m&&+m[1]>Date.now()&&m[2]===await sign(env,m[1])}
async function S(env){const o={};for(const r of(await env.DB.prepare('SELECT k,v FROM settings').all()).results)o[r.k]=r.v;return o}
// Kirim perintah ke console Pterodactyl. Nama sudah divalidasi (tanpa kutip/baris baru).
async function cmd(env,c){try{const r=await fetch(`${env.PTERO_URL}/api/client/servers/${env.PTERO_SERVER_ID}/command`,{method:'POST',headers:{Authorization:`Bearer ${env.PTERO_API_KEY}`,'content-type':'application/json',accept:'application/vnd.pterodactyl.v1+json'},body:JSON.stringify({command:c})});return r.status===204}catch{return false}}
const wl=(env,act,names)=>cmd(env,`kiw:whitelist ${act} "${names.join(',')}"`);
const GT=/^[A-Za-z0-9 _-]{2,20}$/;
export default{async fetch(req,env){
const u=new URL(req.url),p=u.pathname,m=req.method,b=m==='POST'?await req.json().catch(()=>({})):{};
if(p==='/api/public'){const s=await S(env);return J({ann:s.show==='1'?s.ann:''})}
if(p==='/api/register'&&m==='POST'){
 const nama=str(b.nama,60),gt=str(b.gamertag,20),wa=String(b.wa||'').replace(/\D/g,''),umur=+b.umur,alasan=str(b.alasan,500);
 if(nama.length<2||!GT.test(gt)||wa.length<8||wa.length>15||!(umur>=5&&umur<=99)||alasan.length<5)return J({error:'Data belum valid. Cek nama, gamertag (huruf/angka/spasi), nomor WA, dan umur.'},400);
 const ip=req.headers.get('cf-connecting-ip')||'';
 if((await env.DB.prepare('SELECT COUNT(*) c FROM reg WHERE ip=? AND created_at>?').bind(ip,Date.now()-36e5).first()).c>=3)return J({error:'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.'},429);
 if(await env.DB.prepare('SELECT 1 FROM reg WHERE lower(gamertag)=lower(?)').bind(gt).first())return J({error:'Gamertag ini sudah terdaftar.'},409);
 const auto=(await S(env)).auto==='1',st=auto?'accepted':'pending',ok=auto&&await wl(env,'add',[gt])?1:0;
 await env.DB.prepare('INSERT INTO reg(nama,gamertag,wa,umur,alasan,status,synced,ip,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(nama,gt,wa,umur,alasan,st,ok,ip,Date.now()).run();
 return J({status:st})}
if(p==='/api/admin/login'&&m==='POST'){
 if(!env.ADMIN_PASSWORD||b.password!==env.ADMIN_PASSWORD)return J({error:'Password salah'},401);
 const exp=Date.now()+7*864e5;return J({ok:1},200,{'set-cookie':`ms=${exp}.${await sign(env,String(exp))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`})}
if(p==='/api/admin/logout')return J({ok:1},200,{'set-cookie':'ms=; Max-Age=0; Path=/'});
if(!p.startsWith('/api/admin/'))return J({error:'Not found'},404);
if(!await authed(req,env))return J({error:'Belum login'},401);
const row=id=>env.DB.prepare('SELECT * FROM reg WHERE id=?').bind(+id).first();
if(p==='/api/admin/data')return J({items:(await env.DB.prepare('SELECT id,nama,gamertag,wa,umur,alasan,status,rank,synced,created_at FROM reg ORDER BY id DESC').all()).results,settings:await S(env),ranks:RANKS});
if(p==='/api/admin/status'){const r=await row(b.id);if(!r||!ST.includes(b.status))return J({error:'Data tidak valid'},400);
 let ok=1;if(b.status==='accepted')ok=await wl(env,'add',[r.gamertag]);else if(r.status==='accepted')ok=await wl(env,'remove',[r.gamertag]);
 await env.DB.prepare('UPDATE reg SET status=?,synced=? WHERE id=?').bind(b.status,b.status==='accepted'&&!ok?0:1,r.id).run();return J({ok:!!ok})}
if(p==='/api/admin/delete'){const r=await row(b.id);if(!r)return J({error:'Tidak ada'},404);
 const ok=r.status==='accepted'?await wl(env,'remove',[r.gamertag]):true;await env.DB.prepare('DELETE FROM reg WHERE id=?').bind(r.id).run();return J({ok})}
if(p==='/api/admin/rank'){const r=await row(b.id);if(!r||!RANKS.includes(b.rank))return J({error:'Data tidak valid'},400);
 await env.DB.prepare('UPDATE reg SET rank=? WHERE id=?').bind(b.rank,r.id).run();return J({ok:await cmd(env,`kiw:setrank "${r.gamertag}" ${b.rank}`)})} // setrank hanya berhasil kalau pemain online
if(p==='/api/admin/settings'){const q=env.DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v');
 await env.DB.batch([q.bind('auto',b.auto?'1':'0'),q.bind('show',b.show?'1':'0'),q.bind('ann',str(b.ann,500))]);return J({ok:1})}
if(p==='/api/admin/resync'){const L=(await env.DB.prepare("SELECT id,gamertag FROM reg WHERE status='accepted'").all()).results;let bad=0;
 for(let i=0;i<L.length;i+=15){const c=L.slice(i,i+15),ok=await wl(env,'add',c.map(x=>x.gamertag));if(!ok)bad+=c.length;else await env.DB.prepare(`UPDATE reg SET synced=1 WHERE id IN (${c.map(x=>+x.id).join(',')})`).run()}
 return J({total:L.length,gagal:bad})}
return J({error:'Not found'},404)}}
