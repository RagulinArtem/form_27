import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves,options,plan,kneeState} from '../app/engine.mjs'
import {evidence} from '../app/retrieval.mjs'
import {parseSteps} from '../app/steps.mjs'
import {cams,draw} from '../app/pose.js'
const d='2026-12-26',base={time:60,gear:[0,1,2,3,4,5,6,7,8],pain:[],focus:0,wall:true,clear:true}
const activity=(date,id=36)=>({date,kind:'activity',work:[{id,done:true}]})
const ok=date=>({date,kind:'knee',level:0,morning:true,jumpOK:true})
test('Прыжки требуют двух разных дней базы, 14 дней и отметок утром',()=>{
 const rows=[activity('2026-12-10'),ok('2026-12-11'),activity('2026-12-17'),ok('2026-12-18'),ok(d)]
 assert.equal(kneeState(rows,d).ready,true)
 for(let i=0;i<rows.length;i++)assert.equal(kneeState(rows.filter((_,k)=>k!==i),d).ready,false)
 assert.equal(kneeState([...rows,{...ok('2026-12-22'),worse:true}],d).ready,false)
 assert.equal(kneeState([activity('2026-12-17'),activity('2026-12-17'),ok('2026-12-18'),ok(d)],d).ready,false)
 assert.equal(kneeState([{...ok(d),level:2}],d).stop,true)
})
test('План и замены подчинены ограничениям',()=>{
 for(let variant=0;variant<7;variant++)for(let focus=0;focus<5;focus++){
 const p={...base,variant,focus}
 assert.deepEqual(plan({...p,stop:true}),[])
 for(const id of plan(p))for(const m of options(moves[id].group,p))assert.ok(![0,1,2,3,4,5,22,24,37].includes(m.id))
 }
 assert.ok(!options('jump',{...base,jumpReady:true}).some(m=>m.id===1))
 assert.ok(!options('jump',{...base,jumpReady:true,pain:[3]}).length)
})
test('Результаты в контексте без фото, комментария, чатов и выдуманного RPE',()=>{
 const x={...activity(d,12),id:'benchmark-001',photo:'NOIMAGE',comment:'NOTE',sport:'Силовая',well:8}
 x.work[0].sets=[{kg:75,n:4,done:true}]
 const out=JSON.stringify(evidence([x,{...x,date:'2027-01-02',sport:'FUTURE'},{...x,kind:'chat',answer:'SECRET'}],'Жим Benchmark',d,'Контекст'))
 assert.match(out,/75 кг × 4/);assert.doesNotMatch(out,/NOIMAGE|NOTE|SECRET|FUTURE|RPE 8/)
 assert.doesNotMatch(JSON.stringify(evidence([],'жим',d,'')),/Профиль/)
})
test('CSV и Apple XML — разделение источников',async()=>{
 const csv=await parseSteps(new File(['date;steps\n'+d+';1250'],'a.csv'),d)
 assert.equal(csv.get('CSV').get(d),1250)
 await assert.rejects(parseSteps(new File(['date;steps\n'+d+';12\n'+d+';13'],'a.csv'),d))
 const record=(name,n)=>'<Record type="HKQuantityTypeIdentifierStepCount" startDate="'+d+' 10:45" sourceName="'+name+'" value="'+n+'"/>'
 const xml=await parseSteps(new File([record('Watch',400)+record('Phone',310)+record('Watch',120)],'a.xml'),d)
 assert.equal(xml.get('Watch').get(d),520);assert.equal(xml.get('Phone').get(d),310)
})
test('Все фазы 3D отрисовываются без пустых кадров',()=>{
 const c={createImageData:()=>({data:new Uint8ClampedArray(128*128*4)}),putImageData:({data})=>assert.ok(data.some(x=>x)),beginPath(){},ellipse(){},fill(){},fillRect(){}}
 for(const m of moves.filter(x=>x.pose))for(const t of [0,.25,.5,.75])draw({width:128,height:128,getContext:()=>c},m.pose,t,cams[m.pose][0])
})
import {ownerFor} from '../app/identity.mjs'
import {shortcut} from '../app/steps.mjs'
test('Общий дневник доступен только двум адресам',()=>{
 const env=JSON.stringify({accounts:['a@example.org','b@example.org'],owner:'old'})
 assert.equal(ownerFor({email:'A@example.org'},env),'old')
 assert.equal(ownerFor({email:'b@example.org'},env),'old')
 assert.equal(ownerFor({email:'c@example.org'},env),null)
 assert.equal(ownerFor({userId:'own'},''),'own')
})
test('Импорт занятий и проверка ссылки Команд',async()=>{
 const batch=new Map(),tag='<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="32" durationUnit="min" startDate="2026-12-24 13:15:30 +0300" totalDistance="5400" totalDistanceUnit="m"/>'
 await parseSteps(new File([tag+tag],'a.xml'),d,batch)
 assert.equal(batch.size,1);const item=[...batch.values()][0]
 assert.equal(item.sport,'Бег');assert.equal(item.km,5.4);assert.equal(item.rpe,undefined)
 assert.equal(shortcut('#steps=2026-12-24,300',d).steps,300)
 assert.equal(shortcut('#steps=2026-12-27,300',d),null)
})
