import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
export const digest=value=>createHash('sha256').update(value).digest('hex')
export const token=()=>randomBytes(32).toString('base64url')
export function openDB(dir=process.env.DATA_DIR||'.forma-data'){
 mkdirSync(dir,{recursive:true,mode:0o700})
 const db=new DatabaseSync(join(dir,'journal.sqlite'))
 db.exec(`PRAGMA busy_timeout=5000;
 PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, ai INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS codes (digest TEXT PRIMARY KEY, owner TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY,owner TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS personal_ai(session TEXT PRIMARY KEY REFERENCES sessions(digest) ON DELETE CASCADE,sealed BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS entries(owner TEXT,id TEXT,updated INTEGER NOT NULL, body TEXT NOT NULL, image TEXT, bytes BLOB,PRIMARY KEY(owner,id));
 CREATE INDEX IF NOT EXISTS fileidx ON entries(owner,image);
 CREATE TABLE IF NOT EXISTS usage(owner TEXT,day TEXT,count INTEGER,PRIMARY KEY(owner,day));`)
 return db
}
export function issue(db,owner,ai=false){
 const code=token()
 db.prepare('INSERT OR IGNORE INTO profiles VALUES(?,?)').run(owner,ai?1:0)
 db.prepare('INSERT INTO codes VALUES(?,?)').run(digest(code),owner)
 return code
}
