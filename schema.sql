CREATE TABLE IF NOT EXISTS reg(id INTEGER PRIMARY KEY AUTOINCREMENT,nama TEXT,gamertag TEXT,wa TEXT,umur INTEGER,alasan TEXT,status TEXT DEFAULT 'pending',rank TEXT DEFAULT 'Member',synced INTEGER DEFAULT 0,ip TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
INSERT OR IGNORE INTO settings VALUES('auto','1'),('show','1'),('ann','Pastikan saat mengisi gamertag kalian sesuai dengan di MC nya!');
