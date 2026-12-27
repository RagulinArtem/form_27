import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seasonGoalRecord,readSeasonGoals,goalProgress,appendGoals,goalId} from '../app/season-goals.mjs'
import {transfer} from '../standalone/transfer.mjs'
const d='2026-12-27',v={deadline:'2027-12-31',weightTarget:80,benchKg:100,benchReps:5,daysPerWeek:3,skillTargets:[3,null,5,null,null,null,null]},goal=seasonGoalRecord(v,d)
test('цели задаёт пользователь, проверяются диапазоны, пары и сроки; перенос без фото',()=>{
 assert.deepEqual(goal,{id:goalId,kind:'season-goals',date:d,...v})
 assert.throws(()=>seasonGoalRecord({...v,benchReps:null},d))
 assert.throws(()=>seasonGoalRecord({...v,skillTargets:[6,null,5,null,null,null,null]},d))
 assert.throws(()=>seasonGoalRecord({...v,deadline:'2028-01-01'},d))
 assert.throws(()=>seasonGoalRecord({deadline:v.deadline,skillTargets:Array(7).fill(null)},d))
 assert.deepEqual(transfer([{...goal,photo:'synthetic',updated:1}]),[goal])
 assert.equal(transfer([{...goal,id:'wrong'}]).length,0)
 assert.equal(readSeasonGoals([{...goal,updated:1},{id:goalId,date:d,deleted:true,updated:2}],d),null)
})
test('прогресс по известным подходам, одной сессии, данным навыка и последнему замеру',()=>{
 const work=(kg,n)=>[{id:12,unit:'повт.',done:true,sets:[{kg,n,done:true}]}]
 const rows=[{id:'bench',date:d,kind:'activity',work:work(90,6),updated:1},{id:'lowReps',date:'2026-12-26',kind:'activity',work:work(100,3),updated:1},{id:'unknown',date:'2026-12-25',kind:'activity',work:work('',8),updated:1},{id:'weight',date:d,kind:'measure',weight:77},{id:'skill',date:d,kind:'skill',skill:0,stage:3}]
 const p=goalProgress(rows,d,goal)
 assert.equal(p.bench.kg,90);assert.equal(p.bench.reached,false)
 assert.equal(p.weight.value,77);assert.equal(p.skills[0].reached,true);assert.equal(p.skills[2].actual,null);assert.equal(p.rhythm,1)
 const missing=goalProgress([],d,goal);assert.equal(missing.bench,null);assert.equal(missing.weight,null)
 assert.equal(appendGoals([],goal,p,false).length,0);assert.equal(appendGoals([],goal,p,true).length,1)
})
