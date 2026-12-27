import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDB,issue,digest} from '../standalone/db.mjs'
import {aiPolicy,reserveAi,settleAi,budgetSummary} from '../standalone/ai-budget.mjs'
import {spawnSync} from 'node:child_process'
const now=new Date('2026-12-27T09:00:00Z')
function setup(t){const dir=mkdtempSync(join(tmpdir(),'forma-budget-')),db=openDB(dir);t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});return {dir,db}}
test('budget is reserved atomically before provider, including across profiles, and unknown cost stays reserved',t=>{
 const {db}=setup(t),env={AI_MONTHLY_USD:0.6,AI_LIMIT:3}
 const text=reserveAi(db,'a',env,{action:'coach'},now);assert.equal(text.ok,true)
 assert.equal(reserveAi(db,'b',env,{action:'estimate',photo:'synthetic'},now).ok,false)
 assert.equal(settleAi(db,text,0.02),true);assert.equal(settleAi(db,text,0),false)
 const photo=reserveAi(db,'b',env,{action:'estimate',photo:'synthetic'},now);assert.equal(photo.ok,true)
 assert.equal(settleAi(db,photo,undefined),false);assert.equal(budgetSummary(db,env,now).accountedUsd,0.52)
 assert.equal(reserveAi(db,'a',env,{action:'coach'},now).ok,false)
 assert.equal(reserveAi(db,'a',env,{action:'coach'},new Date('2027-01-01')).ok,true)
})
test('daily count, disabled policy and actual cost exceeding reserve',t=>{
 const {db}=setup(t),env={AI_MONTHLY_USD:1,AI_LIMIT:1}
 const ticket=reserveAi(db,'a',env,{action:'coach'},now);assert.equal(ticket.ok,true)
 assert.equal(settleAi(db,ticket,0.9),true)
 assert.equal(reserveAi(db,'a',env,{action:'coach'},now).ok,false)
 assert.equal(reserveAi(db,'b',env,{action:'coach'},now).ok,false)
 assert.deepEqual(aiPolicy({AI_LIMIT:0,AI_MONTHLY_USD:5}),{daily:0,monthly:5000000})
 assert.equal(reserveAi(db,'a',{AI_LIMIT:0},{action:'coach'},now).ok,false)
})
test('admin enables only existing verified profile, creates no codes or diaries, and refuses other enabled profile',t=>{
 const {db,dir}=setup(t),code=issue(db,'a'),other=issue(db,'b')
 const run=(action,value)=>spawnSync(process.execPath,['standalone/ai-profile.mjs',action,digest(value)],{env:{...process.env,DATA_DIR:dir},encoding:'utf8'})
 assert.equal(run('enable','wrong').status,2)
 const result=run('enable',code);assert.equal(result.status,0);assert.deepEqual(JSON.parse(result.stdout),{profileVerified:true,enabled:true,enabledProfiles:1})
 assert.equal(run('enable',other).status,1)
 assert.equal(db.prepare('SELECT count(*) n FROM codes').get().n,2)
 assert.equal(db.prepare('SELECT count(*) n FROM entries').get().n,0)
 assert.equal(run('disable',code).status,0)
})
test('api refuses a public profile and a zero budget, and accounts for reported model cost',async t=>{
 const {db}=setup(t)
 const {api}=await import('../standalone/api.mjs')
 const privateCode=issue(db,'ai-owner',true),publicCode=issue(db,'visitor')
 const calls=[]
 const fetchOriginal=globalThis.fetch
 globalThis.fetch=async(url,options)=>{
  calls.push({url,body:JSON.parse(options.body)})
  return {ok:true,json:async()=>({model:'openai/gpt-5.4',choices:[{message:{content:'Synthetic answer'}}],usage:{cost:0.012,total_tokens:200}})}
 }
 t.after(()=>{globalThis.fetch=fetchOriginal})
 const make=env=>{
  const handle=api(db,env)
  const call=(body,cookie='',id='',url='/api/log')=>handle({method:body?'POST':'GET',url,headers:{cookie,'x-forma-profile':id,'x-forma':'27','content-type':'application/json'},body})
  return {call,login:async(code)=>{const r=await call({action:'login',code});const cookie=r.headers['set-cookie'].split(';')[0],id=(await call(null,cookie,'','/api/session')).data.id;return body=>call(body,cookie,id)}}
 }
 const disabled=make({OPENROUTER_API_KEY:'synthetic',AI_LIMIT:0,AI_MONTHLY_USD:5})
 const dead=await disabled.login(privateCode);assert.equal((await dead()).data.ai,false);assert.equal((await dead({action:'coach',text:'test',refs:[]})).status,403)
 const enabled=make({OPENROUTER_API_KEY:'synthetic',AI_LIMIT:1,AI_MONTHLY_USD:5})
 const a=await enabled.login(privateCode),b=await enabled.login(publicCode)
 assert.equal((await b({action:'coach',text:'test',refs:[]})).status,403);assert.equal(calls.length,0)
 const r=await a({action:'coach',text:'test',refs:[]})
 assert.equal(r.data.answer,'Synthetic answer');assert.equal(r.data.usage.cost,0.012)
 assert.equal(calls.length,1);assert.equal(calls[0].body.provider.zdr,true);assert.equal(calls[0].body.provider.max_price.completion,30)
 assert.equal((await a()).data.budget.accountedUsd,0.012)
 assert.ok((await a({action:'coach',text:'test',refs:[]})).data.error);assert.equal(calls.length,1)
})
