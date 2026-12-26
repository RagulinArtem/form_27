import {backup} from 'node:sqlite'
import {openDB} from './db.mjs'
import {existsSync} from 'node:fs'
const dest=process.argv[2]
if(!dest||existsSync(dest)||!dest.endsWith('.sqlite'))throw Error('Provide a new private .sqlite destination outside the repository.')
process.umask(0o077)
const db=openDB()
try{await backup(db,dest)}finally{db.close()}
