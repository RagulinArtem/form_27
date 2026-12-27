'use client'
import React from 'react'
import {CalendarDays,ChartNoAxesCombined,CheckCircle2} from 'lucide-react'
import {recoveryLabel} from './recovery.mjs'
const fmt=n=>typeof n==='number'?n.toLocaleString('ru-RU',{maximumFractionDigits:1}):'—'
const dt=d=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})
const state={rest:'Отдых',check:'Нужна проверка',easy:'Лёгкий режим',planned:'Предварительный план',unknown:'Не определён'}
export default function CoachBrief({brief,onOpen,onCheck,onJournal,onFood,onProgress}){
 const b=brief.current
 return <section className="progress-review"><div className="row flex"><h3><ChartNoAxesCombined size={18}/> Разбор формы · 28 дней</h3><small>Без ИИ · на устройстве</small></div>
 <div className="row flex"><strong><CheckCircle2 size={16}/> {state[brief.status]}</strong>{brief.status==='check'&&onCheck&&<button type="button" onClick={onCheck}>Проверить самочувствие</button>}</div><p>{brief.decision}</p>
 <div className="report-metrics"><div><b>{brief.stableWeeks}/4</b><small>Периодов с 2+ днями активности</small></div><div><b>{brief.observedDays}/28</b><small>Дней с активностью в журнале</small></div><div><b>{b.sleep.value===null?'—':fmt(b.sleep.value)+' ч'}</b><small>Сон · {b.sleep.days}/7 дней</small></div><div><b>{b.foodCompleteDays}/7</b><small>Питание подтверждено</small></div></div>
 <details><summary>Ритм, покрытие и источники</summary>
 {brief.blocks.map(x=><div className="line" key={x.start}><span>{dt(x.start)} — {dt(x.end)}<small>{x.sessions} записей</small></span><b>{x.days} дн.</b></div>)}
 {brief.calendar?<p>Прошедших намеченных дат: {brief.calendar.elapsed}; с записями активности: {brief.calendar.logged}. Это не доказательство выполнения конкретной программы.</p>:<p>Текущая неделя без подтверждённых дат.</p>}
 {brief.sleep&&<p>Последняя запись сна: {dt(brief.sleepDay)} · {fmt(brief.sleep.value)} ч. {brief.sleep.id&&onOpen&&<button type="button" className="text" onClick={()=>onOpen(brief.sleep.id)}>Источник</button>}</p>}
 <p>Шаги за 7 дней: {brief.stepsDays}/7 дней с данными. Отдых: {Object.entries(b.recovery).filter(([,v])=>v.sessions).map(([m,v])=>recoveryLabel(m)+' · '+v.sessions+' зап.').join('; ')||'нет записей'}.</p><p>Пропущенные дни неизвестны. Числа описывают внесённые записи, а не все занятия или здоровье.</p>
 {brief.notes.map(note=><p key={note}>{note}</p>)}
 <div className="actions flex">{onJournal&&<button type="button" onClick={onJournal}><CalendarDays size={16}/>Журнал</button>}{onFood&&<button type="button" onClick={onFood}>Питание</button>}{onProgress&&<button type="button" onClick={onProgress}>Прогресс</button>}</div>
 </details>
 <h4>Сопоставимые подходы</h4>
 {!brief.trends.length?<small>Пока нет двух сопоставимых дат с известным весом и единицей.</small>:brief.trends.map(t=><div key={t.name+t.label} className="line"><span>{t.name}<small>{t.label} · {dt(t.previousDate)} → {dt(t.latestDate)}</small>{t.caution&&<small>Ограничения или RPE требуют внимания</small>}</span><div style={{textAlign:'right'}}><b>{fmt(t.previous)} → {fmt(t.latest)} {t.unit}</b>{onOpen&&<div>{t.ids.map((id,i)=><button type="button" key={id} className="text" onClick={()=>onOpen(id)}>{i===0?'Новый':'Ранее'}</button>)}</div>}</div></div>)}
 <small>Сравнение лучших внесённых подходов, а не предложение повысить вес или объём.</small></section>
}
