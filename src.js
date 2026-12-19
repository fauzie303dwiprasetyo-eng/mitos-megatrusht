const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json',...h}});
const enc=new TextEncoder(),ST=['pending','accepted','rejected'],RANKS=['Owner', 'Admin', 'Member', 'VIP', 'Diamond', 'Iron', 'Gold', 'Stone', 'Noob', 'End', 'Nether', 'Space', 'Fire', 'Water', 'Air', 'Twitch', 'Youtube', 'Sniper', 'Command', 'Builder', 'Legends', 'Discord', 'Helper', 'Kingdom', 'Dead', 'Hacker', 'Designer', 'Kill', 'Pixel', 'TikTok', 'Dev', 'Insta', 'Wa', 'Fb', 'Tele', 'X', 'Premium', 'Elite', 'Ultra', 'Mythic', 'Eternal', 'Titan', 'Champ', 'Emerald', 'Ruby', 'Crystal', 'Void', 'Sakura', 'Mod', 'Support', 'Media', 'Partner', 'Veteran', 'Booster', 'Bronze', 'Silver', 'Copper', 'Quartz', 'Lapis', 'Onyx', 'Topaz', 'Pearl', 'Amber', 'Jade', 'Opal', 'Garnet', 'Cobalt', 'Mithril', 'Earth', 'Wind', 'Ice', 'Thunder', 'Storm', 'Frost', 'Magma', 'Shadow', 'Light', 'Solar', 'Lunar', 'Cosmic', 'Abyss', 'Blaze', 'Knight', 'Warrior', 'Archer', 'Rogue', 'Mage', 'Wizard', 'Paladin', 'Slayer', 'Hunter', 'Ranger', 'Ninja', 'Samurai', 'Viking', 'Berserk', 'Miner', 'Farmer', 'Fisher', 'Smith', 'Brewer', 'Crafter', 'Trader', 'Tycoon', 'Baron', 'Banker', 'Mogul', 'Rich', 'Dragon', 'Phoenix', 'Griffin', 'Kraken', 'Hydra', 'Wyvern', 'Reaper', 'Phantom', 'Spirit', 'Angel', 'Demon', 'Divine', 'Trial', 'Senior', 'Manager', 'Tester', 'Event', 'Judge', 'Mentor', 'Og'];
const str=(v,n)=>String(v??'').replace(/[\r\n\t]+/g,' ').trim().slice(0,n);
async function sign(env,v){const k=await crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const s=await crypto.subtle.sign('HMAC',k,enc.encode(v));return btoa(String.fromCharCode(...new Uint8Array(s))).replace(/[^A-Za-z0-9]/g,'')}
async function authed(req,env){const m=(req.headers.get('cookie')||'').match(/ms=(\d+)\.([A-Za-z0-9]+)/);return !!m&&+m[1]>Date.now()&&m[2]===await sign(env,m[1])}
async function S(env){const o={};for(const r of(await env.DB.prepare('SELECT k,v FROM settings').all()).results)o[r.k]=r.v;return o}
// Kirim perintah ke console Pterodactyl. Nama sudah divalidasi (tanpa kutip/baris baru).
async function cmd(env,c){try{const r=await fetch(`${env.PTERO_URL}/api/client/servers/${env.PTERO_SERVER_ID}/command`,{method:'POST',headers:{Authorization:`Bearer ${env.PTERO_API_KEY}`,'content-type':'application/json',accept:'application/vnd.pterodactyl.v1+json'},body:JSON.stringify({command:c})});return r.status===204}catch{return false}}
const wl=(env,act,names)=>cmd(env,`kiw:whitelist ${act} "${names.join(',')}"`);
const GT=/^[A-Za-z0-9 _-]{2,20}$/;
// Sinkron rank: addon MitosRankSync menyimpan peta gamertag|rank dan menerapkannya saat pemain join.
const se=(env,s)=>cmd(env,`scriptevent mitos:${s}`);
// Toko rank (permanen, upgrade bayar selisih). Harga dihitung di server, bukan dari browser.
const SHOP={Stone:25000,Iron:50000,Gold:75000,Diamond:100000,VIP:150000},TIERS=Object.keys(SHOP),FREE=['Member','Noob'];
const tierOf=r=>!r||FREE.includes(r)?{i:-1,n:null}:TIERS.includes(r)?{i:TIERS.indexOf(r),n:r}:null;
const view=(o,info)=>({code:o.code,gamertag:o.gamertag,from:o.from_rank,to:o.to_rank,amount:o.amount,status:o.status,ref:o.ref,info});
const newCode=()=>'MS'+[...crypto.getRandomValues(new Uint8Array(6))].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');
// Dipakai admin (manual) sekarang, dan webhook payment gateway nanti.
async function fulfill(env,o){
 const r=await env.DB.prepare('SELECT * FROM reg WHERE id=?').bind(o.reg_id).first();if(!r)return{error:'Data pemain tidak ditemukan'};
 const cur=await rkOf(env,r.id),f=tierOf(cur&&cur.rank);
 if(!f)return{error:'Rank pemain saat ini tidak bisa diganti lewat toko'};
 if(TIERS.indexOf(o.to_rank)<=f.i)return{error:'Pemain sudah punya rank yang sama atau lebih tinggi'};
 const u=await env.DB.prepare("UPDATE orders SET status='paid',paid_at=? WHERE id=? AND status IN ('waiting','review')").bind(Date.now(),o.id).run();
 if(!u.meta.changes)return{error:'Pesanan sudah diproses'};
 await env.DB.batch([env.DB.prepare('UPDATE reg SET rank=? WHERE id=?').bind(o.to_rank,r.id),env.DB.prepare('INSERT INTO rk(reg_id,rank) VALUES(?,?) ON CONFLICT(reg_id) DO UPDATE SET rank=excluded.rank').bind(r.id,o.to_rank)]);
 return{ok:r.status!=='accepted'||await se(env,`set ${r.gamertag}|${o.to_rank}`)}}
const rkOf=(env,id)=>env.DB.prepare('SELECT rank FROM rk WHERE reg_id=?').bind(id).first();
const taken=(env,g)=>env.DB.prepare('SELECT 1 FROM reg WHERE lower(gamertag)=lower(?)').bind(g).first();
const logChg=(env,r,baru,alasan,st,ip)=>env.DB.prepare('INSERT INTO chg(reg_id,lama,baru,alasan,status,ip,created_at) VALUES(?,?,?,?,?,?,?)').bind(r.id,r.gamertag,baru,alasan,st,ip,Date.now()).run();
// Ganti nama: tambah nama baru ke whitelist dulu, baru cabut nama lama. Gagal tambah = tidak ada yang berubah.
async function doRename(env,r,baru){
 if(r.status==='accepted'){
  if(!await wl(env,'add',[baru]))return 'offline';
  const ok=await wl(env,'remove',[r.gamertag]);
  await env.DB.prepare('UPDATE reg SET gamertag=?,synced=1 WHERE id=?').bind(baru,r.id).run();
  const k=await rkOf(env,r.id);if(k){await se(env,`del ${r.gamertag}`);await se(env,`set ${baru}|${k.rank}`)}
  return ok?'ok':'old'}
 await env.DB.prepare('UPDATE reg SET gamertag=? WHERE id=?').bind(baru,r.id).run();return 'ok'}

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
if(p==='/api/rename'&&m==='POST'){
 const lama=str(b.lama,20),baru=str(b.baru,20),wa=String(b.wa||'').replace(/\D/g,''),alasan=str(b.alasan,300),ip=req.headers.get('cf-connecting-ip')||'';
 if(!GT.test(lama)||!GT.test(baru)||wa.length<8||wa.length>15||alasan.length<5)return J({error:'Data belum valid. Cek gamertag lama, gamertag baru, nomor WA, dan alasan.'},400);
 const t=Date.now();
 if((await env.DB.prepare('SELECT COUNT(*) c FROM att WHERE ip=? AND t>?').bind(ip,t-36e5).first()).c>=10)return J({error:'Terlalu banyak percobaan. Coba lagi nanti.'},429);
 await env.DB.prepare('INSERT INTO att(ip,t) VALUES(?,?)').bind(ip,t).run();
 const r=await env.DB.prepare('SELECT * FROM reg WHERE lower(gamertag)=lower(?) AND wa=?').bind(lama,wa).first();
 if(!r||r.status==='rejected')return J({error:'Gamertag lama dan nomor WA tidak cocok dengan data pendaftaran.'},404);
 if(lama.toLowerCase()===baru.toLowerCase())return J({error:'Gamertag baru sama dengan yang lama.'},400);
 if(await taken(env,baru))return J({error:'Gamertag baru sudah terdaftar.'},409);
 if(await env.DB.prepare("SELECT 1 FROM chg WHERE reg_id=? AND status='pending'").bind(r.id).first())return J({error:'Permintaan sebelumnya masih menunggu persetujuan admin.'},409);
 if((await S(env)).auto==='1'){const x=await doRename(env,r,baru);if(x==='offline')return J({error:'Server game sedang tidak bisa dihubungi. Coba lagi beberapa saat lagi.'},503);await logChg(env,r,baru,alasan,'approved',ip);return J({status:'applied'})}
 await logChg(env,r,baru,alasan,'pending',ip);return J({status:'pending'})}
if(p==='/api/shop'){const s=await S(env);return J({on:s.shop==='1',ranks:TIERS.map(n=>({n,p:SHOP[n]})),info:s.payinfo||''})}
if(p==='/api/order'&&m==='GET'){const o=await env.DB.prepare('SELECT * FROM orders WHERE code=?').bind(str(u.searchParams.get('code'),12).toUpperCase()).first();
 return o?J(view(o,(await S(env)).payinfo||'')):J({error:'Kode pesanan tidak ditemukan.'},404)}
if(p==='/api/order'&&m==='POST'){
 const s=await S(env);if(s.shop!=='1')return J({error:'Toko rank sedang ditutup.'},403);
 const gt=str(b.gamertag,20),to=String(b.rank||''),ip=req.headers.get('cf-connecting-ip')||'',t=Date.now();
 if(!GT.test(gt)||!SHOP[to])return J({error:'Data belum valid.'},400);
 if((await env.DB.prepare('SELECT COUNT(*) c FROM att WHERE ip=? AND t>?').bind(ip,t-36e5).first()).c>=20)return J({error:'Terlalu banyak percobaan. Coba lagi nanti.'},429);
 await env.DB.prepare('INSERT INTO att(ip,t) VALUES(?,?)').bind(ip,t).run();
 const r=await env.DB.prepare("SELECT * FROM reg WHERE lower(gamertag)=lower(?) AND status='accepted'").bind(gt).first();
 if(!r)return J({error:'Gamertag belum terdaftar atau belum diterima. Daftar dulu lewat formulir.'},404);
 const cur=await rkOf(env,r.id),f=tierOf(cur&&cur.rank);
 if(!f)return J({error:'Rank gamertag ini tidak bisa diubah lewat toko. Hubungi admin.'},409);
 if(TIERS.indexOf(to)<=f.i)return J({error:'Gamertag ini sudah punya rank tersebut atau yang lebih tinggi.'},409);
 await env.DB.prepare("UPDATE orders SET status='expired' WHERE status='waiting' AND created_at<?").bind(t-864e5).run();
 const open=await env.DB.prepare("SELECT * FROM orders WHERE reg_id=? AND status IN ('waiting','review')").bind(r.id).first();
 if(open&&open.to_rank===to)return J(view(open,s.payinfo||''));
 if(open&&open.status==='review')return J({error:'Masih ada pesanan yang sedang dicek admin. Tunggu sampai selesai.'},409);
 if(open)await env.DB.prepare("UPDATE orders SET status='expired' WHERE id=?").bind(open.id).run();
 const base=SHOP[to]-(f.n?SHOP[f.n]:0);
 const used=new Set((await env.DB.prepare("SELECT uniq FROM orders WHERE status IN ('waiting','review') AND amount-uniq=?").bind(base).all()).results.map(x=>x.uniq));
 const free=[...Array(99).keys()].map(x=>x+1).filter(x=>!used.has(x)),uniq=free.length?free[Math.floor(Math.random()*free.length)]:0;
 const o={code:newCode(),reg_id:r.id,gamertag:r.gamertag,from_rank:f.n,to_rank:to,amount:base+uniq,uniq,status:'waiting',ref:null};
 await env.DB.prepare('INSERT INTO orders(code,reg_id,gamertag,from_rank,to_rank,amount,uniq,status,ip,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(o.code,o.reg_id,o.gamertag,o.from_rank,o.to_rank,o.amount,o.uniq,'waiting',ip,t).run();
 return J(view(o,s.payinfo||''))}
if(p==='/api/order/confirm'&&m==='POST'){
 const ref=str(b.ref,80),o=await env.DB.prepare('SELECT * FROM orders WHERE code=?').bind(str(b.code,12).toUpperCase()).first(),info=(await S(env)).payinfo||'';
 if(!o)return J({error:'Kode pesanan tidak ditemukan.'},404);
 if(ref.length<3)return J({error:'Isi nama pengirim atau referensi pembayaran.'},400);
 if(o.status!=='waiting')return J(view(o,info));
 await env.DB.prepare("UPDATE orders SET status='review',ref=? WHERE id=? AND status='waiting'").bind(ref,o.id).run();o.status='review';o.ref=ref;return J(view(o,info))}
if(p==='/api/admin/login'&&m==='POST'){
 if(!env.ADMIN_PASSWORD||b.password!==env.ADMIN_PASSWORD)return J({error:'Password salah'},401);
 const exp=Date.now()+7*864e5;return J({ok:1},200,{'set-cookie':`ms=${exp}.${await sign(env,String(exp))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`})}
if(p==='/api/admin/logout')return J({ok:1},200,{'set-cookie':'ms=; Max-Age=0; Path=/'});
if(!p.startsWith('/api/admin/'))return J({error:'Not found'},404);
if(!await authed(req,env))return J({error:'Belum login'},401);
const row=id=>env.DB.prepare('SELECT * FROM reg WHERE id=?').bind(+id).first();
if(p==='/api/admin/data')return J({items:(await env.DB.prepare('SELECT id,nama,gamertag,wa,umur,alasan,status,rank,synced,created_at,EXISTS(SELECT 1 FROM rk WHERE reg_id=reg.id) AS rks FROM reg ORDER BY id DESC').all()).results,settings:await S(env),ranks:RANKS,orders:(await env.DB.prepare("SELECT id,code,gamertag,from_rank,to_rank,amount,status,ref,created_at FROM orders ORDER BY CASE WHEN status IN ('waiting','review') THEN 0 ELSE 1 END,id DESC LIMIT 60").all()).results,chg:(await env.DB.prepare("SELECT id,lama,baru,alasan,created_at FROM chg WHERE status='pending' ORDER BY id").all()).results});
if(p==='/api/admin/status'){const r=await row(b.id);if(!r||!ST.includes(b.status))return J({error:'Data tidak valid'},400);
 let ok=1;if(b.status==='accepted')ok=await wl(env,'add',[r.gamertag]);else if(r.status==='accepted')ok=await wl(env,'remove',[r.gamertag]);
 const k=await rkOf(env,r.id);if(k){if(b.status==='accepted')await se(env,`set ${r.gamertag}|${k.rank}`);else await se(env,`del ${r.gamertag}`)}
 await env.DB.prepare('UPDATE reg SET status=?,synced=? WHERE id=?').bind(b.status,b.status==='accepted'&&!ok?0:1,r.id).run();return J({ok:!!ok})}
if(p==='/api/admin/delete'){const r=await row(b.id);if(!r)return J({error:'Tidak ada'},404);
 if(r.status==='accepted'&&await rkOf(env,r.id))await se(env,`del ${r.gamertag}`);await env.DB.prepare('DELETE FROM rk WHERE reg_id=?').bind(r.id).run();
 const ok=r.status==='accepted'?await wl(env,'remove',[r.gamertag]):true;await env.DB.prepare('DELETE FROM reg WHERE id=?').bind(r.id).run();return J({ok})}
if(p==='/api/admin/rank'){const r=await row(b.id);if(!r||(b.rank!==''&&!RANKS.includes(b.rank)))return J({error:'Data tidak valid'},400);
 if(b.rank===''){await env.DB.prepare('DELETE FROM rk WHERE reg_id=?').bind(r.id).run();return J({ok:r.status!=='accepted'||await se(env,`del ${r.gamertag}`)})}
 await env.DB.batch([env.DB.prepare('UPDATE reg SET rank=? WHERE id=?').bind(b.rank,r.id),env.DB.prepare('INSERT INTO rk(reg_id,rank) VALUES(?,?) ON CONFLICT(reg_id) DO UPDATE SET rank=excluded.rank').bind(r.id,b.rank)]);
 return J({ok:r.status!=='accepted'||await se(env,`set ${r.gamertag}|${b.rank}`)})}
if(p==='/api/admin/rename'){const r=await row(b.id),baru=str(b.gamertag,20);
 if(!r||!GT.test(baru)||baru.toLowerCase()===r.gamertag.toLowerCase())return J({error:'Gamertag baru tidak valid atau sama dengan yang lama.'},400);
 if(await taken(env,baru))return J({error:'Gamertag baru sudah terdaftar.'},409);
 const x=await doRename(env,r,baru);if(x==='offline')return J({error:'Server game tidak bisa dihubungi. Pastikan server online.'},503);
 await logChg(env,r,baru,'Diubah oleh admin','approved','admin');return J({ok:x==='ok'})}
if(p==='/api/admin/chg'){const c=await env.DB.prepare("SELECT * FROM chg WHERE id=? AND status='pending'").bind(+b.id).first();if(!c)return J({error:'Permintaan tidak ditemukan'},404);
 const set=s=>env.DB.prepare('UPDATE chg SET status=? WHERE id=?').bind(s,c.id).run();
 if(b.action!=='approve'){await set('rejected');return J({ok:1})}
 const r=await row(c.reg_id);if(!r||r.status==='rejected'){await set('rejected');return J({error:'Data pendaftar sudah tidak ada atau ditolak'},409)}
 if(await taken(env,c.baru))return J({error:'Gamertag baru sudah dipakai orang lain'},409);
 const x=await doRename(env,r,c.baru);if(x==='offline')return J({error:'Server game tidak bisa dihubungi. Pastikan server online.'},503);
 await set('approved');return J({ok:x==='ok'})}
if(p==='/api/admin/order'){const o=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(+b.id).first();if(!o)return J({error:'Pesanan tidak ditemukan'},404);
 if(!['waiting','review'].includes(o.status))return J({error:'Pesanan sudah diproses'},409);
 if(b.action!=='approve'){await env.DB.prepare("UPDATE orders SET status='rejected' WHERE id=?").bind(o.id).run();return J({ok:1})}
 const x=await fulfill(env,o);return x.error?J({error:x.error},409):J({ok:x.ok})}
if(p==='/api/admin/settings'){const q=env.DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v');
 await env.DB.batch([q.bind('auto',b.auto?'1':'0'),q.bind('show',b.show?'1':'0'),q.bind('ann',str(b.ann,500)),q.bind('shop',b.shop?'1':'0'),q.bind('payinfo',str(b.payinfo,300))]);return J({ok:1})}
if(p==='/api/admin/resync'){const L=(await env.DB.prepare("SELECT id,gamertag FROM reg WHERE status='accepted'").all()).results;let bad=0;
 for(let i=0;i<L.length;i+=15){const c=L.slice(i,i+15),ok=await wl(env,'add',c.map(x=>x.gamertag));if(!ok)bad+=c.length;else await env.DB.prepare(`UPDATE reg SET synced=1 WHERE id IN (${c.map(x=>+x.id).join(',')})`).run()}
 const K=(await env.DB.prepare("SELECT r.gamertag g,k.rank k FROM rk k JOIN reg r ON r.id=k.reg_id WHERE r.status='accepted'").all()).results;
 let rbad=!await se(env,'reset'),buf=[];const flush=async()=>{if(buf.length&&!await se(env,'bulk '+buf.join(';')))rbad=true;buf=[]};
 for(const x of K){buf.push(x.g+'|'+x.k);if(buf.join(';').length>1200)await flush()}await flush();
 return J({total:L.length,gagal:bad,rank:K.length,rankGagal:rbad})}
return J({error:'Not found'},404)}}
