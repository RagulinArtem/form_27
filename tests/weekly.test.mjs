import {test} from 'node:test'
import assert from 'node:assert/strict'
import {weeklyReview} from '../app/weekly.mjs'
const d='2026-12-26', a=(date,more={})=>({kind:'activity',date,...more})
test('Нет данных — не нулевая активность',()=>{const r=weeklyReview([],d);assert.equal(r.activities,0);assert.match(r.notes[0],/не означает/);assert.equal(r.sleep.value,null)})
test('Удаление, будущие даты, неверные даты и дубли',()=>assert.equal(weeklyReview([a(d,{id:'a',updated:1}),a(d,{id:'a',updated:2,deleted:true}),a('2026-12-27'),a('2026-12-32')],d).activities,0))
test('Самочувствие не RPE',()=>assert.equal(weeklyReview([a(d,{well:9})],d).knownRpe,0))
test('Недавний высокий RPE и дискомфорт',()=>{assert.equal(weeklyReview([a(d,{rpe:8})],d).caution,true);assert.ok(weeklyReview([a(d,{aches:[0]})],d).slots.every(x=>x.label.includes('восстановление')))})
test('Три разных дня для сравнения',()=>assert.equal(weeklyReview([{kind:'measure',date:d,sleep:5},{kind:'measure',date:d,sleep:6}],d).sleep.value,null))
test('Навык требует известной прошлой ступени',()=>{assert.equal(weeklyReview([{kind:'skill',skill:1,date:d,stage:3}],d).skillChanges.length,0);assert.equal(weeklyReview([{kind:'skill',skill:1,date:'2026-12-18',stage:1},{kind:'skill',skill:1,date:d,stage:3}],d).skillChanges[0].to,3)})
test('Следующая календарная неделя, включая переход года',()=>assert.deepEqual(weeklyReview([],d,2).slots.map(x=>x.date),['2026-12-30','2027-01-02']))

test('Ритм по повторяющимся дням без соседних нагрузок',()=>{const r=weeklyReview(['2026-12-07','2026-12-10','2026-12-14','2026-12-17','2026-12-21','2026-12-24'].map(date=>a(date)),d,2);assert.deepEqual(r.slots.map(x=>x.date),['2026-12-28','2026-12-31']);assert.ok(r.notes.some(x=>x.includes('28 дней')))})

import {confirmedWeekPlan,readWeekPlan,slotStatuses,weekDays} from '../app/week-plan.mjs'
test('Подтверждение следующей недели — отдельная календарная запись без нагрузки',()=>{
 const r=confirmedWeekPlan('2026-12-28',['2027-01-02','2026-12-30'],'2026-12-26');assert.deepEqual(r,{id:'week-plan-2026-12-28',kind:'week-plan',date:'2026-12-28',days:['2026-12-30','2027-01-02']});assert.equal(r.work,undefined)
})
test('Не сохраняются произвольные даты и больше трёх дней',()=>{
 assert.throws(()=>confirmedWeekPlan('2026-12-28',['2027-01-04'],d));assert.throws(()=>confirmedWeekPlan('2026-12-28',weekDays('2026-12-28'),d));assert.throws(()=>confirmedWeekPlan('2027-01-04',['2027-01-05'],d));
})
test('Перенос сохраняет прошедшие намерения, не добавляет старых дат',()=>{
 const old=confirmedWeekPlan('2026-12-21',['2026-12-22','2026-12-26'],'2026-12-20');assert.throws(()=>confirmedWeekPlan(old.date,['2026-12-27'],d,old));assert.throws(()=>confirmedWeekPlan(old.date,['2026-12-22','2026-12-23'],d,old));assert.deepEqual(confirmedWeekPlan(old.date,['2026-12-22','2026-12-27'],d,old).days,['2026-12-22','2026-12-27'])
})
test('Отмена и дубликаты плана, факт активности не объявляется выполнением',()=>{
 const p=confirmedWeekPlan('2026-12-21',['2026-12-22','2026-12-25','2026-12-27'],'2026-12-20');assert.equal(readWeekPlan([{...p,updated:1},{...p,updated:2,deleted:true}],p.date),null);assert.deepEqual(slotStatuses(p,[a('2026-12-22'),a('2026-12-25',{deleted:true}),a('2026-12-27')],d).map(x=>x.status),['logged','unlogged','upcoming'])
})
