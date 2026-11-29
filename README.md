# Mitos Megatrush SMP — Website + Admin + Auto Whitelist

GitHub (kode) → GitHub Actions → Cloudflare Workers + D1 (gratis).
Website mengirim `kiw:whitelist add/remove` ke console Pterodactyl (RaeHost). Addon KiwEssentials tidak diubah.

## Setup sekali saja
1. **Buat repo GitHub (Private)** lalu upload seluruh isi folder ini (termasuk folder `.github`).
2. **Database:** di komputer lu jalankan `npm i -g wrangler`, `wrangler login`, lalu `wrangler d1 create mitos-db`. Salin `database_id` ke `wrangler.toml` dan commit.
3. **Isi `wrangler.toml`:** `PTERO_URL` (alamat panel RaeHost) dan `PTERO_SERVER_ID` (Settings → Debug Information di panel).
4. **Token Cloudflare untuk GitHub:** Cloudflare → My Profile → API Tokens → Create Token → template "Edit Cloudflare Workers", pastikan ada izin D1 Edit. Di GitHub: repo → Settings → Secrets and variables → Actions, tambahkan:
   - `CLOUDFLARE_API_TOKEN` = token tadi
   - `CLOUDFLARE_ACCOUNT_ID` = Account ID (ada di dashboard Cloudflare)
5. **Deploy pertama:** buka tab Actions di repo → "Deploy ke Cloudflare" → Run workflow. Tunggu hijau.
6. **Isi 3 secret Worker** (Cloudflare → Workers & Pages → mitos-megatrush → Settings → Variables and Secrets, tipe Secret):
   - `PTERO_API_KEY` = Client API key dari RaeHost (Account → API Credentials)
   - `ADMIN_PASSWORD` = password panjang untuk /admin.html
   - `SESSION_SECRET` = teks acak panjang
   Secret ini tetap aman dan tidak terhapus saat deploy berikutnya.
7. Aktifkan whitelist addon sekali: `kiw:whitelist on` di console.

Setelah itu, setiap push ke branch `main` otomatis ter-deploy. Website tampil di alamat `*.workers.dev`, domain sendiri bisa dipasang dari dashboard Cloudflare.

## Jangan pernah commit
API key Pterodactyl, `ADMIN_PASSWORD`, `SESSION_SECRET`, token Cloudflare. Kalau sempat ter-commit, hapus/ganti di sumbernya (key lama dianggap bocor).

## Cara kerja
- Toggle **Auto-terima** di admin: ON → pendaftar langsung Diterima + whitelist. OFF → Pending sampai admin klik Terima.
- Tolak/Hapus pendaftar yang sudah Diterima → dicabut dari whitelist (pemain online di-kick oleh addon).
- Tanda `!` = perintah belum sampai ke server (mis. server mati). Klik **Sinkronkan whitelist**.
- Rank tersimpan di website; `kiw:setrank` hanya berhasil jika pemain sedang online.
- Pemain yang di-whitelist langsung dari dalam game tidak otomatis muncul di website.
