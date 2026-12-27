import {personalAI,verifyKey} from './personal-ai.mjs'
import {issue} from './db.mjs'
import {aiPolicy,reserveAi,settleAi,budgetSummary} from './ai-budget.mjs'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {transfer} from './transfer.mjs'
import {token,digest} from './db.mjs'
import {makeCoach} from '../app/coach-core.ts'
import {isRecoveryRecord,recoveryRecord} from '../app/recovery.mjs'
import {seasonGoalRecord,goalId} from '../app/season-goals.mjs'
const idOk=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s)
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const jpeg=s=>typeof s==='string'&&s.length<=1600000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(s)
const ttl=30*86400
const rotationTTL=10*60*1000
const codeOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s)
const proofFor=(sid,owner,code,expires)=>createHmac('sha256',sid).update(JSON.stringify([owner,code,expires,'rotate-27-v1'])).digest('hex')
const proofOk=(a,b)=>typeof a==='string'&&/^[0-9a-f]{64}$/.test(a)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
export function api(db,env={}){
 const coach=makeCoach(env),personal=personalAI(db)
 const secure=env.LOCAL_HTTP!=='1',name=secure?'__Host-f27':'dev-f27'
 const cookie=(v,t)=>name+'='+v+'; Path=/; Max-Age='+t+'; HttpOnly; SameSite=Lax'+(secure?'; Secure':'')
 return async function handle({method,url,headers,body={}}){
  const u=new URL(url,'https://local.invalid')
  const respond=(data,status=200,extra={})=>({status,headers:{'content-type':'application/json','cache-control':'private,no-store',...extra},data})
  const fail=(status)=>respond({error:'Запрос не выполнен'},status)
  const raw=(headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
  const session=raw&&db.prepare('SELECT owner,ai FROM sessions JOIN profiles ON owner=id WHERE digest=? AND expires>?').get(digest(raw),Date.now())
  const owner=session?.owner
  if(method==='GET'&&u.pathname==='/api/session')return respond({id:owner||''})
  if(u.pathname!=='/api/log')return fail(404)
  if(method==='POST'){
   if(!headers['content-type']?.startsWith('application/json')||headers['x-forma']!=='27'||!body||typeof body!=='object')return fail(400)
   if(body.action==='register'){
    if(owner)return fail(409)
    const limit=Number(env.PUBLIC_PROFILES??50)
    if(!Number.isSafeInteger(limit)||db.prepare('SELECT count(*) n FROM profiles').get().n>=limit)return fail(429)
    const code=issue(db,'p_'+token(),false)
    return respond({code})
   }
   if(body.action==='login'){
    if(typeof body.code!=='string'||body.code.length!==43)return fail(401)
    const account=db.prepare('SELECT owner FROM codes WHERE digest=?').get(digest(body.code))
    if(!account)return fail(401)
    const sid=token()
    db.prepare('DELETE FROM sessions WHERE expires<=? OR digest=?').run(Date.now(),digest(raw||''))
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(sid),account.owner,Date.now()+ttl*1000)
    return respond({ok:true},200,{'set-cookie':cookie(sid,ttl)})
   }
  }
  if(!owner)return fail(401)
  const imageId=u.searchParams.get('image')
  if(method==='GET'&&imageId){
   if(!/^[a-zA-Z0-9_-]{1,88}$/.test(imageId))return fail(400)
   const file=db.prepare('SELECT bytes FROM entries WHERE owner=? AND image=?').get(owner,imageId)
   return file?.bytes?respond(file.bytes,200,{'content-type':'image/jpeg'}):fail(404)
  }
  // Reject writes from a stale tab after an account switch on another tab.
  if(headers['x-forma-profile']!==owner)return fail(409)
  const policy=aiPolicy(env),ai=Boolean(session.ai&&coach.enabled()&&policy.daily>0&&policy.monthly>0)
  if(method==='GET'&&u.searchParams.get('access')==='ai'){
   if(personal.has(raw)){
    const used=db.prepare('SELECT count FROM usage WHERE owner=? AND day=?').get(':personal:'+owner,new Date().toISOString().slice(0,10))?.count||0
    return respond({canLink:true,personal:true,state:used>=10?'daily':'personal',ai:used<10,left:Math.max(0,10-used),daily:10})
   }
   if(!session.ai)return respond({canLink:true,state:'profile',ai:false})
   const now=new Date(),day=now.toISOString().slice(0,10)
   const used=db.prepare('SELECT count FROM usage WHERE owner=? AND day=?').get(owner,day)?.count||0
   const budget=budgetSummary(db,env,now),left=Math.max(0,policy.daily-used)
   const state=!policy.daily||!policy.monthly?'disabled':!coach.enabled()?'key':!left?'daily':budget.remainingUsd<.2?'month':'ready'
   return respond({canLink:true,state,ai:state==='ready',left,daily:policy.daily,budget})
  }
  if(method==='GET'){
   const after=u.searchParams.get('after')||''
   if(after&&!idOk(after))return fail(400)
   const rows=db.prepare('SELECT body FROM entries WHERE owner=? AND id>? ORDER BY id LIMIT 80').all(owner,after)
   return respond({data:rows.map(x=>JSON.parse(x.body)),ai,...(session.ai?{budget:budgetSummary(db,env)}:{})})
  }
  if(method!=='POST')return fail(405)
  if(body.action==='ai-connect')return respond(personal.start(raw))
  if(body.action==='ai-exchange')return respond(await personal.finish(raw,body.code))
  if(body.action==='ai-disconnect')return respond(personal.remove(raw))
  if(body.action==='ai-verify'){
   const key=personal.key(raw)||(ai&&env.OPENROUTER_API_KEY?.trim())
   if(!key)return fail(403)
   return respond(await verifyKey(key))
  }
  if(body.action==='logout'){
   db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(raw))
   return respond({ok:true},200,{'set-cookie':cookie('',0)})
  }
  if(['rotate-prepare','rotate-commit'].includes(body.action)){
   const current=body.current
   const old=codeOk(current)&&db.prepare('SELECT owner FROM codes WHERE digest=?').get(digest(current))
   if(old?.owner!==owner)return fail(401)
   if(body.action==='rotate-prepare'){
    // A prepared code does not grant access until explicitly committed.
    const code=token(),expires=Date.now()+rotationTTL,proof=proofFor(raw,owner,code,expires)
    return respond({code,expires,proof})
   }
   const {code,expires,proof}=body
   if(!codeOk(code)||code===current||!Number.isSafeInteger(expires)||expires<=Date.now()||expires>Date.now()+rotationTTL||!proofOk(proof,proofFor(raw,owner,code,expires)))return fail(400)
   db.exec('BEGIN IMMEDIATE')
   try{
    // Reject a concurrent change, including rotation from another device.
    if(db.prepare('SELECT owner FROM codes WHERE digest=?').get(digest(current))?.owner!==owner||db.prepare('SELECT owner FROM sessions WHERE digest=? AND expires>?').get(digest(raw),Date.now())?.owner!==owner){db.exec('ROLLBACK');return fail(409)}
    if(db.prepare('SELECT 1 FROM codes WHERE digest=?').get(digest(code))){db.exec('ROLLBACK');return fail(409)}
    db.prepare('DELETE FROM codes WHERE owner=?').run(owner)
    db.prepare('INSERT INTO codes VALUES(?,?)').run(digest(code),owner)
    db.prepare('DELETE FROM sessions WHERE owner=? AND digest<>?').run(owner,digest(raw))
    db.exec('COMMIT')
   }catch(error){db.exec('ROLLBACK');throw error}
   return respond({ok:true})
  }
  if(body.action==='init')return respond({ok:true})
  if(body.action==='import'){
   if(!Array.isArray(body.rows)||body.rows.length>200)return fail(400)
   const records=transfer(body.rows)
   if(!session.ai){
    const quota=db.prepare('SELECT count(*) n,coalesce(sum(length(body)),0) size FROM entries WHERE owner=?').get(owner)
    if(quota.n+records.length>4000||quota.size+JSON.stringify(records).length>2000000)return fail(413)
   }
   const insert=db.prepare('INSERT OR IGNORE INTO entries(owner,id,updated,body) VALUES(?,?,?,?)')
   let added=0
   db.exec('BEGIN IMMEDIATE')
   try{
    for(const row of records){
     const updated=Date.now()
     added+=insert.run(owner,row.id,updated,JSON.stringify({...row,updated})).changes
    }
    db.exec('COMMIT')
   }catch(error){db.exec('ROLLBACK');throw error}
   return respond({added})
  }
  const {item,photo}=body
  if(photo&&!jpeg(photo))return fail(400)
  if(['coach','estimate'].includes(body.action)){
   // Never silently switch payers after a change in another tab.
   if(personal.has(raw)!==(body.usePersonal===true))return respond({error:'Изменилось подключение ИИ. Проверь статус и повтори запрос.'})
   if(body.usePersonal===true){
    const charged=db.prepare('INSERT INTO usage VALUES(?,?,1) ON CONFLICT(owner,day) DO UPDATE SET count=count+1 WHERE count<10').run(':personal:'+owner,new Date().toISOString().slice(0,10))
    if(!charged.changes)return respond({error:'Дневной лимит личного подключения исчерпан.'})
    return respond(await makeCoach({OPENROUTER_API_KEY:personal.key(raw)}).answer(body))
   }
   if(!ai)return fail(403)
   const ticket=reserveAi(db,owner,env,body)
   if(!ticket.ok)return respond({error:ticket.reason})
   const result=await coach.answer(body)
   settleAi(db,ticket,result?.usage?.cost)
   return respond(result)
  }
  if(!idOk(item?.id)||!dateOk(item.date)||!Number.isSafeInteger(item.updated)||item.updated<1||item.updated>Date.now()+86400000||JSON.stringify(item).length>24000||'photo' in item||'pending' in item)return fail(400)
  if(item.kind==='recovery'&&!item.deleted&&(!isRecoveryRecord(item)||photo||item.image))return fail(400)
  let validatedGoal=null
  if(item.kind==='season-goals'&&!item.deleted){try{if(item.id!==goalId||photo||item.image)return fail(400);validatedGoal=seasonGoalRecord(item,item.date)}catch{return fail(400)}}
  const old=db.prepare('SELECT body,updated,image FROM entries WHERE owner=? AND id=?').get(owner,item.id)
  if(old&&old.updated>=item.updated)return respond({item:JSON.parse(old.body)})
  const entry=item.deleted?{id:item.id,date:item.date,updated:item.updated,deleted:true}:item.kind==='recovery'?{id:item.id,updated:item.updated,...recoveryRecord(item)}:validatedGoal?{...validatedGoal,updated:item.updated}:{...item}
  if(!item.deleted&&photo)entry.image=item.id+'_'+item.updated
  else if(entry.image&&entry.image!==old?.image)return fail(400)
  if(!session.ai&&!entry.deleted){
   const quota=db.prepare('SELECT count(*) n,coalesce(sum(length(body)),0) size FROM entries WHERE owner=? AND id<>?').get(owner,item.id)
   if(quota.n>=4000||quota.size+JSON.stringify(entry).length>2000000)return fail(413)
  }
  if(photo&&!entry.deleted&&!session.ai){
   const used=db.prepare('SELECT coalesce(sum(length(bytes)),0) n FROM entries WHERE owner=? AND id<>?').get(owner,item.id).n
   if(used+photo.length*.75>5000000)return fail(413)
  }
  const bytes=photo&&!entry.deleted?Buffer.from(photo.split(',')[1],'base64'):null
  db.prepare(`INSERT INTO entries VALUES (?,?,?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET
   updated=excluded.updated,body=excluded.body,image=excluded.image,
   bytes=CASE WHEN excluded.image=entries.image THEN entries.bytes ELSE excluded.bytes END
   WHERE excluded.updated>entries.updated`).run(owner,entry.id,entry.updated,JSON.stringify(entry),entry.image||null,bytes)
  return respond({item:entry})
 }
}
