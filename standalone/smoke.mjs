// Run only against an isolated temporary database. No real diary, keys or hosting calls.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {openDB,issue} from './db.mjs'
const root=mkdtempSync(join(tmpdir(),'forma-release-'))
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening')
const port=probe.address().port;await new Promise(r=>probe.close(r));const host=`http://127.0.0.1:${port}`
const db=openDB(root),codes=[issue(db,'synthetic-owner'),issue(db,'synthetic-owner'),issue(db,'synthetic-other')];db.close()
let child
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function start(){
 child=spawn(process.execPath,['standalone/server.mjs'],{env:{PATH:process.env.PATH||'',PORT:String(port),LOCAL_HTTP:'1',DATA_DIR:root,PUBLIC_PROFILES:'3',NODE_ENV:'test',OPENROUTER_API_KEY:''},stdio:['ignore','ignore','pipe']})
 for(let i=0;i<60;i++){
  if(child.exitCode!==null)throw Error('HTTP smoke server exited')
  try{const r=await fetch(host+'/healthz');if(r.ok){assert.deepEqual((await r.json()).commit,JSON.parse(readFileSync('out/version.json')).commit);return}}catch(e){if(e instanceof assert.AssertionError)throw e}
  await delay(100)
 }
 throw Error('HTTP smoke server did not start')
}
async function stop(){if(child&&child.exitCode===null){child.kill('SIGTERM');await once(child,'exit')}child=null}
const post=(body,headers={})=>fetch(host+'/api/log',{method:'POST',headers:{'content-type':'application/json','x-forma':'27',...headers},body:JSON.stringify(body)})
async function login(code){
 const r=await post({action:'login',code});assert.equal(r.status,200)
 const cookie=r.headers.get('set-cookie').split(';')[0],{id}=await (await fetch(host+'/api/session',{headers:{cookie}})).json()
 return {id,header:{cookie,'x-forma-profile':id},get(path='/api/log'){return fetch(host+path,{headers:this.header})},post(body,extra={}){return post(body,{...this.header,...extra})}}
}
try{
 await start()
 const html=await (await fetch(host+'/')).text();assert.match(html,/manifest.webmanifest/)
 const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].map(x=>x[1]);assert.ok(assets.length>=2)
 for(const a of assets)assert.equal((await fetch(host+a)).status,200)
 const mres=await fetch(host+'/manifest.webmanifest');assert.match(mres.headers.get('content-type'),/manifest/);const m=await mres.json();assert.equal(m.display,'standalone');assert.equal(m.start_url,'/')
 for(const n of [192,512]){
  const icon=m.icons.find(x=>x.sizes===`${n}x${n}`);assert.ok(icon)
  const bytes=Buffer.from(await (await fetch(host+icon.src)).arrayBuffer());assert.equal(bytes.readUInt32BE(16),n);assert.equal(bytes.readUInt32BE(20),n)
 }
 assert.equal((await fetch(host+'/sw.js')).status,200)
 assert.equal((await fetch(host+'/api/log')).status,401)
 const [a,b,c]=await Promise.all(codes.map(login));assert.equal(a.id,b.id);assert.notEqual(a.id,c.id)
 const item={id:'synthetic-run',kind:'activity',sport:'test',date:'2026-01-01',updated:100}
 const r=await a.post({item,photo:'data:image/jpeg;base64,/9j/AA=='});assert.equal(r.status,200)
 const path='/api/log?image='+ (await r.json()).item.image
 assert.equal((await b.get()).status,200);assert.equal((await (await b.get()).json()).data[0].id,item.id)
 assert.deepEqual((await (await c.get()).json()).data,[]);assert.equal((await c.get(path)).status,404)
 assert.equal((await b.get(path)).status,200);assert.equal((await c.post({item},{'x-forma-profile':a.id})).status,409)
 assert.equal((await a.post({action:'init'},{origin:'https://example.invalid'})).status,403)
 assert.equal((await a.post({action:'coach'})).status,403)
 const sauna={id:'synthetic-sauna',kind:'recovery',method:'sauna',date:'2026-01-01',updated:101,min:15,comment:'synthetic'}
 assert.equal((await a.post({item:sauna})).status,200)
 assert.deepEqual((await (await b.get()).json()).data.find(x=>x.id===sauna.id),sauna)
 const rest={id:'synthetic-rest',kind:'recovery',method:'rest',date:'2026-01-01',updated:101,comment:'synthetic'}
 assert.equal((await a.post({item:rest})).status,200)
 assert.deepEqual((await (await b.get()).json()).data.find(x=>x.id===rest.id),rest)
 const sleep={id:'apple-sleep-2026-01-01',kind:'measure',date:'2026-01-01',updated:101,sleep:7.5,source:'apple-health-shortcut'}
 assert.equal((await a.post({item:sleep})).status,200)
 const invalidRest={...rest,id:'synthetic-invalid',min:10}
 assert.equal((await a.post({item:invalidRest})).status,400)

 assert.deepEqual((await (await c.get()).json()).data,[])
 await stop();await start()
 assert.equal((await (await b.get()).json()).data.length,4);assert.equal((await b.get(path)).status,200)
 assert.deepEqual((await (await b.get()).json()).data.find(x=>x.id===sauna.id),sauna)
 assert.deepEqual((await (await b.get()).json()).data.find(x=>x.id===rest.id),rest)
 assert.deepEqual((await (await b.get()).json()).data.find(x=>x.id===sleep.id),sleep)

 assert.equal((await b.post({item:{...sauna,min:20,updated:102}})).status,200)
 assert.equal((await (await a.get()).json()).data.find(x=>x.id===sauna.id).min,20)
 assert.equal((await a.post({item:{id:sauna.id,date:sauna.date,updated:103,deleted:true}})).status,200)
 assert.equal((await c.get(path)).status,404)
 assert.equal((await a.post({item:{...item,updated:101,deleted:true}})).status,200)
 assert.equal((await b.get(path)).status,404)
 assert.equal((await b.post({action:'logout'})).status,200);assert.equal((await b.get()).status,401)
 const b2=await login(codes[1])
 const draft=await (await a.post({action:'rotate-prepare',current:codes[0]})).json()
 assert.equal((await post({action:'login',code:draft.code})).status,401)
 assert.equal((await b2.get()).status,200)
 assert.equal((await a.post({action:'rotate-commit',current:codes[0],...draft})).status,200)
 assert.equal((await b2.get()).status,401)
 assert.equal((await post({action:'login',code:codes[0]})).status,401)
 assert.equal((await post({action:'login',code:codes[1]})).status,401)
 const replacement=await login(draft.code)
 assert.equal(replacement.id,a.id)
 assert.equal((await (await replacement.get()).json()).data.length,4)
 assert.deepEqual((await (await c.get()).json()).data,[])

 console.log('Release HTTP smoke PASS: assets and both PWA icon sizes; two sessions, isolated profile/photo, stale and cross-origin rejection, restart, recovery journal, deletion, two-stage code rotation and logout; no AI or real data.')
}finally{await stop();rmSync(root,{recursive:true,force:true})}
