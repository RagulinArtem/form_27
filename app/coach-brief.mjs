import {latestRows} from './progress-report.mjs'
import {recoveryReview} from './recovery-review.mjs'
import {exerciseSeries,compareSeries} from './exercise-trends.mjs'
import {monday,shiftDay,readWeekPlan,slotStatuses} from './week-plan.mjs'
import {moves} from './engine.mjs'

const byDate=(a,b)=>b.date.localeCompare(a.date)||(Number(b.updated)||0)-(Number(a.updated)||0)
const sourceIds=items=>[...new Set(items.map(x=>x.id).filter(Boolean))]
// A factual, local review. Counts are coverage of the journal, never a diagnosis
// or a prediction of readiness. Readiness comes only from the existing plan.
export function coachBrief(rows,today,plan){
 const all=latestRows(rows,today),from=shiftDay(today,-27),recent=all.filter(x=>x.date>=from)
 const acts=recent.filter(x=>x.kind==='activity').sort(byDate),week=recoveryReview(all,today)
 const blocks=Array.from({length:4},(_,i)=>{
  const end=shiftDay(today,-7*i),start=shiftDay(end,-6),items=acts.filter(x=>x.date>=start&&x.date<=end)
  return {start,end,sessions:items.length,days:new Set(items.map(x=>x.date)).size,ids:sourceIds(items)}
 })
 const current=week.current, sleep=week.days.find(d=>d.sleep.value!==null)?.sleep??null
 const weekStart=monday(today)
 const calendar=readWeekPlan(rows,weekStart)
 const slots=slotStatuses(calendar,all,today)
 const elapsed=slots.filter(s=>s.date<today),logged=elapsed.filter(s=>s.status==='logged').length
 const comparisons=exerciseSeries(all,today,moves,90).map(group=>({group,comparison:compareSeries(group)})).filter(x=>x.comparison&&x.comparison.latest.date>=from)
  .sort((a,b)=>b.comparison.latest.date.localeCompare(a.comparison.latest.date)||b.comparison.latest.updated-a.comparison.latest.updated)
 const used=new Set(),trends=[]
 for(const {group,comparison:c} of comparisons){
  if(used.has(group.moveId))continue
  used.add(group.moveId)
  trends.push({name:group.name,label:group.label,unit:group.unit,latest:c.latest.best,previous:c.previous.best,delta:c.delta,latestDate:c.latest.date,previousDate:c.previous.date,ids:[c.latest.id,c.previous.id],caution:c.latest.discomfort!==false||c.previous.discomfort!==false||c.latest.rpe===null||c.previous.rpe===null||c.latest.rpe>=8||c.previous.rpe>=8})
  if(trends.length===4)break
 }
 const checks=all.filter(r=>r.kind==='knee'&&r.date===today).sort(byDate)
 const todayCheck=checks[0]??null
 const status=plan?.stop?'rest':!todayCheck?'check':plan?.easy||plan?.recent||plan?.pain?.length?'easy':plan?'planned':'unknown'
 const decisions={rest:'Отдых: действуют ограничения текущего плана.',check:'Сначала отметь сегодняшнее самочувствие.',easy:'Только облегчённый вариант или отдых по текущим ограничениям.',planned:'Следуй текущему плану и проверке самочувствия. Не повышай нагрузку автоматически.',unknown:'Сверь сегодняшний план и отметку самочувствия.'}
 const notes=[]
 if(current.discomfortDays)notes.push('В журнале за 7 дней отмечен дискомфорт: '+current.discomfortDays+' дн. из '+current.observedDays+' с отметками.')
 if(current.sleep.days<3)notes.push('Недостаточно замеров сна для среднего: '+current.sleep.days+' из 7 дней.')
 if(current.foodCompleteDays<7)notes.push('Питание подтверждено только за '+current.foodCompleteDays+' из 7 дней. Неполные дни не считаются нулевым потреблением.')
 if(!trends.length)notes.push('Для сравнения подходов нужны две даты с одинаковым известным весом и единицей.')
 return {today,from,blocks,stableWeeks:blocks.filter(b=>b.days>=2).length,observedDays:new Set(acts.map(x=>x.date)).size,
  current,stepsDays:new Set(recent.filter(x=>x.kind==='steps'&&x.date>=shiftDay(today,-6)&&Number.isInteger(x.steps)&&x.steps>=0).map(x=>x.date)).size,sleep,sleepDay:week.days.find(d=>d.sleep.value!==null)?.date??null,calendar:calendar?{days:slots.length,elapsed:elapsed.length,logged,slots}:null,
  trends,status,decision:decisions[status],notes,ids:sourceIds(acts),checkId:todayCheck?.id??null}
}
// Only aggregate values and bounded comparable results, not raw diary notes.
export function briefReference(brief){
 const b=brief.current
 return [
  'Последние 28 дней: '+brief.observedDays+' дней с записями активности; '+brief.stableWeeks+'/4 семидневных периодов с ≥2 различными днями активности. Пропуски неизвестны.',
  '7 дней: '+b.sessions+' записей тренировок; сон '+(b.sleep.value===null?'нет среднего':b.sleep.value.toFixed(1)+' ч')+' ('+b.sleep.days+' дней); питание подтверждено '+b.foodCompleteDays+'/7 дней, шаги '+brief.stepsDays+'/7 дней.',
  brief.calendar?'Прошедших запланированных дат: '+brief.calendar.elapsed+', с любой записью активности: '+brief.calendar.logged+'. Это не выполнение конкретной программы.':'Текущая неделя без подтверждённых дат.',
  ...brief.trends.slice(0,3).map(t=>t.name+' ('+t.label+'): '+t.previous+' → '+t.latest+' '+t.unit+' на разных датах '+t.previousDate+' / '+t.latestDate+'.'+(t.caution?' Недостаточно данных или отмечена тяжесть/дискомфорт.':'')),
  'Текущий план: '+brief.decision
 ].join(' ')
}
export function appendBrief(refs,brief,enabled){
 if(!enabled)return refs
 const item={id:Math.max(0,...refs.map(r=>Number.isInteger(r.id)?r.id:0))+1,title:'Локальный разбор дневника · 28 дней',text:briefReference(brief)}
 const result=[...refs,item]
 return result.length<=16&&JSON.stringify(result).length<=8500?result:refs
}
