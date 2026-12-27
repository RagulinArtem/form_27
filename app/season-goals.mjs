import {validDay,shiftDay} from './week-plan.mjs'
import {latestRows} from './progress-report.mjs'
import {exerciseSeries} from './exercise-trends.mjs'
import {skills,moves} from './engine.mjs'
export const goalId='season-goals-2027'
const optional=(v,min,max,int=false)=>{
 if(v===null||v===undefined||v==='')return null
 if(typeof v!=='number'&&!(typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)))throw RangeError('Проверь целевые значения.')
 const n=Number(v)
 if(!Number.isFinite(n)||n<min||n>max||(int&&!Number.isInteger(n)))throw RangeError('Проверь целевые значения.')
 return n
}
export function seasonGoalRecord(values,date){
 if(!validDay(date)||!validDay(values?.deadline)||values.deadline<'2027-01-01'||values.deadline>'2027-12-31'||values.deadline<date)throw RangeError('Выбери срок в 2027 году.')
 let skillTargets=values.skillTargets
 if(!Array.isArray(skillTargets)||skillTargets.length!==skills.length)throw RangeError('Проверь цели навыков.')
 skillTargets=skillTargets.map(n=>optional(n,1,5,true))
 const weightTarget=optional(values.weightTarget,1,500),benchKg=optional(values.benchKg,1,500),benchReps=optional(values.benchReps,1,50,true),daysPerWeek=optional(values.daysPerWeek,1,7,true)
 if((benchKg===null)!==(benchReps===null))throw RangeError('Для жима нужны вес и повторы.')
 if(!skillTargets.some(x=>x!==null)&&weightTarget===null&&benchKg===null&&daysPerWeek===null)throw RangeError('Укажи хотя бы одну личную цель.')
 return {id:goalId,kind:'season-goals',date,deadline:values.deadline,skillTargets,weightTarget,benchKg,benchReps,daysPerWeek}
}
export function readSeasonGoals(rows,today){
 const row=latestRows(rows,today).find(x=>x.id===goalId&&x.kind==='season-goals')
 if(!row)return null
 try{return {...seasonGoalRecord(row,row.date),updated:row.updated}}catch{return null}
}
const newest=(a,b)=>b.date.localeCompare(a.date)||(Number(b.updated)||0)-(Number(a.updated)||0)
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
export function goalProgress(rows,today,goal){
 const all=latestRows(rows,today).sort(newest)
 const weight=all.find(r=>(r.kind==='measure'||r.id==='benchmark-001')&&finite(r.weight,1,500))
 const skillProgress=skills.map(([label],i)=>{
  const mark=all.find(r=>r.kind==='skill'&&r.skill===i&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=5),target=goal?.skillTargets[i]??null
  return {i,label,target,actual:mark?.stage??null,date:mark?.date??null,id:mark?.id??null,reached:target!==null&&mark?mark.stage>=target:null}
 })
 let bench=null
 if(goal?.benchReps){
  // Compare only a single recorded set meeting the user-chosen repetition
  // count, with a known positive external weight. Never estimate 1RM.
  const groups=exerciseSeries(all,today,moves,365).filter(g=>g.moveId===12&&g.unit==='повт.'&&g.comparable&&g.kg>0)
  const candidates=groups.flatMap(g=>g.points.filter(p=>p.best>=goal.benchReps).map(p=>({...p,kg:g.kg}))).sort((a,b)=>b.kg-a.kg||newest(a,b))
  const best=candidates[0];if(best)bench={kg:best.kg,reps:best.best,date:best.date,id:best.id,reached:best.kg>=goal.benchKg}
 }
 const blocks=Array.from({length:4},(_,i)=>{
  const end=shiftDay(today,-7*i),start=shiftDay(end,-6)
  return new Set(all.filter(r=>r.kind==='activity'&&r.date>=start&&r.date<=end).map(r=>r.date)).size
 })
 return {weight:weight?{value:weight.weight,date:weight.date,id:weight.id}:null,skills:skillProgress,bench,blocks,rhythm:goal?.daysPerWeek?blocks.filter(n=>n>=goal.daysPerWeek).length:null}
}
export function goalContext(goal,progress){
 if(!goal)return null
 const parts=['Пользовательские цели до '+goal.deadline+'. Это намерения, а не назначения нагрузки.']
 if(goal.weightTarget!==null)parts.push('Целевой вес '+goal.weightTarget+' кг; '+(progress.weight?'последняя запись '+progress.weight.value+' кг от '+progress.weight.date:'нет замера'))
 if(goal.benchKg!==null)parts.push('Жим '+goal.benchKg+' кг × '+goal.benchReps+' повт.; '+(progress.bench?'лучший известный подход при не меньшем количестве повторов '+progress.bench.kg+' кг × '+progress.bench.reps:'нет сопоставимого подхода'))
 if(goal.daysPerWeek!==null)parts.push('Желаемый ритм '+goal.daysPerWeek+' дней в неделю; '+progress.rhythm+'/4 семидневных периодов с внесённым ритмом')
 for(const s of progress.skills.filter(s=>s.target!==null))parts.push(s.label+': цель ступень '+s.target+'/5; '+(s.actual===null?'нет отметки':'запись '+s.actual+'/5'))
 return parts.join('; ')
}
export function appendGoals(refs,goal,progress,enabled){
 const context=enabled&&goalContext(goal,progress);if(!context)return refs
 const result=[...refs,{id:Math.max(0,...refs.map(r=>Number.isInteger(r.id)?r.id:0))+1,title:'Мои цели сезона 2027',text:context}]
 return result.length<=16&&JSON.stringify(result).length<=8500?result:refs
}
