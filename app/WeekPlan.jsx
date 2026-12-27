'use client'
import React,{useState} from 'react'
import {CalendarDays,Check,Save} from 'lucide-react'
import {confirmedWeekPlan,slotStatuses,weekDays} from './week-plan.mjs'
const fmt=date=>new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short'})
const labels={logged:'Есть запись активности',unlogged:'Нет записи',today:'Запланировано сегодня',upcoming:'Предварительно'}
export default function WeekPlan({start,today,stored,suggested=[],rows,caution,preview,onSave,onRemove}){
 const [days,setDays]=useState(stored?.days||suggested),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const changed=days.join()!==stored?.days?.join(),available=weekDays(start),editable=available.some(date=>date>=today)
 async function save(){setBusy(true);setError('');try{await onSave(confirmedWeekPlan(start,days,today,stored))}catch(e){setError(e instanceof RangeError?'Выбери от одного до трёх дат, оставив прошедшие дни без изменений.':'Не удалось сохранить план. Повтори попытку.')}finally{setBusy(false)}}
 async function remove(){setBusy(true);setError('');try{await onRemove(stored)}catch{setError('Не удалось отменить план.')}finally{setBusy(false)}}
 return <div className="week-plan stack"><div className="row"><strong><CalendarDays size={16}/> {start<=today?'Текущая неделя':'Следующая неделя'}</strong><small>{stored?'Подтверждён':'Предложение'}</small></div>
 {stored&&slotStatuses(stored,rows,today).map(slot=><div key={slot.date} className="line"><b>{fmt(slot.date)}</b><span>{labels[slot.status]}</span></div>)}
 <p>Выбери 1–3 удобных дня. Это календарь намерений, а не назначение нагрузки. Запись активности не доказывает выполнение программы.</p>
 {caution&&<p role="status">Есть сигналы для восстановления: сегодня не повышай нагрузку. Можно перенести день или отдохнуть.</p>}{days.length>0&&preview&&<details><summary>Предварительная программа по выбранным датам</summary>{preview(days).map(slot=><div className="line" key={slot.date}><span>{fmt(slot.date)} · {slot.label}<small>{[slot.target,slot.reason,slot.notice].filter(Boolean).join(' · ')}</small><small>{slot.exercises?.join(' · ')}</small></span><b>{slot.minutes} мин</b></div>)}<small>Это проект календаря, а не подтверждение готовности или нагрузки.</small></details>}
 {editable&&<><div className="chips" aria-label="Дни недели">{available.map(date=><button type="button" key={date} aria-pressed={days.includes(date)} className={days.includes(date)?'chosen':''} disabled={busy||date<today||(!days.includes(date)&&days.length>=3)} onClick={()=>setDays(old=>old.includes(date)?old.filter(d=>d!==date):[...old,date].sort())}>{days.includes(date)&&<Check size={14}/>} {fmt(date)}</button>)}</div><div className="actions flex"><button type="button" className="primary" disabled={busy||!days.length||!changed} onClick={save}><Save size={16}/>{stored?'Сохранить перенос':'Подтвердить дни'}</button>{stored&&start>today&&<button type="button" disabled={busy} onClick={remove}>Отменить план</button>}</div></>}
 {error&&<p role="alert">{error}</p>}
 </div>
}
