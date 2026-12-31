import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves,kits,plan,programDetails,sessions,options} from '../app/engine.mjs'
import {catalog,cycleFocus,modernFocus,supersetInfo} from '../app/programs-v2.mjs'
import {plannedEntry,finishWork} from '../app/workout-log.mjs'
import {weeklyReview} from '../app/weekly.mjs'
import {focusPlan,previewDays} from '../app/plan-focus.mjs'
const ready={gear:[...kits[0],16],time:60,pain:[],clear:true,trained:true,place:0,programsV2:true}
test('Eight programs append stable IDs and use distinct, complete roles',()=>{
 assert.deepEqual(catalog.map(x=>x.id),[19,20,21,22,23,24,25,26]);assert.equal(moves[12].name,'Жим лёжа');assert.equal(moves[100].name,'Тяга гантелей с опорой грудью');assert.equal(moves[101].name,'Отжимания на брусьях');assert.equal(moves[106].name,'Выпрыгивания из приседа');assert.equal(moves[107].name,'Подъёмы прямых ног в висе');assert.equal(sessions.length,27)
 for(const c of catalog){const p={...ready,focus:c.id};const v=programDetails(p);assert.ok(v.items.length>=6&&v.items.length<=7);assert.equal(new Set(v.items.map(x=>x.id)).size,v.items.length);assert.equal(v.short,false);assert.deepEqual(plan(p),v.items.map(x=>x.id))}
 assert.deepEqual(plan({...ready,focus:19}),[14,101,102,103,4,104,67]);assert.equal(modernFocus(11),19);assert.equal(modernFocus(7),20)
})
test('Time, equipment, recovery and readiness are not bypassed',()=>{
 for(const c of catalog)for(const gear of [[],[0,6],ready.gear])for(const time of [20,30,45,60,75]){const p={...ready,gear,time,focus:c.id};const ids=plan(p);assert.ok(ids.length<=7);assert.ok(ids.every(id=>options(moves[id].group,p).some(x=>x.id===id)||[33,34,80,81,82,83,20,45].includes(id)));assert.ok(!ids.some(id=>[0,1,37,22,24].includes(id)));if(time<=30)assert.ok(ids.length<=4);assert.deepEqual(plan({...p,stop:true}),[]);assert.ok(plan({...p,pain:[0]}).every(id=>['easy','mob','core'].includes(moves[id].group)))}
 assert.ok(programDetails({...ready,gear:[],focus:24}).short);assert.ok(programDetails({...ready,gear:[],focus:24}).notice.includes('тяги'))
 assert.ok(plan({...ready,focus:26,jumpReady:true,approach:true,gear:[...ready.gear,4]}).includes(1));assert.ok(!plan({...ready,focus:26,jumpReady:true,travel:{mode:'gym'}}).includes(0))
})
test('Superset requires an intact adjacent pair with equal rounds and records only performed sets',()=>{
 const p={...ready,focus:19};const work=programDetails(p).items.map(plannedEntry);const i=work.findIndex(x=>x.pair);assert.ok(i>=0);assert.equal(supersetInfo(work,i).partner,i+1);assert.equal(supersetInfo(work,i+1).rest,90);assert.equal(supersetInfo(work,i).rest,0);assert.equal(supersetInfo(work.filter((_,idx)=>idx!==i+1),i),null)
 const broken=work.map((x,j)=>j===i?{...x,sets:[{}]}:x);assert.equal(supersetInfo(broken,i),null);assert.ok(finishWork(work).every(x=>!x.done&&x.sets.length===0));assert.ok(programDetails({...p,time:30}).items.every(x=>!x.pair));assert.ok(programDetails({...p,gear:[0,6]}).items.some(x=>x.pair))
})
test('Three spaced days rotate full body, street/skills and legs; recovery remains light',()=>{
 const d='2027-01-03',review=weeklyReview([],d,3,true);const dates=review.slots.map(x=>x.date);const slots=focusPlan([],d,review,dates,ready);assert.equal(new Set(slots.map(x=>x.focus)).size,3);assert.ok(slots.some(x=>[22,26].includes(x.focus)));assert.ok(slots.every(x=>x.minutes===60));assert.equal(cycleFocus(ready.gear,23,3),19);assert.equal(cycleFocus(ready.gear,19,3),22)
 const targeted=focusPlan([],d,review,dates,{...ready,targets:[3,null,3]});assert.ok(targeted.some(x=>x.focus===25));assert.ok(targeted.some(x=>x.focus===26));assert.equal(focusPlan([],d,review,['2027-01-05','2027-01-06'],ready)[1].focus,4);assert.ok(previewDays(slots,{...ready,stop:true},true).every(x=>x.exercises.length===0))
})
