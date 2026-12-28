import test from 'node:test'
import assert from 'node:assert/strict'
import {moves,options,kits,plan,priorSets} from '../app/engine.mjs'
import {bodyMap} from '../app/body-map.mjs'
import {focusPlan} from '../app/plan-focus.mjs'
import {weeklyReview} from '../app/weekly.mjs'
import {appendPerformed,finishWork,plannedEntry,prescription,readAddition,summaryText,validateWork,choicesFor} from '../app/workout-log.mjs'

const p={place:0,gear:kits[0],time:60,pain:[],clear:true,trained:true,focus:7}
const today='2027-02-01'
test('Strength sessions have three distinct primary exercises and scale to the time budget',()=>{
 for(const focus of [6,7,8]){
  for(const time of [20,40,60]){
   const config={...p,focus,time},ids=plan(config)
   assert.equal(ids.length,time===20?3:time===40?5:6)
   assert.equal(new Set(ids).size,ids.length)
   const counts=ids.map((id,i)=>prescription(id,config,i).count)
   assert.ok(counts.reduce((n,x)=>n+x,0)<=(time===20?5:time===40?10:14))
   if(focus!==8)assert.ok(ids.slice(0,3).every(i=>moves[i].group===(focus===7?'push':'pull')))
  }
 }
 assert.deepEqual(plan(p).slice(0,3),[12,38,40])
 assert.deepEqual(plan({...p,focus:6}).slice(0,3),[14,15,98])
 assert.ok(prescription(12,{...p,reduced:true}).count<prescription(12,p).count)
})
test('Machine and unilateral lifts are gated in the plan but can be logged retrospectively',()=>{
 const beginner={...p,trained:false,focus:8}
 for(const gear of [[],[1],[2],[1,2],kits[0]])for(const variant of [0,1,2,3]){
  const config={...beginner,gear,variant}
  assert.ok(plan(config).every(id=>![91,92,94].includes(id)))
  assert.ok(choicesFor([],'',config).every(m=>![91,92,94].includes(m.id)))
 }
 assert.ok(!options('push',{...p,gear:[1]}).some(m=>m.id===38))
 assert.ok(!choicesFor([],'жим ногами',{...p,pain:[3]}).length)
 assert.equal(choicesFor([],'жим ногами',null)[0].id,92)
 assert.ok(choicesFor([],'бабочка ноги',null).some(x=>x.id===90))
 assert.equal(choicesFor([{id:92}],'жим ногами',null).length,0)
 assert.deepEqual(plan({...p,stop:true}),[])
})
test('Link only stages a deduplicated edit. Count unknown exercises but never invent sets, weight or reps',()=>{
 const raw=[{id:92,done:true,unit:'повт.',sets:[{kg:'52',n:'8',done:true}]},{id:90,done:false}]
 const a=readAddition('#work-add='+today+'.90.91.92.91',today)
 assert.deepEqual(a,{date:today,ids:[90,91,92]})
 for(const bad of ['#work-add=2027-02-30.90','#work-add=2027-02-02.90','#work-add='+today+'.291','#work-add='+today+'.1..2','#work-add='+today+'.1<script>'])assert.equal(readAddition(bad,today),null)
 const work=finishWork(appendPerformed(raw,a.ids))
 assert.equal(work.length,3)
 assert.equal(raw[1].done,false)
 assert.deepEqual(work[0].sets,raw[0].sets)
 assert.equal(summaryText(work[1]),'Выполнено без цифр')
 assert.equal(summaryText(work[2]),'Выполнено без цифр')
 assert.deepEqual(appendPerformed(work,a.ids),work)
 const rows=[{id:'sample',date:today,kind:'activity',work}]
 assert.equal(bodyMap(rows,today,7,moves).knownSets,1)
 assert.equal(priorSets(rows,8),1)
})
test('A weight without a result requires correction. Pending sets are accounted for on confirmation',()=>{
 const x=plannedEntry(prescription(12,p))
 x.sets[0]={kg:'45'}
 assert.equal(validateWork([x]).index,0)
 x.sets[0].n='8'
 assert.equal(validateWork([x]).pending,1)
 const done=finishWork([x])
 assert.equal(done[0].sets.length,1)
 assert.equal(done[0].done,true)
 assert.equal(done[0].sets[0].done,true)
 assert.equal(summaryText(done[0]),'45 кг × 8 повт.')
})
test('Gym plan balances recent recorded work without overriding recovery or skill priorities',()=>{
 const rows=[{kind:'activity',date:'2027-01-29',id:'example',rpe:6,work:[{id:12,done:true,sets:[{done:true,n:8}]}]}]
 const review=weeklyReview(rows,today)
 const slots=focusPlan(rows,today,review,review.slots.map(x=>x.date),p)
 assert.deepEqual(slots.map(x=>x.focus),[8,6,4])
 assert.equal(focusPlan(rows,today,review,review.slots.map(x=>x.date),{...p,targets:[null,null,null,4]})[0].target.includes('Флажок'),true)
})
