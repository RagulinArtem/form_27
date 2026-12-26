import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exerciseSeries,distinctDays,compareSeries,moveFeedback} from '../app/exercise-trends.mjs'
import {moves} from '../app/engine.mjs'
const today='2026-12-26',set=(kg,n,done=true)=>({kg,n,done})
const row=(id,date,sets,extra={},move=12,unit='повт.')=>({kind:'activity',id,date,rpe:6,aches:[],work:[{id:move,unit,done:true,sets}],...extra})
test('Серии разделяют упражнение, единицу, внешний вес и неизвестные значения',()=>{
 const rows=[row('a',today,[set(20,7),set(20,8),set(25,4),set('',12),set(0,10),set(20,999,false),set(20,2.5)]),row('b',today,[set('',20)],{},21,'сек'),row('c',today,[set(20,10)],{},15)]
 const g=exerciseSeries(rows,today,moves)
 assert.equal(g.length,6);const same=g.find(x=>x.key==='12:повт.:20')
 assert.deepEqual(same.points[0].values,[7,8]);assert.equal(same.points[0].best,8)
 assert.equal(g.find(x=>x.key==='12:повт.:unknown').comparable,false)
 assert.ok(g.some(x=>x.key==='12:повт.:0'))
})
test('Другая дата и тот же вес, а не максимальный вес или сумма разных сетов',()=>{
 const rows=[row('old','2026-12-20',[set(20,6),set(20,6),set(25,4)]),row('recent',today,[set(20,8),set(25,5)]),row('same-day',today,[set(20,15)],{updated:-1})]
 const series=exerciseSeries(rows,today,moves).find(x=>x.key==='12:повт.:20')
 assert.equal(series.points.length,3);assert.equal(distinctDays(series).length,2)
 const cmp=compareSeries(series);assert.equal(cmp.delta,2);assert.equal(cmp.latest.id,'recent');assert.equal(cmp.previous.id,'old')
})
test('Исключаются будущие данные, удалённые дубли, старые и незавершённые подходы',()=>{
 const rows=[row('a',today,[set(20,7)],{updated:1}),row('a',today,[set(20,7)],{updated:2,deleted:true}),row('future','2026-12-27',[set(20,10)]),row('old','2026-08-01',[set(20,10)]),row('draft',today,[set(20,10)],{work:[{id:12,unit:'повт.',done:false,sets:[set(20,10)]}]}),row('legacy',today,undefined),row('invalid',today,[set(20,'')]),row('good',today,[set(20,7)])]
 assert.deepEqual(exerciseSeries(rows,today,moves,30).flatMap(x=>x.points.map(p=>p.id)),['good'])
})
test('Без указанного веса и при двух тренировках только одного дня сравнение отсутствует',()=>{
 for(const g of exerciseSeries([row('a',today,[set('',8),set(20,8)]),row('b',today,[set(20,7)]),row('c','2026-12-20',[set('',7)])],today,moves))assert.equal(compareSeries(g),null)
})
test('Подсказка не увеличивает нагрузку, учитывает сегодняшние ограничения и RPE',()=>{
 const rows=[row('a',today,[set(20,8)]),row('b','2026-12-20',[set(20,6)])]
 const f=moveFeedback(rows,today,moves,12,{easy:false,pain:[]});assert.equal(f.comparison.delta,2);assert.match(f.note,/не основание автоматически/)
 assert.match(moveFeedback(rows,today,moves,12,{easy:true,pain:[]}).note,/Не повышай/)
 assert.match(moveFeedback(rows,today,moves,12,{easy:false,pain:[]},[0]).note,/Не повышай/)
 assert.match(moveFeedback([row('a',today,[set(20,8)],{rpe:9}),rows[1]],today,moves,12,{easy:false,pain:[]}).note,/Не повышай/)
 assert.equal(moveFeedback([row('legacy',today,undefined)],today,moves,12,{easy:false,pain:[]}),null)
})
test('Удержания сравниваются только по одинаковому движению и единице времени',()=>{
 const rows=[row('a',today,[set('',22)],{},21,'сек'),row('b','2026-12-20',[set('',20)],{},21,'сек'),row('c','2026-12-19',[set('',1)],{},21,'мин'),row('wrong',today,[set(5,30)],{},21,'сек')]
 const g=exerciseSeries(rows,today,moves)
 assert.equal(compareSeries(g.find(x=>x.unit==='сек')).delta,2)
 assert.equal(compareSeries(g.find(x=>x.unit==='мин')),null)
})
