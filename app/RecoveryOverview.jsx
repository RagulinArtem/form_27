'use client'
import React,{useState} from 'react'
import {CheckCircle2,CalendarDays,HeartPulse} from 'lucide-react'
import {recoveryMethods,recoveryLabel} from './recovery.mjs'
import {foodDayState,confirmFoodDay,clearFoodDay,recoveryReview} from './recovery-review.mjs'
const fmt=(n,d=1)=>n===null||n===undefined?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:d})
const dt=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})
const foodLabel={complete:'Подтверждён',partial:'Не подтверждён',changed:'Изменился · проверь',empty:'Нет записей'}
export function FoodDayStatus({rows,date,today,write,toast}){
 const [busy,B]=useState(false),state=foodDayState(rows,date,today)
 async function save(clear=false){if(busy)return;B(true);try{const record=clear?clearFoodDay(date,today):confirmFoodDay(rows,date,today);await write([record]);toast(clear?'Отметка снята':'День питания подтверждён')}catch(e){toast(e instanceof RangeError?e.message:'Не удалось сохранить отметку')}finally{B(false)}}
 return <div className="progress-review" style={{marginTop:16}}>
 <div className="row flex"><strong><CheckCircle2 size={17}/> Полнота дневника: {foodLabel[state.state]}</strong><small>{state.meals} зап.</small></div>
 <p>{state.complete?'Ты подтвердил, что внёс все приёмы пищи. Оценки КБЖУ всё равно приблизительные.':state.state==='changed'?'После отметки записи изменились. Подтверди день снова, если всё внесено.':'Отметь день только когда внёс всё питание. Неполные записи не считаются фактическим суточным потреблением.'}</p>
 <div className="actions flex">{!state.complete&&<button type="button" className="primary" disabled={busy||!state.eligible} onClick={()=>save()}>Всё питание внесено</button>}{state.marked&&<button type="button" disabled={busy} onClick={()=>save(true)}>Снять отметку</button>}</div>
 {!state.eligible&&state.meals>0&&<small>Проверь КБЖУ и неразобранные ингредиенты во всех записях.</small>}
 </div>
}
export default function RecoveryOverview({rows,today,onFood,onOpen,onMeasure,onRecovery}){
 const r=recoveryReview(rows,today),m=r.current,prior=r.previous
 const metrics=[['Сон','sleep','ч'],['Вес','weight','кг'],['Калории','kcal','ккал'],['Белок','protein','г']]
 const fmtDelta=(v,u)=>v===null?'—':(v>0?'+':'')+fmt(v,u==='кг'?2:1)+' '+u
 const openId=id=>{const row=rows.find(x=>x.id===id&&!x.deleted);if(row)onOpen(row)}
 return <section className="progress-review"><div className="row flex"><h3><CalendarDays size={18}/> Восстановление, тренировки и питание</h3><button type="button" onClick={()=>onMeasure(today)}>Добавить замер</button></div>
 <p>Последние 7 дней рядом с предыдущими 7. Пустые дни неизвестны. Средние только по трём и более записанным дням; по питанию только по подтверждённым полным дням.</p>
 <div className="report-metrics"><div><b>{m.sessions} / {prior.sessions}</b><small>Записей тренировок · сейчас / раньше</small></div><div><b>{m.foodCompleteDays}/7</b><small>Дней питания подтверждено · {m.foodLoggedDays} с записями</small></div><div><b>{m.discomfortDays}/{m.observedDays}</b><small>Дней с дискомфортом / с отметками</small></div><div><b>{m.sleep.days}/7</b><small>Дней с замерами сна</small></div></div>
 <div className="row flex"><h4><HeartPulse size={16}/> Отдых и восстановление</h4><button type="button" onClick={()=>onRecovery(today)}>Записать отдых</button></div>{Object.keys(recoveryMethods).map(method=><div className="line" key={method}><span>{recoveryLabel(method)}<small>{m.recovery[method].sessions} / {prior.recovery[method].sessions} зап. · сейчас / раньше</small></span><b>{method==='rest'?'—':fmt(m.recovery[method].minutes)+' / '+fmt(prior.recovery[method].minutes)+' мин'}</b></div>)}
 <h4>Две недели · средние по имеющимся записям</h4>
 {metrics.map(([label,key,unit])=><div key={key} className="line"><span>{label}<small>{m[key].days} / {prior[key].days} дней с данными</small></span><div style={{textAlign:'right'}}><b>{fmt(m[key].value,key==='weight'?2:1)} / {fmt(prior[key].value,key==='weight'?2:1)} {unit}</b><small>Разница: {fmtDelta(r.delta[key],unit)}</small></div></div>)}
 <small>Это сравнение дневников, не причинная связь, не оценка дефицита калорий и не диагноз восстановления. Цели и нагрузка не меняются автоматически.</small>
 <h4>7 дней по датам</h4>
 {r.days.map(d=><details key={d.date} style={{padding:'8px 0'}}><summary>{dt(d.date)} · {d.sessions?d.sessions+' тренировок':'нет записей тренировок'} · сон {d.sleep.value===null?'—':fmt(d.sleep.value)+' ч'} · питание {foodLabel[d.food.state].toLowerCase()}</summary>
 <p>Записано: {fmt(d.food.totals.kcal.value)} ккал · {fmt(d.food.totals.p.value)} г белка.{!d.food.complete?' Дневник не подтверждён.':''}</p>
 <p>Длительность: {d.minutes===null?'—':fmt(d.minutes)+' мин'} ({d.knownMinutes}/{d.sessions} записей). Максимальный записанный RPE: {fmt(d.maxRpe)}. {d.discomfort==='reported'?'Дискомфорт отмечен.':d.discomfort==='not-reported'?'В имеющихся отметках дискомфорт не указан.':'Нет отметки дискомфорта.'}</p>
 <p>Отдых: {Object.entries(d.recovery).filter(([,r])=>r.sessions).map(([method,r])=>recoveryLabel(method)+(r.minutes?' · '+fmt(r.minutes)+' мин':'')).join(' / ')||'нет записей'}.</p>
 <div className="actions flex">{Object.entries(d.recovery).flatMap(([method,r])=>r.ids.map((id,i)=><button type="button" key={id} onClick={()=>openId(id)}>{recoveryLabel(method)} {i+1}</button>))}<button type="button" onClick={()=>onRecovery(d.date)}>Записать отдых</button><button type="button" onClick={()=>onFood(d.date)}>Дневник питания</button>{d.sleep.id?<button type="button" onClick={()=>openId(d.sleep.id)}>Замер сна</button>:<button type="button" onClick={()=>onMeasure(d.date)}>Добавить замер</button>}{d.activityIds.slice(0,4).map((id,i)=><button type="button" key={id} onClick={()=>openId(id)}>Тренировка {i+1}</button>)}</div></details>)}
 </section>
}
