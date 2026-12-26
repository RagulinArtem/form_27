const DAY = 86400000
export function validDay(date){
 return typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date
}
export function shiftDay(date,offset){
 if(!validDay(date)||!Number.isInteger(offset))throw new TypeError('Invalid day')
 return new Date(Date.parse(date)+offset*DAY).toISOString().slice(0,10)
}
export function monday(date){return shiftDay(date,-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7))}
export function weekDays(start){if(!validDay(start)||monday(start)!==start)throw new TypeError('Expected Monday');return Array.from({length:7},(_,i)=>shiftDay(start,i))}
export function planId(start){return 'week-plan-'+weekDays(start)[0]}
export function readWeekPlan(rows,start){
 const id=planId(start), row=(rows||[]).filter(x=>x?.id===id).sort((a,b)=>(b.updated||0)-(a.updated||0))[0]
 if(!row||row.deleted||row.kind!=='week-plan'||row.date!==start||!Array.isArray(row.days))return null
 const days=weekDays(start).filter(d=>row.days.includes(d));if(days.length<1||days.length>3)return null
 return {...row,days}
}
// Calendar intent only. Never prescribes training, intensity, or readiness.
export function confirmedWeekPlan(start,dates,today,previous=null){
 if(!validDay(today)||!Array.isArray(dates))throw new TypeError('Invalid plan')
 const options=weekDays(start)
 if(start!==monday(today)&&start!==shiftDay(monday(today),7))throw new RangeError('Plan outside current/next week')
 const days=[...new Set(dates)].sort()
 if(days.length<1||days.length>3||days.some(d=>!options.includes(d)))throw new RangeError('Choose 1–3 days in the week')
 const locked=(previous?.days||[]).filter(d=>options.includes(d)&&d<today)
 if(days.filter(d=>d<today).join()!==locked.slice().sort().join())throw new RangeError('Past slots cannot be edited')
 return {id:planId(start),kind:'week-plan',date:start,days}
}
export function slotStatuses(plan,rows,today){
 if(!plan)return []
 const logged=new Set((rows||[]).filter(x=>x?.kind==='activity'&&!x.deleted&&validDay(x.date)&&x.date<=today).map(x=>x.date))
 return plan.days.map(date=>({date,status:logged.has(date)?'logged':date<today?'unlogged':date===today?'today':'upcoming'}))
}
