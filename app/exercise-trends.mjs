import {latestRows} from './progress-report.mjs'
import {shiftDay,validDay} from './week-plan.mjs'
const units=new Set(['повт.','сек','мин'])
const numeric=(v,min,max)=>{
 if(typeof v!=='number'&&(typeof v!=='string'||!/^\d+(?:\.\d+)?$/.test(v.trim())))return null
 const n=Number(v)
 return Number.isFinite(n)&&n>=min&&n<=max?n:null
}
const weightLabel=kg=>kg===null?'внешний вес не указан':kg===0?'0 кг внешнего веса':kg+' кг внешнего веса'
// Recorded sets only. Unknown weights stay unknown, never silently zero.
export function exerciseSeries(rows,today,moves,days=90){
 if(!validDay(today)||![30,90,365].includes(days))return []
 const from=shiftDay(today,1-days),map=new Map()
 const source=latestRows(rows,today).filter(r=>r.kind==='activity'&&r.date>=from&&r.id).sort((a,b)=>b.date.localeCompare(a.date)||(Number(b.updated)||0)-(Number(a.updated)||0)||String(a.id).localeCompare(String(b.id)))
 for(const row of source){
  for(const entry of Array.isArray(row.work)?row.work:[]){
   const move=Number.isInteger(entry?.id)&&moves[entry.id]
   if(!move||!entry.done||!units.has(entry.unit)||!Array.isArray(entry.sets))continue
   for(const set of entry.sets){
    if(!set?.done)continue
    const n=numeric(set.n,0.01,999),kg=numeric(set.kg,0,2000)
    if(n===null||(entry.unit==='повт.'&&!Number.isInteger(n)))continue
    // Time-based movements do not have a weight input; reject unexpected nonzero weights.
    if(entry.unit!=='повт.'&&kg!==null&&kg!==0)continue
    const key=move.id+':'+entry.unit+':'+(entry.unit==='повт.'?(kg===null?'unknown':kg):'time')
    const group=map.get(key)||{key,moveId:move.id,name:move.name,unit:entry.unit,kg:entry.unit==='повт.'?kg:null,label:entry.unit==='повт.'?weightLabel(kg):entry.unit,comparable:entry.unit!=='повт.'||kg!==null,points:[]}
    let point=group.points.find(p=>p.id===row.id)
    if(!point){point={id:row.id,date:row.date,updated:Number(row.updated)||0,values:[],rpe:numeric(row.rpe,1,10),discomfort:Array.isArray(row.aches)?row.aches.length>0:null};group.points.push(point)}
    point.values.push(n)
    map.set(key,group)
   }
  }
 }
 return [...map.values()].map(g=>({...g,points:g.points.map(p=>({...p,best:Math.max(...p.values),sets:p.values.length,total:p.values.reduce((s,n)=>s+n,0)}))})).sort((a,b)=>a.name.localeCompare(b.name,'ru')||b.points[0].date.localeCompare(a.points[0].date)||a.key.localeCompare(b.key))
}
// Pick the newest logged session for each day, not the best session of that day.
export function distinctDays(series){
 const seen=new Set()
 return (series?.points||[]).filter(p=>{if(seen.has(p.date))return false;seen.add(p.date);return true})
}
export function compareSeries(series){
 const points=distinctDays(series)
 if(!series?.comparable||points.length<2)return null
 const [latest,previous]=points
 return {latest,previous,delta:latest.best-previous.best}
}
export function moveFeedback(rows,today,moves,moveId,config,currentAches=[]){
 const groups=exerciseSeries(rows,today,moves).filter(g=>g.moveId===moveId)
 if(!groups.length)return null
 const move=moves[moveId]
 const group=groups.slice().sort((a,b)=>b.points[0].date.localeCompare(a.points[0].date)||b.points[0].updated-a.points[0].updated||((b.kg??-1)-(a.kg??-1)))[0]
 const point=group.points[0],comparison=compareSeries(group)
 const constrained=!config||config.easy||config.recent||config.stop||config.pain?.length||currentAches?.length||move.risk?.includes('3')||['hand','bar','support','jump','aim','box','ball','mob','test'].includes(move.group)
 // High effort or reported discomfort is a reason for restraint, never an intensity prescription.
 const caution=constrained||point.discomfort===true||point.rpe===null||point.rpe>=8||comparison?.previous.discomfort===true||(comparison&&comparison.previous.rpe===null)||(comparison&&comparison.previous.rpe>=8)
 let note
 if(caution)note='Не повышай нагрузку по этим данным. Учитывай самочувствие, ограничения и технику.'
 else if(!group.comparable)note='Внешний вес не указан: не считаем эти подходы сопоставимыми по нагрузке.'
 else if(!comparison)note='Для сравнения нужны результаты на двух разных датах при той же записи веса и единице.'
 else if(comparison.delta>0)note='Записанный лучший подход выше предыдущего. Это не основание автоматически добавлять вес или объём.'
 else if(comparison.delta<0)note='Записанный лучший подход ниже предыдущего. Не пытайся компенсировать разницу дополнительной нагрузкой.'
 else note='Записанный лучший подход совпал с предыдущим. Сохрани контролируемую технику и запас.'
 return {group,point,comparison,note}
}
