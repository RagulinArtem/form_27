import {test} from 'node:test'
import assert from 'node:assert/strict'
import {foodDayState,confirmFoodDay,clearFoodDay,recoveryReview} from '../app/recovery-review.mjs'
const today='2026-12-26',meal=(id,date,extra={})=>({id,kind:'meal',date,updated:1,kcal:600,p:25,f:20,c:80,...extra})
const dates=['2026-12-26','2026-12-25','2026-12-24','2026-12-19','2026-12-18','2026-12-17']
test('Пустой день и неполные записи не считаются нулём или полным рационом',()=>{
 assert.equal(foodDayState([],today,today).totals.kcal.value,null)
 const m=meal('a',today,{p:undefined});const state=foodDayState([m],today,today)
 assert.equal(state.totals.kcal.value,600);assert.equal(state.totals.p.value,null);assert.equal(state.eligible,false)
 assert.throws(()=>confirmFoodDay([m],today,today))
 assert.throws(()=>confirmFoodDay([meal('b',today,{missing:['test']})],today,today))
 assert.throws(()=>foodDayState([],'2026-12-27',today))
})
test('Отметка полноты привязана к ревизиям каждого блюда; правки и удаления делают её устаревшей',()=>{
 const a=meal('a',today),b=meal('b',today),marker={...confirmFoodDay([a,b],today,today),updated:2}
 assert.equal(foodDayState([a,b,marker],today,today).complete,true)
 assert.equal(foodDayState([b,a,marker],today,today).complete,true)
 assert.equal(foodDayState([a,b,marker,meal('c',today)],today,today).state,'changed')
 assert.equal(foodDayState([a,b,marker,{...a,updated:3,kcal:700}],today,today).state,'changed')
 assert.equal(foodDayState([a,b,marker,{...a,updated:3,deleted:true}],today,today).state,'changed')
 assert.equal(foodDayState([a,b,marker,{...clearFoodDay(today,today),updated:4}],today,today).state,'partial')
})
test('Среднее КБЖУ исключительно по минимум трём подтверждённым дням',()=>{
 const meals=dates.map((d,i)=>meal('m'+i,d,{kcal:i<3?800:600,p:i<3?40:30}))
 let rows=[...meals,...dates.slice(0,2).map(d=>confirmFoodDay(meals,d,today))]
 assert.equal(recoveryReview(rows,today).current.kcal.value,null)
 rows=[...meals,...dates.map(d=>confirmFoodDay(meals,d,today))]
 const r=recoveryReview(rows,today)
 assert.equal(r.current.kcal.value,800);assert.equal(r.previous.kcal.value,600);assert.equal(r.delta.kcal,200)
 assert.equal(r.delta.protein,10)
})
test('Сон и вес учитывают последнюю валидную запись на день, только известные данные',()=>{
 const rows=dates.map((date,i)=>({kind:'measure',date,id:'measure'+i,updated:1,sleep:i<3?8:6,weight:i<3?75:74}))
 rows.push({kind:'measure',date:today,id:'new',updated:2,sleep:9,weight:76},{kind:'measure',date:today,id:'invalid',updated:3,sleep:100})
 const r=recoveryReview(rows,today)
 assert.equal(r.current.sleep.days,3);assert.equal(r.days[0].sleep.id,'new');assert.equal(r.delta.sleep,25/3-6);assert.ok(Math.abs(r.delta.weight-(226/3-74))<1e-8)
})
test('Длительность, RPE и дискомфорт не подставляются; будущие и удалённые исключаются',()=>{
 const rows=[{kind:'activity',id:'a',date:today,min:45,rpe:7,aches:[3]},{kind:'activity',id:'b',date:today},{kind:'activity',id:'future',date:'2026-12-27',min:100,rpe:9},{kind:'activity',id:'removed',date:today,deleted:true,min:100,rpe:9},{kind:'knee',id:'k',date:'2026-12-25',level:0,worse:false}]
 const r=recoveryReview(rows,today)
 assert.equal(r.days[0].minutes,45);assert.equal(r.days[0].knownMinutes,1);assert.equal(r.days[0].maxRpe,7);assert.equal(r.days[0].discomfort,'reported')
 assert.equal(r.days[1].discomfort,'not-reported');assert.equal(r.days[2].discomfort,'unknown')
 assert.equal(r.current.sessions,2);assert.equal(r.current.discomfortDays,1);assert.equal(r.current.observedDays,2)
})
