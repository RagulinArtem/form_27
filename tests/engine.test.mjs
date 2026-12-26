import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,moves,options,estimate,readActivities,kits} from '../app/engine.mjs'
test('Дом и площадка, самочувствие и замены',()=>{
 for(let gear of kits)for(let pain of [[],[0],[2,3],[0,1,2,3,4,5]])for(let focus=0;focus<5;focus++)for(let variant=0;variant<6;variant++)for(let time of [20,40,60]){
 const p={gear,pain,focus,variant,time,easy:pain.length>0||focus===4}
 const ids=plan(p)
 assert.ok(ids.length>0&&ids.length<=(time===20?3:time===40?5:7))
 for(let id of ids)for(let m of options(moves[id].group,p)){
 assert.ok(m.gear<0||gear.includes(m.gear))
 assert.ok(pain.every(k=>!m.risk.includes(String(k))))
 if(p.easy)assert.ok(!['jump','bar','hand','support'].includes(m.group))
 }
 }
})
test('Простая порция и неизвестное блюдо',()=>{
 assert.equal(estimate('скир 200 г, яблоко, орехи 25 г').kcal,367)
 assert.equal(estimate('рис 200 г, курица 120 г').kcal,458)
 assert.match(estimate('банан, ролл').note,/Не учтено/)
})
test('Импорт CSV',()=>{
 const header='date;sport;minutes;rpe;km\n'
 assert.equal(readActivities(header+'2026-12-01;Бег;32;5;5,2')[0].km,5.2)
 assert.throws(()=>readActivities(header+'2026-02-30;Бег;32;5;5'))
 assert.throws(()=>readActivities(header+'2026-01-05;Бокс;90;30;0'))
})
