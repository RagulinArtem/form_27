'use client'
import React,{useState} from 'react'
import {CalendarDays,ChevronLeft,ChevronRight,Trophy} from 'lucide-react'
import {calendarRange,periodReport,personalRecords} from './progress-report.mjs'
import {recoveryMethods,recoveryLabel} from './recovery.mjs'
import {moves,skills} from './engine.mjs'
const fmt=v=>typeof v==='number'?v.toLocaleString('ru-RU',{maximumFractionDigits:1}):'—'
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})
const titles={strength:'Внешний вес за подход',reps:'Повторы за подход без указанного внешнего веса',hold:'Удержания',skill:'Навыки и замеры',distance:'Дистанция одной активности'}
export default function ProgressReport({rows,today,onOpen}){
 const [mode,setMode]=useState('month'),[offset,setOffset]=useState(0),[scope,setScope]=useState('all')
 const report=periodReport(rows,today,mode,offset),records=personalRecords(rows,today,moves,skills,scope==='period'?calendarRange(today,mode,offset):null)
 const periodLabel=new Date(report.start+'T12:00:00').toLocaleDateString('ru-RU',mode==='year'?{year:'numeric'}:{month:'long',year:'numeric'})
 return <><section className="progress-review"><div className="row flex"><h3><CalendarDays size={18}/> Итоги периода</h3><div className="chips"><button type="button" className={mode==='month'?'chosen':''} aria-pressed={mode==='month'} onClick={()=>{setMode('month');setOffset(0)}}>Месяц</button><button type="button" aria-pressed={mode==='year'} className={mode==='year'?'chosen':''} onClick={()=>{setMode('year');setOffset(0)}}>Год</button></div></div>
 <div className="row"><button type="button" aria-label="Предыдущий период" disabled={offset<=-120} onClick={()=>setOffset(x=>x-1)}><ChevronLeft size={18}/></button><strong>{periodLabel}</strong><button type="button" aria-label="Следующий период" disabled={offset===0} onClick={()=>setOffset(x=>x+1)}><ChevronRight size={18}/></button></div>
 <small>{date(report.start)} – {date(report.end)}{report.partial?' · период ещё продолжается':''}</small>
 <div className="report-metrics"><div><b>{report.sessions}</b><small>Записей активности</small></div><div><b>{report.activeDays}</b><small>Дней с активностью</small></div><div><b>{fmt(report.minutes)}</b><small>Минут · {report.knownMinutes} записей</small></div><div><b>{report.recordedDays}/{report.days}</b><small>Дней с записями</small></div></div>
 <p>Дни без записей неизвестны. Числа описывают дневник, а не все занятия или здоровье.</p>
 <div className="split"><div className="line">Шаги, среднее в день<b>{fmt(report.steps.average)}<small> · {report.steps.days} дн.</small></b></div><div className="line">Сон, среднее, ч<b>{fmt(report.sleep.average)}<small> · {report.sleep.days} дн.</small></b></div><div className="line">Вес, среднее, кг<b>{fmt(report.weight.average)}<small> · {report.weight.days} дн.</small></b></div><div className="line">Мин × RPE<b>{fmt(report.load)}<small> · {report.knownRpe} записей</small></b></div></div>
 <small>Среднее по весу и сну — минимум три разных дня; минуты и нагрузка учитывают только известные записи.</small>
 <h4>Отдых · отдельно от активности</h4>{Object.keys(recoveryMethods).map(method=><div className="line" key={method}><span>{recoveryLabel(method)}<small>{report.recovery[method].sessions} зап.</small></span><b>{report.recovery[method].minutes===null?'—':fmt(report.recovery[method].minutes)+' мин'}</b></div>)}
 {report.sports.length>0&&<div><h4>Виды активности</h4>{report.sports.map(r=><div className="line" key={r.sport}><span>{r.sport} · {r.sessions} зап.</span><b>{r.known?fmt(r.minutes)+' мин':'—'}</b></div>)}</div>}
 </section><section className="records-panel"><div className="row flex"><h3><Trophy size={18}/> Личные рекорды</h3><div className="chips"><button type="button" className={scope==='all'?'chosen':''} aria-pressed={scope==='all'} onClick={()=>setScope('all')}>Всё время</button><button type="button" className={scope==='period'?'chosen':''} aria-pressed={scope==='period'} onClick={()=>setScope('period')}>Этот период</button></div></div><p>Лучшие записанные результаты, не цели для следующей тренировки. Разные упражнения, стадии и единицы не сравниваются.</p>
 {!records.length?<p>Пока нет подтверждённых в журнале подходов, навыков или дистанций.</p>:Object.keys(titles).map(category=>{const group=records.filter(r=>r.category===category);return group.length>0&&<div key={category}><h4>{titles[category]}</h4>{group.map(r=><button type="button" className="line record-row" key={r.key} disabled={!r.id||!rows.some(x=>x.id===r.id&&!x.deleted)} onClick={()=>{const row=rows.find(x=>x.id===r.id&&!x.deleted);if(row)onOpen(row)}}><span>{r.label}<small>{date(r.date)} · источник в журнале</small></span><b>{fmt(r.value)} {r.unit}{r.reps?' × '+r.reps:''}</b></button>)}</div>})}
 </section></>
}
