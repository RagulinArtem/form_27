import {test} from 'node:test'
import assert from 'node:assert/strict'
import {foods,estimate,searchFoods,totals} from '../app/nutrition.mjs'
import {parseMeal} from '../app/meal-ai.mjs'
import {plan,patterns,moves,gear,kits,options,sessions} from '../app/engine.mjs'
import {rotation,required} from '../app/training.mjs'
test('Каталог без дублей, все названия распознаются с точной порцией',()=>{
 assert.ok(foods.length>=500)
 assert.equal(new Set(foods.map(x=>x.name)).size,foods.length)
 for(const x of foods){
  const r=estimate(x.name+' 100 '+x.unit)
  assert.equal(r.items.length,1,x.name)
  assert.equal(r.note,'',x.name)
  assert.equal(r.items[0].name,x.name)
  assert.equal(r.kcal,Math.round(x.values[0]),x.name)
  assert.ok(x.portion>0&&x.values.every(a=>Number.isFinite(a)&&a>=0))
 }
})
test('Смешанный обед, вес, штуки, жирность, десятичные запятые',()=>{
 const r=estimate('2 варёных яйца, 150 г риса + молоко 2,5% 0,3 л и 0,18 кг творога')
 assert.deepEqual(r.items.map(x=>x.amount),[100,150,300,180])
 assert.equal(r.missing.length,0)
 assert.equal(estimate('САЛАТ ЦЕЗАРЬ с курицей 215г').items.length,1)
 assert.equal(estimate('гречка с курицей 300 г').kcal,405)
 assert.equal(estimate('рис сухой 100 г').kcal,365)
 assert.equal(estimate('рис 100 г').kcal,130)
 assert.equal(estimate('сырники 2 шт').items[0].amount,110)
 assert.equal(estimate('банан и неопознанное').missing[0],'неопознанное')
 assert.equal(estimate('番茄炒蛋 100г').kcal,125)
 assert.equal(searchFoods('скИр')[0].name,'Скир')
 assert.equal(searchFoods('цезарь','Супы и салаты').length,2)
})
test('Модель возвращает КБЖУ на порцию, изменение граммов пересчитывает все значения',()=>{
 const a=parseMeal({name:'Обед',items:[{name:'Рис',grams:200,kcal:260,p:5.4,f:0.6,c:56},{name:'Филе',grams:120,kcal:198,p:37,f:4.3,c:0}]})
 assert.equal(a.kcal,458)
 a.items[0].amount=100
 assert.deepEqual(totals(a.items),{kcal:328,p:39.7,f:4.6,c:28})
 for(const bad of [null,{error:'?','items':[]},{items:[{}]},...[-1,NaN,null,99999,'15'].map(kcal=>({items:[{name:'A',kcal,grams:50,p:1,f:1,c:1}]}))])assert.ok(parseMeal(bad).error)
})
test('Новые программы, инвентарь, запрет инверсий и прежние номера журнала',()=>{
 assert.equal(moves[12].name,'Жим лёжа')
 assert.equal(moves[44].name,'Hollow body')
 assert.equal(sessions.length,patterns.length)
 assert.ok(moves.length>=90)
 for(const kit of [...kits,gear.map((_,i)=>i)])for(let focus=0;focus<sessions.length;focus++)for(let variant=0;variant<5;variant++)for(let pain of [[],[3],[0],[0,1,2,3,4,5]]){
 const p={time:60,focus,variant,pain,gear:kit,clear:!pain.includes(3),easy:pain.length>0}
 const ids=plan(p)
 assert.ok(ids.length&&ids.length<=7)
 assert.deepEqual(plan({...p,stop:true}),[])
 for(const id of ids){
 const m=moves[id]
 assert.ok(![0,1,2,3,4,5,6,8,22,24,37].includes(id))
 if(focus===12&&!pain.length)assert.equal(m.gear,-1)
 if(pain.length)assert.ok(['easy','mob','core'].includes(m.group))
 for(const x of options(m.group,p)){
 assert.ok(x.gear<0||kit.includes(x.gear))
 assert.ok(pain.every(n=>!x.risk.includes(String(n))))
 }
 }
 const need=required[rotation(kit,focus)]
 assert.ok(need==null||kit.includes(need))
 }
})
test('Разговорные количества, миллилитры и несколько продуктов',()=>{
 assert.deepEqual(estimate('два яйца, половина банана, кофе 0,2 л').items.map(x=>x.amount),[104,60,200])
 assert.equal(estimate('молоко 0% 200 мл').items[0].unit,'мл')
})
