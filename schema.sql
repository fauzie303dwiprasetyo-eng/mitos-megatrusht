CREATE TABLE IF NOT EXISTS reg(id INTEGER PRIMARY KEY AUTOINCREMENT,nama TEXT,gamertag TEXT,wa TEXT,umur INTEGER,alasan TEXT,status TEXT DEFAULT 'pending',rank TEXT DEFAULT 'Member',synced INTEGER DEFAULT 0,ip TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
INSERT OR IGNORE INTO settings VALUES('auto','1'),('show','1'),('ann','Pastikan saat mengisi gamertag kalian sesuai dengan di MC nya!');
CREATE TABLE IF NOT EXISTS chg(id INTEGER PRIMARY KEY AUTOINCREMENT,reg_id INTEGER,lama TEXT,baru TEXT,alasan TEXT,status TEXT DEFAULT 'pending',ip TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS att(ip TEXT,t INTEGER);
CREATE TABLE IF NOT EXISTS rk(reg_id INTEGER PRIMARY KEY,rank TEXT);
