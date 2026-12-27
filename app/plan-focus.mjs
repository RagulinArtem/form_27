import {required} from './training.mjs'
import {defaults,sessions} from './engine.mjs'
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
  return {i,stage,lastDate:lastDate||''}
 }).filter(x=>x.stage<5).sort((a,b)=>a.lastDate.localeCompare(b.lastDate)||a.stage-b.stage)
 const seed=Math.floor(Date.parse(days[0]||date)/604800000)
 const gear=Array.isArray(app.gear)?app.gear:[]
 const filter=list=>list.filter(f=>required[f]==null||gear.includes(required[f]))
 const upper=skills.find(x=>x.i!==0)
 const preferred=filter(upper?family[upper.i]:[6,7,9,13,16]),pool=preferred.length?preferred:filter([6,7,9,13,16,4])
 const upperFocus=pool[((seed+(upper?.stage||0))%pool.length+pool.length)%pool.length]??4
 const slot2=last?.focus===upperFocus&&pool.length>1?pool.find(f=>f!==upperFocus):upperFocus
 const reason=heavy?'Две тяжёлые тренировки за неделю':review.caution?'Учтены сон, дискомфорт и недавняя нагрузка':falling?'Снижение среднего веса · без прибавки объёма':practice?'Два занятия с подходами в комфортном темпе':'Базовый объём до следующей оценки'
 return days.map((d,i)=>{
  const backToBack=i>0&&d===shiftDay(days[i-1],1)
  const light=backToBack||i>=2||(reduced&&i===1)||app.travel?.mode==='road'
  let focus=light?4:i===0?practice&&seed%2===0?0:8:slot2
  if(!light&&app.travel){const travel=app.focus??12;focus=Number.isInteger(travel)&&sessions[travel]&&(required[travel]==null||gear.includes(required[travel]))?travel:4}
  const minutes=light||focus===4?Math.min(20,app.time||20):Math.min(app.time||60,reduced?40:60)
  return {date:d,focus,minutes,label:focus===0?'База для данка':sessions[focus],reason:backToBack?'Два дня подряд · лёгкая практика':reason}
 })
}
