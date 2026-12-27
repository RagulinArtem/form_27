import {validDay,shiftDay} from './week-plan.mjs'
import {recoverySummary,isRecoveryRecord,saunaSummary} from './recovery.mjs'
export function latestRows(rows,today){
 if(!validDay(today))throw new TypeError('Invalid report date')
 const map=new Map(),anonymous=[]
 for(const row of rows||[]){
  if(!row||typeof row!=='object')continue
  if(!row.id){anonymous.push(row);continue}
  const old=map.get(row.id);if(!old||(row.updated||0)>=(old.updated||0))map.set(row.id,row)
 }
 return [...map.values(),...anonymous].filter(x=>!x.deleted&&validDay(x.date)&&x.date<=today)
}
const first=(date,mode)=>mode==='year'?date.slice(0,4)+'-01-01':date.slice(0,7)+'-01'
function shiftPeriod(start,mode,delta){
 const t=new Date(start+'T00:00:00Z');if(mode==='year')t.setUTCFullYear(t.getUTCFullYear()+delta);else t.setUTCMonth(t.getUTCMonth()+delta)
 return t.toISOString().slice(0,10)
}
export function calendarRange(today,mode='month',offset=0){
 if(!validDay(today)||!['month','year'].includes(mode)||!Number.isInteger(offset)||offset>0||offset<-120)throw new RangeError('Invalid report period')
 const start=shiftPeriod(first(today,mode),mode,offset),end=shiftDay(shiftPeriod(start,mode,1),-1)
 return {start,end:end>today?today:end,partial:end>today}
}
function number(value,min,max){
 if(typeof value==='string'&&!/^\d+(?:\.\d+)?$/.test(value.trim()))return null
 if(typeof value!=='number'&&typeof value!=='string')return null
 const n=Number(value);return Number.isFinite(n)&&n>=min&&n<=max?n:null
}
const dayMillis=86400000
function averageDaily(rows,kind,key,min,max,threshold=1){
 const map=new Map()
 for(const x of rows.filter(x=>x.kind===kind).sort((a,b)=>(a.updated||0)-(b.updated||0))){const value=number(x[key],min,max);if(value!==null)map.set(x.date,value)}
 const a=[...map.values()];return {days:a.length,average:a.length>=threshold?a.reduce((s,n)=>s+n,0)/a.length:null,total:a.length?a.reduce((s,n)=>s+n,0):null}
}
export function periodReport(rows,today,mode='month',offset=0){
 const range=calendarRange(today,mode,offset),all=latestRows(rows,today),inside=all.filter(x=>x.date>=range.start&&x.date<=range.end),activities=inside.filter(x=>x.kind==='activity')
 const durations=activities.map(x=>number(x.min,1,1440)).filter(x=>x!==null),rpes=activities.map(x=>({min:number(x.min,1,1440),rpe:number(x.rpe,1,10)})).filter(x=>x.min!==null&&x.rpe!==null)
 const groups=new Map()
 for(const x of activities){const sport=typeof x.sport==='string'&&x.sport.trim()?x.sport.trim().slice(0,80):'Не указан';const row=groups.get(sport)||{sport,sessions:0,known:0,minutes:0};row.sessions++;const duration=number(x.min,1,1440);if(duration!==null){row.known++;row.minutes+=duration}groups.set(sport,row)}
 const dayCount=Math.round((Date.parse(range.end)-Date.parse(range.start))/dayMillis)+1
 const dailyWeight=averageDaily(inside,'measure','weight',1,500,3),dailySleep=averageDaily(inside,'measure','sleep',0.1,24,3),steps=averageDaily(inside,'steps','steps',0,1000000)
 return {...range,days:dayCount,sauna:saunaSummary(inside),recovery:recoverySummary(inside),sessions:activities.length,activeDays:new Set(activities.map(x=>x.date)).size,recordedDays:new Set(inside.filter(x=>['activity','measure','skill','steps','meal','knee'].includes(x.kind)||isRecoveryRecord(x)).map(x=>x.date)).size,knownMinutes:durations.length,minutes:durations.length?durations.reduce((s,n)=>s+n,0):null,knownRpe:rpes.length,load:rpes.length?rpes.reduce((s,x)=>s+x.min*x.rpe,0):null,steps,weight:dailyWeight,sleep:dailySleep,sports:[...groups.values()].sort((a,b)=>b.sessions-a.sessions||a.sport.localeCompare(b.sport))}
}
// All metrics are records of actual logged results, not estimates or test prescriptions.
export function personalRecords(rows,today,moves,skills,range=null){
 const all=latestRows(rows,today).filter(x=>!range||x.date>=range.start&&x.date<=range.end),best=new Map()
 function consider(key,value,row,label,unit,extra={}){
  const candidate={key,value,label,unit,date:row.date,id:row.id,...extra},old=best.get(key)
  if(!old||value>old.value||value===old.value&&(extra.reps||0)>(old.reps||0)||value===old.value&&(extra.reps||0)===(old.reps||0)&&candidate.date<old.date)best.set(key,candidate)
 }
 for(const row of all){
  if(row.kind==='activity'){
   for(const a of Array.isArray(row.work)?row.work:[]){
    const move=moves[a?.id];if(!move||!a.done||!Array.isArray(a.sets))continue
    for(const set of a.sets){if(!set?.done)continue;const n=number(set.n,0.01,999),kg=number(set.kg,0,2000);if(n===null)continue
     if(kg!==null&&kg>0&&(a.unit==='повт.'||!a.unit)&&Number.isInteger(n))consider('weight:'+a.id,kg,row,move.name,'кг',{reps:n,category:'strength'})
     else if(a.unit==='повт.'&&Number.isInteger(n)&&(kg===0||set.kg===''||set.kg==null))consider('reps:'+a.id,n,row,move.name,'повт.',{category:'reps'})
     else if(a.unit==='сек'&&(kg===null||kg===0))consider('hold:'+a.id,n,row,move.name,'с',{category:'hold'})
    }
   }
   // Longest logged distance per sport; never compare pace across unknown routes.
   const km=number(row.km,0.01,2000);if(km!==null&&typeof row.sport==='string'&&row.sport.trim())consider('distance:'+row.sport,km,row,row.sport,'км',{category:'distance'})
  }
  if(row.kind==='skill'&&Number.isInteger(row.skill)&&skills[row.skill]&&Number.isInteger(row.stage)&&row.stage>=0&&row.stage<=5){
   const value=number(row.value,0.01,10000),skill=skills[row.skill];if(value!==null){const stage=row.stage,level=stage?skill[3][stage-1]:'Начальный этап';consider('skill:'+row.skill+':'+stage,value,row,skill[0]+' · '+level,skill[1],{category:'skill'})}
  }
  if(row.kind==='measure'){const reach=number(row.reach,1,500),touch=number(row.touch,1,500);if(reach!==null&&touch!==null&&touch>=reach)consider('jump',touch-reach,row,'Разница касаний в одном замере','см',{category:'skill'})}
 }
 const order=['strength','reps','hold','skill','distance'];return [...best.values()].sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category)||a.label.localeCompare(b.label))
}
