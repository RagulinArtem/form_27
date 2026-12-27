// One-time provisioning via the hosting service's authenticated settings.
// A digest of an existing code is sufficient; never log it or read entries.
export function activateFromSettings(db,env,now=Date.now()){
 const codeDigest=env.AI_ACTIVATE_CODE_DIGEST,until=Number(env.AI_ACTIVATE_UNTIL)
 if(!codeDigest)return null
 if(env.AI_LIMIT!=='0'||!/^[a-f0-9]{64}$/.test(codeDigest)||!Number.isSafeInteger(until)||until<=now||until>now+3600000)return {activated:false,reason:'invalid-or-expired'}
 db.exec('BEGIN IMMEDIATE')
 try{
  const row=db.prepare('SELECT p.id,p.ai FROM codes c JOIN profiles p ON p.id=c.owner WHERE c.digest=?').get(codeDigest)
  const others=row&&db.prepare('SELECT count(*) n FROM profiles WHERE ai=1 AND id<>?').get(row.id).n
  if(!row||others){db.exec('ROLLBACK');return {activated:false,reason:'profile-not-verified-or-other-enabled'}}
  db.prepare('UPDATE profiles SET ai=1 WHERE id=?').run(row.id)
  db.exec('COMMIT');return {activated:true,enabledProfiles:1}
 }catch{db.exec('ROLLBACK');return {activated:false,reason:'database-error'}}
}
