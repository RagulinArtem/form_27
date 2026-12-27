import {validDay} from './week-plan.mjs'
const asleep=new Set(['HKCategoryValueSleepAnalysisAsleep','HKCategoryValueSleepAnalysisAsleepUnspecified','HKCategoryValueSleepAnalysisAsleepCore','HKCategoryValueSleepAnalysisAsleepDeep','HKCategoryValueSleepAnalysisAsleepREM'])
const awake='HKCategoryValueSleepAnalysisAwake'
const MIN=60000
// Apple Health export includes local wall time with explicit offset. Convert
// to an instant before duration calculation; retain the recorded local day.
function parseStamp(value){
 const a=value.match(/^(\d{4}-\d\d-\d\d) (\d\d):(\d\d):(\d\d) ([+-]\d\d):?(\d\d)$/)
 if(!a||!validDay(a[1])||+a[2]>23||+a[3]>59||+a[4]>59||+a[5].slice(1)>14||+a[6]>59)return null
 const ms=Date.parse(a[1]+'T'+a[2]+':'+a[3]+':'+a[4]+a[5]+':'+a[6])
 return Number.isFinite(ms)?{ms,day:a[1]}:null
}
export function sleepSample(tag,today){
 const attr=k=>tag.match(new RegExp('\\b'+k+'="([^"]*)"'))?.[1]||''
 const val=attr('value')
 if(!asleep.has(val)&&val!==awake)return null
 const start=parseStamp(attr('startDate')),end=parseStamp(attr('endDate'))
 if(!start||!end||end.ms<=start.ms||end.ms-start.ms>24*60*MIN||end.day>today)return null
 return {source:attr('sourceName').slice(0,100)||'Здоровье',start:start.ms,end:end.ms,startDay:start.day,endDay:end.day,asleep:asleep.has(val)}
}
function merged(intervals){
 const result=[]
 for(const item of intervals.slice().sort((a,b)=>a.start-b.start||a.end-b.end)){
  const prev=result.at(-1)
  if(prev&&item.start<=prev.end){if(item.end>prev.end){prev.end=item.end;prev.endDay=item.endDay}}
  else result.push({...item})
 }
 return result
}
// Never add overlapping stages or known awake time. Treat nearby intervals
// (≤90 min pause) as an episode, sum only observed sleep, assign its actual
// duration to the ending local date. This is a conservative diary heuristic,
// not an inference about sleep quality or a medical metric.
export function dailySleep(samples,today){
 const result=new Map(),sleep=merged(samples.filter(x=>x.asleep)),wake=merged(samples.filter(x=>!x.asleep)),pieces=[]
 let j=0
 for(const s of sleep){
  while(j<wake.length&&wake[j].end<=s.start)j++
  let start=s.start,startDay=s.startDay
  for(let i=j;i<wake.length&&wake[i].start<s.end;i++){
   const w=wake[i]
   if(w.start>start)pieces.push({start,end:Math.min(w.start,s.end),startDay,endDay:w.startDay})
   if(w.end>start){start=w.end;startDay=w.endDay}
   if(start>=s.end)break
  }
  if(start<s.end)pieces.push({start,end:s.end,startDay,endDay:s.endDay})
 }
 let episode=null
 function flush(){if(!episode||!validDay(episode.day)||episode.day>today)return;result.set(episode.day,(result.get(episode.day)||0)+episode.ms)}
 for(const s of pieces){
  if(!episode||s.start-episode.end>90*MIN){flush();episode={end:s.end,day:s.endDay,ms:s.end-s.start}}
  else{episode.ms+=s.end-s.start;episode.end=s.end;episode.day=s.endDay}
 }
 flush()
 return new Map([...result].map(([day,ms])=>[day,Math.round(ms/MIN)]).filter(([,min])=>min>=6&&min<=1440))
}
