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
