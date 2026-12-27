import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {api} from '../standalone/api.mjs'
import {openDB,issue} from '../standalone/db.mjs'
import {weeklyReview} from '../app/weekly.mjs'
import {focusPlan} from '../app/plan-focus.mjs'
import {dailyStory} from '../app/stories.mjs'

const item={kind:'activity',sport:'Бег',id:'a',date:'2026-03-02',updated:100}
function setup(t,env={}){
 const dir=mkdtempSync(join(tmpdir(),'forma-'))
 let db=openDB(dir),handler=api(db,env)
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
 const call=(body,cookie='',id='',url='/api/log')=>handler({method:body?'POST':'GET',url,headers:{cookie,'x-forma-profile':id,'x-forma':'27','content-type':'application/json','x-chatgpt-user-id':'owner'},body})
 const login=async(code)=>{
  const r=await call({action:'login',code})
  assert.equal(r.status,200)
  assert.match(r.headers['set-cookie'],/HttpOnly; SameSite=Lax; Secure/)
  const cookie=r.headers['set-cookie'].split(';')[0]
  const id=(await call(null,cookie,'','/api/session')).data.id
  return (body,url,profile=id)=>call(body,cookie,profile,url)
 }
 return {call,login,issue:(name,ai)=>issue(db,name,ai),restart(){db.close();db=openDB(dir);handler=api(db,env)}}
}
test('Public registration, guest separation, no ambient AI access, stale tabs rejected',async t=>{
 const h=setup(t,{OPENROUTER_API_KEY:'test',PUBLIC_PROFILES:2})
 assert.equal((await h.call({action:'coach'})).status,401)
 const reg=async()=>h.call({action:'register'})
 const a=await h.login((await reg()).data.code), b=await h.login((await reg()).data.code)
 assert.equal((await reg()).status,429)
 assert.equal((await a({action:'estimate'})).status,403)
 assert.equal((await a({item})).status,200)
 assert.deepEqual((await b()).data.data,[])
 assert.equal((await b({item},undefined,'owner')).status,409)
 assert.equal((await b({action:'logout'})).status,200)
 assert.equal((await b()).status,401)
})
test('Two codes for one profile, durable restart, stale writes and private photo deletion',async t=>{
 const h=setup(t),a=await h.login(h.issue('shared')),b=await h.login(h.issue('shared')),c=await h.login(h.issue('other'))
 const r=await a({item,photo:'data:image/jpeg;base64,/9j/AA=='})
 const url='/api/log?image='+r.data.item.image
 h.restart()
 assert.equal((await b()).data.data.length,1)
 assert.equal((await b(null,url)).status,200)
 assert.equal((await c(null,url)).status,404)
 assert.equal((await a({item:{...item,updated:101,deleted:true}})).status,200)
 assert.equal((await b(null,url)).status,404)
 assert.equal((await b({item})).data.item.deleted,true)
 assert.equal((await b({item:{...item,updated:Date.now()+100000000}})).status,400)
})
test('Recovery entry syncs across same-profile sessions, survives restart, and imports separately',async t=>{
 const h=setup(t),a=await h.login(h.issue('shared')),b=await h.login(h.issue('shared')),c=await h.login(h.issue('other'))
 const recovery={kind:'recovery',method:'sauna',id:'sauna',date:'2026-03-02',updated:100,min:20,comment:'synthetic'}
 assert.equal((await a({item:{...recovery,min:0}})).status,400)
 assert.equal((await a({item:recovery,photo:'data:image/jpeg;base64,/9j/AA=='})).status,400)
 assert.deepEqual((await a({item:{...recovery,rpe:9,km:5}})).data.item,recovery)
 h.restart()
 assert.deepEqual((await b()).data.data,[recovery]);assert.deepEqual((await c()).data.data,[])
 assert.equal((await b({item:{...recovery,min:25,updated:101}})).status,200)
 assert.equal((await a()).data.data[0].min,25)
 assert.equal((await c({action:'import',rows:[recovery]})).data.added,1)
 assert.equal((await c({action:'import',rows:[recovery]})).data.added,0)
 assert.equal((await c()).data.data[0].min,20)
 assert.equal((await a({item:{id:'sauna',date:recovery.date,updated:102,deleted:true}})).status,200)
 assert.equal((await b()).data.data[0].deleted,true)
 assert.equal((await c()).data.data[0].min,20)
})
test('Import drops photos, malformed dates and duplicates, never overwrites, paginates',async t=>{
 const h=setup(t),a=await h.login(h.issue('test'))
 await a({item})
 const rows=[item,{...item,id:'x',date:'bad'},...Array.from({length:82},(_,i)=>({...item,id:'d'+i,image:'old'}))]
 assert.equal((await a({action:'import',rows})).data.added,82)
 assert.equal((await a({action:'import',rows})).data.added,0)
 const page=(await a()).data.data
 assert.equal(page.length,80)
 assert.ok(page.every(x=>!x.image))
 assert.equal((await a(null,'/api/log?after='+page.at(-1).id)).data.data.length,3)
})
test('Plan honours recovery, travel and consecutive days',()=>{
 const date='2026-12-27'
 const calc=(rows,over={})=>{const review=weeklyReview(rows,date);return focusPlan(rows,date,review,review.slots.map(x=>x.date),{gear:[],time:60,...over})}
 assert.deepEqual(calc([]).map(x=>x.minutes),[60,60,20])
 assert.deepEqual(calc([{...item,date,rpe:9}]).map(x=>x.minutes),[40,20,20])
 assert.ok(calc([],{travel:{mode:'road'}}).every(x=>x.focus===4))
 assert.equal(calc([{kind:'skill',date,skill:2,stage:5}])[1].label.toLowerCase().includes('флаж'),true)
})
test('Five curated results do not repeat as their freshness windows change',()=>{
 const seq=Array.from({length:9},(_,i)=>dailyStory(new Date(Date.UTC(2026,11,26+i)).toISOString().slice(0,10)))
 assert.equal(new Set(seq.map(x=>x.id)).size,9)
})
test('Two-step code rotation preserves the journal, revokes old codes and other sessions only after commit',async t=>{
 const h=setup(t),old=h.issue('shared'),old2=h.issue('shared'),other=h.issue('other')
 const a=await h.login(old),b=await h.login(old2),c=await h.login(other)
 await a({item})
 assert.equal((await a({action:'rotate-prepare',current:other})).status,401)
 const draft=(await a({action:'rotate-prepare',current:old})).data
 assert.equal((await h.call({action:'login',code:draft.code})).status,401)
 assert.equal((await b()).status,200)
 assert.equal((await b({action:'rotate-commit',current:old2,...draft})).status,400)
 assert.equal((await a({action:'rotate-commit',current:old,...draft,proof:'0'.repeat(64)})).status,400)
 assert.equal((await a({action:'rotate-commit',current:old,...draft,expires:Date.now()-1})).status,400)
 assert.equal((await a({action:'rotate-commit',current:old,...draft})).status,200)
 assert.equal((await b()).status,401);assert.equal((await c()).status,200)
 assert.equal((await h.call({action:'login',code:old})).status,401)
 assert.equal((await h.call({action:'login',code:old2})).status,401)
 assert.equal((await a()).data.data.length,1)
 h.restart()
 const fresh=await h.login(draft.code)
 assert.deepEqual((await fresh()).data.data,[item])
 assert.deepEqual((await c()).data.data,[])
 // Replaying the same prepared rotation cannot revoke the replacement code.
 assert.equal((await a({action:'rotate-commit',current:old,...draft})).status,401)
})
test('Personal season goals are validated, isolated, persistent and transferable',async t=>{
 const h=setup(t),a=await h.login(h.issue('goals-owner')),b=await h.login(h.issue('goals-owner')),c=await h.login(h.issue('goals-other'))
 const goal={id:'season-goals-2027',kind:'season-goals',date:'2026-12-27',deadline:'2027-12-31',updated:100,skillTargets:[3,null,null,null,null,null,null],weightTarget:null,benchKg:100,benchReps:5,daysPerWeek:3}
 assert.equal((await a({item:{...goal,benchReps:0}})).status,400)
 assert.equal((await a({item:{...goal,id:'wrong'}})).status,400)
 assert.equal((await a({item:goal})).status,200)
 assert.deepEqual((await b()).data.data,[goal])
 assert.deepEqual((await c()).data.data,[])
 h.restart();assert.deepEqual((await b()).data.data,[goal])
 assert.equal((await c({action:'import',rows:[goal]})).data.added,1)
 assert.equal((await c({action:'import',rows:[goal]})).data.added,0)
})

const statusUrl='/api/log?access=ai'
const question={action:'coach',text:'Тест',refs:[]}
test('AI status distinguishes account, key and quota without model traffic',async t=>{
 const h=setup(t),a=await h.login(h.issue('lab',true)),b=await h.login(h.issue('second'))
 assert.equal((await h.call(null,'','',statusUrl)).status,401)
 assert.equal((await a(null,statusUrl,'second')).status,409)
 assert.equal((await a(null,statusUrl)).data.state,'key')
 assert.equal((await b(null,statusUrl)).data.state,'profile')
 const limited=setup(t,{OPENROUTER_API_KEY:'synthetic',AI_LIMIT:0})
 const c=await limited.login(limited.issue('limit',true))
 assert.equal((await c(null,statusUrl)).data.state,'disabled')
})
test('Personal consent binds PKCE to one session, survives restart, never falls back to service billing',async t=>{
 const h=setup(t,{OPENROUTER_API_KEY:'service-synthetic'})
 const login=h.issue('lab',true),a=await h.login(login),b=await h.login(login)
 const requests=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  requests.push([url,options])
  if(url.endsWith('/keys'))return Response.json({key:'only-for-this-session'})
  if(url.endsWith('/key'))return Response.json({data:{label:'private'}})
  return Response.json({choices:[{message:{content:'ok'}}],usage:{cost:.01}})
 })
 const r=await a({action:'ai-connect'}),url=new URL(r.data.url)
 assert.equal(url.origin,'https://openrouter.ai')
 assert.equal(url.searchParams.get('code_challenge_method'),'S256')
 const exchange={action:'ai-exchange',code:'synthetic'}
 assert.ok((await b(exchange)).data.error)
 assert.deepEqual((await a(exchange)).data,{ok:true})
 assert.ok((await a(exchange)).data.error)
 assert.equal(requests.length,1)
 const {createHash}=await import('node:crypto')
 assert.equal(createHash('sha256').update(JSON.parse(requests[0][1].body).code_verifier).digest('base64url'),url.searchParams.get('code_challenge'))
 h.restart()
 assert.equal((await a(null,statusUrl)).data.state,'personal')
 assert.equal((await b(null,statusUrl)).data.state,'ready')
 assert.ok((await a(question)).data.error)
 assert.ok((await b({...question,usePersonal:true})).data.error)
 assert.deepEqual((await a({action:'ai-verify'})).data,{ok:true})
 for(let i=0;i<10;i++)assert.equal((await a({...question,usePersonal:true})).data.answer,'ok')
 assert.ok(requests.slice(1).every(([,opts])=>opts.headers.Authorization==='Bearer only-for-this-session'))
 assert.equal((await a(null,statusUrl)).data.state,'daily')
 assert.ok((await a({...question,usePersonal:true})).data.error)
 assert.equal(requests.length,12)
 assert.equal((await b(null,statusUrl)).data.budget.accountedUsd,0)
 assert.equal((await a({action:'ai-disconnect'})).data.ok,true)
 assert.equal((await a(null,statusUrl)).data.state,'ready')
 assert.ok((await a({...question,usePersonal:true})).data.error)
})
test('Personal AI in a normal profile cannot enable the service key. Logout clears session link',async t=>{
 const h=setup(t,{OPENROUTER_API_KEY:'service-synthetic'}),login=h.issue('tester'),a=await h.login(login)
 t.mock.method(globalThis,'fetch',async()=>Response.json({key:'only-for-this-session'}))
 await a({action:'ai-connect'})
 assert.ok((await a({action:'ai-exchange',code:'synthetic'})).data.ok)
 assert.equal((await a(null,statusUrl)).data.personal,true)
 assert.equal((await a({action:'logout'})).status,200)
 assert.equal((await a(null,statusUrl)).status,401)
 const b=await h.login(login)
 assert.equal((await b(null,statusUrl)).data.state,'profile')
 assert.equal((await b(question)).status,403)
})
test('AI verification does not consume quota. Meals support both text and photos. Provider errors are redacted',async t=>{
 const h=setup(t,{OPENROUTER_API_KEY:'synthetic',AI_LIMIT:3}),a=await h.login(h.issue('lab',true))
 const payloads=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url.endsWith('/key'))return Response.json({data:{limit_remaining:3}})
  const p=JSON.parse(options.body);payloads.push(p)
  if(!p.response_format)return Response.json({error:{message:'do not expose'}},{status:402})
  const meal={name:'Рис',items:[{name:'Рис',grams:100,p:2,f:0,c:28,kcal:120}]}
  return Response.json({choices:[{message:{content:JSON.stringify(meal)}}],usage:{cost:.01}})
 })
 assert.ok((await a({action:'ai-verify'})).data.ok)
 assert.equal((await a(null,statusUrl)).data.left,3)
 assert.equal((await a({action:'estimate',text:'Рис'})).data.kcal,120)
 assert.equal((await a({action:'estimate',photo:'data:image/jpeg;base64,/9j/AAAA'})).data.items.length,1)
 const result=await a(question)
 assert.equal(result.data.providerStatus,402)
 assert.doesNotMatch(JSON.stringify(result.data),/do not expose/)
 assert.equal(payloads[1].messages[1].content[1].type,'image_url')
 assert.ok(payloads.every(p=>p.provider.zdr&&p.provider.allow_fallbacks&&p.provider.data_collection==='deny'))
 assert.equal((await a(null,statusUrl)).data.state,'daily')
})
test('Unfinished skills drive weekly focus and previews respect readiness, including on consecutive days',async()=>{
 const {previewDays}=await import('../app/plan-focus.mjs')
 const d='2026-12-28',review=weeklyReview([],d,2),days=review.slots.map(x=>x.date)
 const p={gear:[],time:60,targets:[null,null,null,null,null,null,4],pain:[],energy:1}
 const slots=focusPlan([],d,review,days,p)
 assert.equal(slots[0].focus,5)
 assert.match(slots[0].target,/уголок/i)
 assert.equal(previewDays(slots,p,false)[0].time,20)
 assert.equal(previewDays(slots,{...p,stop:true},true)[0].exercises.length,0)
 assert.ok(previewDays(slots,p,true)[0].exercises.length>0)
 assert.equal(focusPlan([{kind:'skill',date:d,skill:6,stage:4}],d,review,days,p)[0].target,'')
 assert.equal(focusPlan([],d,review,['2027-01-02','2027-01-03'],p)[1].focus,4)
})
test('Large histories leave context space for goals, memory and weekly brief',async()=>{
 const {evidence}=await import('../app/retrieval.mjs')
 const rows=Array.from({length:20},(_,i)=>({...item,id:'r'+i,sport:'Тренировка '.repeat(60)}))
 const refs=evidence(rows,'тренировка','2026-03-03','А'.repeat(1200))
 assert.ok(refs.length>1&&refs.length<=13)
 assert.ok(JSON.stringify(refs).length<=6200)
})
