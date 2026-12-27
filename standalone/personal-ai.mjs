import {createHash,hkdfSync,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {token,digest} from './db.mjs'

// A database backup contains neither the session cookie nor a usable API key.
const keyFor=sid=>hkdfSync('sha256',Buffer.from(sid,'base64url'),Buffer.alloc(0),'forma27/openrouter/session/v1',32)
function seal(sid,key){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',keyFor(sid),iv)
 const data=Buffer.concat([cipher.update(key,'utf8'),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),data])
}
function unseal(sid,bytes){
 const cipher=createDecipheriv('aes-256-gcm',keyFor(sid),bytes.subarray(0,12))
 cipher.setAuthTag(bytes.subarray(12,28))
 return Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString('utf8')
}
export function personalAI(db){
 const pending=new Map()
 const get=sid=>db.prepare('SELECT sealed FROM personal_ai WHERE session=?').get(digest(sid))
 function key(sid){
  const row=get(sid)
  return row?unseal(sid,row.sealed):null
 }
 function start(sid){
  const now=Date.now(),id=digest(sid)
  for(const [k,v] of pending)if(v.until<=now)pending.delete(k)
  if(pending.size>=500||get(sid))return {error:'Обнови статус подключения и повтори позже.'}
  const verifier=token()
  pending.set(id,{verifier,until:now+600000})
  const url=new URL('https://openrouter.ai/auth')
  url.search=new URLSearchParams({code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',key_label:'Forma 27',limit:'5',expiration:'30-days'})
  return {url:url.href}
 }
 function remove(sid){
  pending.delete(digest(sid))
  db.prepare('DELETE FROM personal_ai WHERE session=?').run(digest(sid))
  return {ok:true}
 }
 async function finish(sid,code){
  const id=digest(sid),entry=pending.get(id)
  if(!entry||entry.until<=Date.now())return {error:'Время подключения истекло. Начни заново.'}
  if(typeof code!=='string'||!code.trim()||code.length>1024||/^sk-/i.test(code.trim()))return {error:'Нужен одноразовый код с экрана OpenRouter.'}
  const fail={error:'Подключение не завершено. Проверь коды в OpenRouter и начни заново.'}
  if(entry.busy)return {error:'Запрос уже отправлен.'}
  entry.busy=true
  try{
   const r=await fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code.trim(),code_verifier:entry.verifier,code_challenge_method:'S256'})})
   if(!r.ok)return fail
   const {key}=await r.json()
   if(typeof key!=='string'||key.length<16||key.length>1024||pending.get(id)!==entry||entry.until<=Date.now())return fail
   const saved=db.prepare('INSERT OR IGNORE INTO personal_ai SELECT digest,? FROM sessions WHERE digest=? AND expires>?').run(seal(sid,key),id,Date.now())
   return saved.changes?{ok:true}:fail
  }catch{return fail}
  finally{if(pending.get(id)===entry)pending.delete(id)}
 }
 return {start,finish,remove,key,has:sid=>!!get(sid)}
}
export async function verifyKey(key){
 try{
  const r=await fetch('https://openrouter.ai/api/v1/key',{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(10000)})
  if([401,403].includes(r.status))return {error:'OpenRouter отклонил ключ. Проверь срок действия и права.'}
  if(!r.ok)return {error:'Не удалось проверить ключ в OpenRouter. Повтори позже.'}
  const {data}=await r.json()
  if(!data)return {error:'OpenRouter не подтвердил статус ключа.'}
  if(data.limit_remaining!=null&&data.limit_remaining<=0)return {error:'Исчерпан лимит ключа в OpenRouter.'}
  return {ok:true}
 }catch{return {error:'Нет ответа от OpenRouter. Проверь подключение позже.'}}
}
