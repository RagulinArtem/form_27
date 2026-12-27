import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coachBrief,briefReference,appendBrief} from '../app/coach-brief.mjs'
const today='2026-12-27'
const activity=(id,date,extra={})=>({id,date,kind:'activity',sport:'Силовая',updated:1,...extra})
const work=(kg,n)=>[{id:12,unit:'повт.',done:true,sets:[{kg,n,done:true}]}]
test('ритм 28 дней: уникальные даты, неизвестные пропуски, без удалённых и будущих записей',()=>{
 const rows=[activity('a',today),activity('b',today),activity('c','2026-12-25'),activity('d','2026-12-20'),activity('d','2026-12-20',{deleted:true,updated:2}),activity('future','2026-12-28')]
 const r=coachBrief(rows,today,{easy:true})
 assert.equal(r.stableWeeks,1);assert.equal(r.observedDays,2);assert.equal(r.blocks[0].sessions,3)
 assert.equal(r.status,'check');assert.equal(r.current.sleep.value,null)
 assert.match(briefReference(r),/Пропуски неизвестны/)
})
test('дневной режим не повышает нагрузку и не подменяет отметки',()=>{
 const check={id:'knee-'+today,kind:'knee',date:today,level:0,updated:1}
 assert.equal(coachBrief([check],today,{stop:true}).status,'rest')
 assert.equal(coachBrief([check],today,{easy:true}).status,'easy')
 assert.equal(coachBrief([check],today,{easy:false,pain:[]}).status,'planned')
 assert.equal(coachBrief([],today,{easy:false}).status,'check')
})
test('сравнение только двух разных дат и одинакового веса: источники, без сырого фото/комментария',()=>{
 const rows=[activity('latest',today,{work:work(50,7),rpe:6,aches:[],photo:'SECRET_PHOTO',comment:'PRIVATE'}),activity('earlier','2026-12-24',{work:work(50,5),rpe:6,aches:[]}),activity('heavier','2026-12-25',{work:work(60,4),rpe:8})]
 const r=coachBrief(rows,today,{easy:true});assert.equal(r.trends.length,1);assert.equal(r.trends[0].delta,2)
 assert.deepEqual(r.trends[0].ids,['latest','earlier'])
 assert.doesNotMatch(briefReference(r),/SECRET_PHOTO|PRIVATE/)
 const base=[{id:1,title:'Test',text:'safe'}]
 assert.equal(appendBrief(base,r,false),base)
 assert.equal(appendBrief(base,r,true).length,2)
 assert.equal(appendBrief([{...base[0],text:'x'.repeat(8500)}],r,true).length,1)
})
test('календарные намерения не считаются выполнением конкретной тренировки',()=>{
 const p={id:'week-plan-2026-12-21',date:'2026-12-21',kind:'week-plan',days:['2026-12-22','2026-12-25','2026-12-27']}
 const r=coachBrief([p,activity('a','2026-12-22')],today,{})
 assert.equal(r.calendar.elapsed,2);assert.equal(r.calendar.logged,1)
 assert.match(briefReference(r),/не выполнение/);assert.equal(r.calendar.days,3)
})
