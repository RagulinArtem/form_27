import {latestRows} from './progress-report.mjs'
import {shiftDay} from './week-plan.mjs'
export const regions=[['shoulders','Плечи'],['chest','Грудь'],['back','Спина'],['arms','Руки'],['core','Корпус'],['hips','Таз и ягодицы'],['thighs','Бёдра'],['calves','Голени']]
// Broad movement associations, not anatomy, medical load or isolated muscle activation.
const groups={push:['chest','arms'],pull:['back','arms'],shoulder:['shoulders'],arms:['arms'],triceps:['arms'],legs:['thighs','hips'],hinge:['hips','thighs'],hips:['hips'],calf:['calves'],core:['core'],side:['core'],bar:['back','arms'],hand:['shoulders','arms','core'],support:['arms','core'],jump:['thighs','hips','calves']}
// Known exceptions to movement-family grouping; historical ID stability is preserved.
const specific={2:[],18:['back'],26:['back'],27:['back'],31:['arms','shoulders'],32:['core'],33:[],34:[],37:['chest','arms'],38:['chest','arms'],40:['chest'],42:['core','arms'],43:['core','arms'],60:['back'],66:['back','arms'],68:['core'],101:['chest','arms','shoulders'],104:['core','arms'],107:['core','arms']}
export function moveRegions(move){return move?(specific[move.id]??groups[move.group]??[]):[]}
export function bodyMap(rows,today,days,moves){
 if(![7,30,90].includes(days))throw new RangeError('Invalid body map period')
 const start=shiftDay(today,1-days),activity=latestRows(rows,today).filter(x=>x.kind==='activity'&&x.date>=start),stats=Object.fromEntries(regions.map(([id,label])=>[id,{id,label,sets:0,exercises:0,unquantified:0,dates:new Set(),sources:new Map()}]))
 let noDetails=0,unmapped=0,completed=0,knownSets=0
 for(const row of activity){
  const work=Array.isArray(row.work)?row.work.filter(w=>w?.done):[]
  if(!work.length){noDetails++;continue}
  for(const item of work){
   completed++;const move=moves[item.id],targets=moveRegions(move),count=(Array.isArray(item.sets)?item.sets:[]).filter(s=>s?.done===true).length
   knownSets+=count
   if(!targets.length){unmapped++;continue}
   for(const id of targets){const r=stats[id];r.sets+=count;r.exercises++;r.unquantified+=count===0?1:0;r.dates.add(row.date)
    const key=row.id||row.date+':'+item.id,source=r.sources.get(key)||{id:row.id,date:row.date,exercises:[],sets:0,unquantified:0};source.exercises.push(move.name);source.sets+=count;source.unquantified+=count===0?1:0;r.sources.set(key,source)
   }
  }
 }
 return {start,end:today,activities:activity.length,noDetails,unmapped,completed,knownSets,regions:Object.values(stats).map(r=>({...r,days:r.dates.size,dates:[...r.dates].sort(),sources:[...r.sources.values()].sort((a,b)=>b.date.localeCompare(a.date))}))}
}
