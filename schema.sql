CREATE TABLE IF NOT EXISTS reg(id INTEGER PRIMARY KEY AUTOINCREMENT,nama TEXT,gamertag TEXT,wa TEXT,umur INTEGER,alasan TEXT,status TEXT DEFAULT 'pending',rank TEXT DEFAULT 'Member',synced INTEGER DEFAULT 0,ip TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
INSERT OR IGNORE INTO settings VALUES('auto','1'),('show','1'),('ann','Pastikan saat mengisi gamertag kalian sesuai dengan di MC nya!');
CREATE TABLE IF NOT EXISTS chg(id INTEGER PRIMARY KEY AUTOINCREMENT,reg_id INTEGER,lama TEXT,baru TEXT,alasan TEXT,status TEXT DEFAULT 'pending',ip TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS att(ip TEXT,t INTEGER);
CREATE TABLE IF NOT EXISTS rk(reg_id INTEGER PRIMARY KEY,rank TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT UNIQUE,reg_id INTEGER,gamertag TEXT,from_rank TEXT,to_rank TEXT,amount INTEGER,uniq INTEGER,status TEXT DEFAULT 'waiting',ref TEXT,method TEXT DEFAULT 'manual',gateway_ref TEXT,ip TEXT,created_at INTEGER,paid_at INTEGER);
INSERT OR IGNORE INTO settings VALUES('shop','0'),('payinfo','');
