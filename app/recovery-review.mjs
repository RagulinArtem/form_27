import {latestRows} from './progress-report.mjs'
import {validDay,shiftDay} from './week-plan.mjs'
import {recoverySummary} from './recovery.mjs'
const keys=['kcal','p','f','c']
const max={kcal:50000,p:5000,f:5000,c:5000}
function value(v,min,limit){
 if(typeof v!=='number'&&(typeof v!=='string'||!/^\d+(?:\.\d+)?$/.test(v.trim())))return null
 const n=Number(v)
 return Number.isFinite(n)&&n>=min&&n<=limit?n:null
}
const ascending=(a,b)=>(Number(a.updated)||0)-(Number(b.updated)||0)||String(a.id).localeCompare(String(b.id))
export const foodDayId=date=>'food-day-'+date
// Derive the marker from the exact meal revisions. Editing, adding or deleting
// a meal invalidates the previous confirmation, including across devices.
function dayFood(all,date){
 const meals=all.filter(r=>r.kind==='meal'&&r.date===date)
 const totals=Object.fromEntries(keys.map(k=>{
  const numbers=meals.map(m=>value(m[k],0,max[k])).filter(x=>x!==null)
  return [k,{known:numbers.length,value:numbers.length?numbers.reduce((a,b)=>a+b,0):null}]
 }))
 const eligible=meals.length>0&&meals.length<=100&&meals.every(m=>typeof m.id==='string'&&/^[a-z0-9_-]{1,64}$/i.test(m.id)&&!(m.missing?.length>0))&&keys.every(k=>totals[k].known===meals.length)
 const signature=eligible?JSON.stringify(meals.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(m=>[m.id,Number(m.updated)||0,...keys.map(k=>value(m[k],0,max[k]))])):null
 const marker=all.find(r=>r.id===foodDayId(date)&&r.kind==='food-day'&&r.date===date&&r.complete===true)
 const complete=!!(signature&&marker?.signature===signature)
 return {date,meals:meals.length,totals,eligible,signature,complete,marked:!!marker,state:complete?'complete':marker?'changed':meals.length?'partial':'empty'}
}
export function foodDayState(rows,date,today){
 if(!validDay(date)||!validDay(today)||date>today)throw new RangeError('Дата вне дневника')
 return dayFood(latestRows(rows,today),date)
}
export function confirmFoodDay(rows,date,today){
 const state=foodDayState(rows,date,today)
 if(!state.eligible)throw new RangeError('Нужны записи с КБЖУ без неразобранных ингредиентов (до 100 записей за день).')
 return {id:foodDayId(date),date,kind:'food-day',complete:true,signature:state.signature}
}
export function clearFoodDay(date,today){
 if(!validDay(date)||!validDay(today)||date>today)throw new RangeError('Дата вне дневника')
 return {id:foodDayId(date),date,kind:'food-day',deleted:true}
}
function lastNumber(records,key,min,limit){
 for(const r of records.slice().sort(ascending).reverse()){
  const n=value(r[key],min,limit);if(n!==null)return {value:n,id:r.id||null}
 }
 return {value:null,id:null}
}
function oneDay(all,date){
 const items=all.filter(r=>r.date===date)
 const acts=items.filter(r=>r.kind==='activity'),measures=items.filter(r=>r.kind==='measure'),checks=items.filter(r=>r.kind==='knee')
 const recovery=recoverySummary(items)
 const mins=acts.map(r=>value(r.min,1,1440)).filter(x=>x!==null),rpes=acts.map(r=>value(r.rpe,1,10)).filter(x=>x!==null)
 const discomfort=acts.some(r=>Array.isArray(r.aches)&&r.aches.length>0)||checks.some(r=>r.level>0||r.worse===true)
 const observed=acts.some(r=>Array.isArray(r.aches))||checks.some(r=>Number.isInteger(r.level)&&r.level>=0&&r.level<=2)
 return {date,food:dayFood(all,date),recovery,sauna:recovery.sauna,sessions:acts.length,minutes:mins.length?mins.reduce((a,b)=>a+b,0):null,knownMinutes:mins.length,maxRpe:rpes.length?Math.max(...rpes):null,knownRpe:rpes.length,sleep:lastNumber(measures,'sleep',0.1,24),weight:lastNumber(measures,'weight',1,500),discomfort:discomfort?'reported':observed?'not-reported':'unknown',activityIds:acts.map(r=>r.id).filter(Boolean)}
}
function period(days){
 const confirmed=days.filter(d=>d.food.complete)
 const average=arr=>({days:arr.length,value:arr.length>=3?arr.reduce((s,n)=>s+n,0)/arr.length:null})
 return {foodLoggedDays:days.filter(d=>d.food.meals>0).length,foodCompleteDays:confirmed.length,
  kcal:average(confirmed.map(d=>d.food.totals.kcal.value)),protein:average(confirmed.map(d=>d.food.totals.p.value)),
  sleep:average(days.map(d=>d.sleep.value).filter(x=>x!==null)),weight:average(days.map(d=>d.weight.value).filter(x=>x!==null)),
  recovery:Object.fromEntries(Object.keys(days[0].recovery).map(method=>[method,{sessions:days.reduce((s,d)=>s+d.recovery[method].sessions,0),minutes:days.some(d=>d.recovery[method].minutes!==null)?days.reduce((s,d)=>s+(d.recovery[method].minutes||0),0):null}])),
  saunaSessions:days.reduce((s,d)=>s+d.sauna.sessions,0),saunaMinutes:days.some(d=>d.sauna.sessions)?days.reduce((s,d)=>s+(d.sauna.minutes||0),0):null,
  sessions:days.reduce((s,d)=>s+d.sessions,0),activeDays:days.filter(d=>d.sessions>0).length,discomfortDays:days.filter(d=>d.discomfort==='reported').length,observedDays:days.filter(d=>d.discomfort!=='unknown').length}
}
export function recoveryReview(rows,today){
 const all=latestRows(rows,today),days=Array.from({length:14},(_,i)=>oneDay(all,shiftDay(today,-i)))
 const current=period(days.slice(0,7)),previous=period(days.slice(7))
 // Differences describe only recorded samples; no predicted recovery, calorie
 // expenditure, energy balance, or recommendation to alter goals.
 const delta=Object.fromEntries(['sleep','weight','kcal','protein'].map(k=>[k,current[k].value!==null&&previous[k].value!==null?current[k].value-previous[k].value:null]))
 return {days:days.slice(0,7),current,previous,delta}
}
