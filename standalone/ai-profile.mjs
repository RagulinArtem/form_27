// Private service console: exact digest of an existing owner-provided code.
// Does not read diary entries, create credentials, or enable unrelated profiles.
import {openDB} from './db.mjs'
const [action,codeDigest]=process.argv.slice(2)
if(!['status','enable','disable'].includes(action)||!(/^[a-f0-9]{64}$/.test(codeDigest||'')))throw Error('ai-profile status|enable|disable CODE_DIGEST')
const db=openDB()
try{
 const query=db.prepare('SELECT p.id,p.ai FROM codes c JOIN profiles p ON p.id=c.owner WHERE c.digest=?')
 const row=query.get(codeDigest)
 const count=()=>db.prepare('SELECT count(*) n FROM profiles WHERE ai=1').get().n
 if(!row){console.log(JSON.stringify({profileVerified:false}));process.exitCode=2}
 else if(action==='status'){console.log(JSON.stringify({profileVerified:true,enabled:row.ai===1,enabledProfiles:count()}))}
 else{
  db.exec('BEGIN IMMEDIATE')
  try{
   if(query.get(codeDigest)?.id!==row.id)throw Error('Profile no longer verified')
   const others=db.prepare('SELECT count(*) n FROM profiles WHERE ai=1 AND id<>?').get(row.id).n
   if(action==='enable'&&others>0)throw Error('Other AI profile already enabled; no change')
   db.prepare('UPDATE profiles SET ai=? WHERE id=?').run(action==='enable'?1:0,row.id)
   db.exec('COMMIT');console.log(JSON.stringify({profileVerified:true,enabled:action==='enable',enabledProfiles:count()}))
  }catch(error){db.exec('ROLLBACK');throw error}
 }
}finally{db.close()}
