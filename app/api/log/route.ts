import {ownerFor} from '../../identity.mjs'
import {enabled,answer} from '../../coach-server'
import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../../chatgpt-auth'
export const dynamic="force-dynamic"
const json=(v:any,status=200)=>Response.json(v,{status,headers:{'cache-control':'private,no-store'}})
const idOk=(v:any)=>typeof v==='string' && /^[a-z0-9_-]{1,64}$/i.test(v)
const key=(uid:string,id:string)=>encodeURIComponent(uid)+'/'+id
export async function GET(req:Request){
 const who=await getChatGPTUser()
 if(!who)return json({error:'Войдите в профиль'},401)
 const uid=ownerFor(who,(env as any).FORMA_SHARED)
 if(!uid)return json({},403)
 const p=new URL(req.url).searchParams,id=p.get('image')
 if(idOk(id)){const file=await env.BUCKET!.get(key(uid,id!));return file?new Response(file.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}}):json({},404)}
 const result=await env.DB!.prepare('SELECT body FROM records WHERE owner=? AND id>? ORDER BY id LIMIT 80').bind(uid,p.get('after')||'').all<{body:string}>()
 return json({data:result.results.map(x=>JSON.parse(x.body)),ai:enabled()})
}
export async function POST(req:Request){
 const who=await getChatGPTUser()
 if(!who)return json({},401)
 const uid=ownerFor(who,(env as any).FORMA_SHARED)
 if(!uid)return json({},403)
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('x-forma')!=='27')return json({},403)
 const o=await req.json() as any
 const photo=o?.photo
 if(photo&&(!/^data:image\/jpeg;base64,\/9j\//.test(photo)||photo.length>1600000))return json({error:'Недопустимое фото'},400)
 if(o.action==='coach'||o.action==='estimate')return json(await answer(o))
 if(o.action==='init'){
 const seed=JSON.parse((env as any).FORMA_START||'{}')
 if(seed.bench&&((env as any).FORMA_SHARED||who.email.toLowerCase()===seed.email)){
 const b={...seed.bench,updated:1}
 await env.DB!.prepare('INSERT OR IGNORE INTO records(owner,id,updated,body) VALUES(?,?,?,?)').bind(uid,b.id,1,JSON.stringify(b)).run()
 }
 return json({ok:true})
 }
 const a=o.item
 if(!idOk(a?.id)||!Number.isSafeInteger(a.updated)||a.updated<=0||a.updated>Date.now()+86400000||JSON.stringify(a).length>24000)return json({},400)
 const prev=await env.DB!.prepare('SELECT updated,body FROM records WHERE owner=? AND id=?').bind(uid,a.id).first<{updated:number,body:string}>()
 if(prev&&prev.updated>=a.updated)return json({item:JSON.parse(prev.body)})
 if(photo&&!a.deleted){a.image=a.id+'_'+a.updated;await env.BUCKET!.put(key(uid,a.image),Uint8Array.from(atob(photo.split(',')[1]),x=>x.charCodeAt(0)))}
 else if(a.deleted)delete a.image
 else if(a.image&&a.image!==(prev&&JSON.parse(prev.body).image))return json({},400)
 await env.DB!.prepare('INSERT INTO records(owner,id,updated,body) VALUES(?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET updated=excluded.updated,body=excluded.body WHERE excluded.updated>records.updated').bind(uid,a.id,a.updated,JSON.stringify(a)).run()
 const old=prev&&JSON.parse(prev.body).image
 if(old&&old!==a.image)await env.BUCKET!.delete(key(uid,old))
 return json({item:a})
}
