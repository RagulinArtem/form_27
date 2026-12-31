import {cycleFocus,modernFocus,programFor} from './programs-v2.mjs'
import {required} from './training.mjs'
import {defaults,sessions,plan,moves,skills as names,priorSets} from './engine.mjs'
import {shiftDay} from './week-plan.mjs'
import {latestRows} from './progress-report.mjs'
// A calendar entry is only a focus and a time ceiling. Daily readiness still wins.
export function focusPlan(rows,date,review,days,app){
 const past=latestRows(rows,date).sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated)
 const sessions7=past.filter(x=>x.kind==='activity'&&x.date>=shiftDay(date,-6))
 const last=sessions7.find(x=>x.focus!=null&&x.focus!==4)
 const previousWeight=review.previousWeight.value,weight=review.weight.value
 const falling=previousWeight!=null&&weight!=null&&weight<previousWeight-.5
 const heavy=sessions7.filter(x=>x.rpe>=8).length>=2
 const reduced=review.caution||heavy
 const completed=sessions7.filter(x=>x.work?.some(a=>a.done&&a.sets?.some(s=>s.done&&s.n>0))&&x.rpe>0&&x.rpe<=7&&!x.aches?.length)
 const practice=!reduced&&!falling&&completed.length>=2
 const family=[[0,8,16],[2,11],[3,9],[5,17]]
 const skills=[0,2,3,6].map((skill,i)=>{
  const mark=past.find(x=>x.kind==='skill'&&x.skill===skill)
  const stage=mark?.stage??defaults[skill]
  const lastDate=[mark?.date,past.find(x=>x.kind==='activity'&&family[i].includes(x.focus))?.date].filter(Boolean).sort().at(-1)
  const target=app.targets?.[skill]
  return {i,skill,stage,target,priority:target!=null&&stage<target,lastDate:lastDate||''}
 }).filter(x=>x.stage<(x.target??5)).sort((a,b)=>Number(b.priority)-Number(a.priority)||a.lastDate.localeCompare(b.lastDate)||a.stage-b.stage)
 const seed=Math.floor(Date.parse(days[0]||date)/604800000)
 const gear=Array.isArray(app.gear)?app.gear:[]
 const filter=list=>list.filter(f=>required[f]==null||gear.includes(required[f]))
 const upper=skills.find(x=>x.i!==0)
 const upperFirst=upper?.priority&&(!skills.find(s=>s.i===0)?.priority||skills[0]===upper)
 const preferred=filter(upper?family[upper.i]:[6,7,9,13,16]),pool=preferred.length?preferred:filter([6,7,9,13,16,4])
 const upperFocus=pool[((seed+(upper?.stage||0))%pool.length+pool.length)%pool.length]??4
 const slot2=last?.focus===upperFocus&&pool.length>1?pool.find(f=>f!==upperFocus):upperFocus
 const chest=priorSets(sessions7,7),back=priorSets(sessions7,6)
 const balance=app.place===0&&!app.travel&&!upper?.priority&&gear.some(id=>[0,1,2,7,13].includes(id))
 const underused=chest===back?(seed%2===0?7:6):chest<back?7:6
 const reason=heavy?'Две тяжёлые тренировки за неделю':review.caution?'Учтены сон, дискомфорт и недавняя нагрузка':falling?'Снижение среднего веса · без прибавки объёма':practice?'Два занятия с подходами в комфортном темпе':'Базовый объём до следующей оценки'
 if(app.programsV2){
  let previous=last?.focus
  const done=new Set()
  return days.map((d,i)=>{
   const adjacent=i>0&&d===shiftDay(days[i-1],1)
   const light=adjacent||(reduced&&i>0)||app.travel?.mode==='road'
   let focus=light?4:app.travel?modernFocus(app.focus??24):cycleFocus(gear,previous,days.length,done.size===0?skills:[])
   if(!light&&!app.travel){
    if(i===1&&balance&&!skills.some(x=>x.priority)&&Math.abs(chest-back)>=3&&!done.has(underused===7?20:21))focus=underused===7?20:21
    for(let n=0;n<3&&done.has(focus);n++)focus=cycleFocus(gear,focus,days.length,[])
    if(days.length>=3&&i===days.length-1&&gear.some(id=>[1,2,11].includes(id))&&!done.has(22)&&!done.has(26))focus=skills.some(x=>x.i===0&&x.priority)?26:22
    if(focus===22&&skills.some(x=>x.i===0&&x.priority))focus=26
   }
   if(!light){previous=focus;done.add(focus)}
   const goal=focus===25||focus===19?skills.find(x=>x.i!==0&&x.priority):focus===22||focus===26?skills.find(x=>x.i===0&&x.priority):null
   return {date:d,focus,minutes:light?20:Math.min(app.time||60,reduced?40:75),target:goal?'Цель «'+names[goal.skill][0]+'» · ступень '+goal.target:'',reduced,label:sessions[focus]||sessions[4],reason:adjacent?'Два дня подряд · лёгкая практика':reason+' · чередование полных программ'}
  })
 }
 return days.map((d,i)=>{
  const backToBack=i>0&&d===shiftDay(days[i-1],1)
  const light=backToBack||i>=2||(reduced&&i===1)||app.travel?.mode==='road'
  const firstUpper=upperFirst||(!skills.some(s=>s.priority)&&days.length===1&&seed%2!==0)
  const isUpper=i===0?firstUpper:!firstUpper
  let focus=light?4:isUpper?(balance?underused:slot2):practice&&seed%2===0?0:8
  if(!light&&app.travel){const travel=app.focus??12;focus=Number.isInteger(travel)&&sessions[travel]&&(required[travel]==null||gear.includes(required[travel]))?travel:4}
  const knownSets=priorSets(sessions7,focus)
  const trim=[6,7,8].includes(focus)&&(knownSets>=6||reduced)
  const minutes=light||focus===4?Math.min(20,app.time||20):Math.min(app.time||60,trim||reduced?40:60)
  const goal=isUpper?upper:skills.find(s=>s.i===0)
  const target=goal?.priority&&focus!==4&&!app.travel?'Цель «'+names[goal.skill][0]+'» · ступень '+goal.target:''
  return {date:d,focus,minutes,target,reduced:trim,label:focus===0?'База для данка':sessions[focus],reason:backToBack?'Два дня подряд · лёгкая практика':balance&&isUpper&&!light?reason+' · за 7 дней, отмеченные подходы на грудь '+chest+', на спину '+back:reason}
 })
}

// Preview reflects today's constraints. It never grants clearance for a future day.
export function previewDays(slots,p,checked){
 return slots.map(slot=>{
  const easy=!checked||p.energy===0||p.recent||p.pain.length>0||slot.focus===4
  const time=p.stop?0:easy?Math.min(slot.minutes,20):slot.minutes
  const ids=p.stop?[]:plan({...p,time,easy,reduced:slot.reduced,focus:easy?4:slot.focus,wall:false,jumpReady:false,approach:false})
  const notice=p.stop?'Отдых до повторной оценки':!checked?'До проверки самочувствия доступен лёгкий вариант':easy&&slot.focus!==4?'С учётом восстановления доступен лёгкий вариант':''
  return {...slot,notice,time,exercises:ids.map(i=>moves[i].name)}
 })
}
