'use client'
import React,{useState} from 'react'
import {Activity} from 'lucide-react'
import {bodyMap} from './body-map.mjs'
import {moves} from './engine.mjs'
const shapes={
 shoulders:['M38 43 Q22 40 14 55 L28 67 43 57Z','M74 43 Q90 40 98 55 L84 67 69 57Z'],
 chest:['M40 43 Q56 37 72 43 L72 70 Q56 77 40 70Z'],
 back:['M40 42 Q56 37 72 42 L73 91 56 99 39 91Z'],
 arms:['M14 58 L28 68 20 109 10 119 6 111Z','M98 58 L84 68 92 109 102 119 106 111Z'],
 core:['M40 74 L72 74 68 98 44 98Z'],
 hips:['M43 99 L69 99 76 126 36 126Z'],
 thighs:['M36 129 L54 129 51 171 33 171Z','M58 129 L76 129 79 171 61 171Z'],
 calves:['M33 174 L51 174 47 211 36 211Z','M61 174 L79 174 76 211 65 211Z']
}
const fmt=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})
function Figure({back,stats,selected,setSelected}){
 const ids=['shoulders',back?'back':'chest','arms',...(back?[]:['core']),'hips','thighs','calves'],max=Math.max(1,...stats.map(r=>r.exercises))
 return <div className="body-figure"><svg viewBox="0 0 112 228" role="img" aria-label={back?'Условная карта со спины':'Условная карта спереди'}><circle cx="56" cy="19" r="14" fill="#d5dbeb"/><path d="M50 32H62L67 41H45Z M36 210H47L50 221H28Z M65 210H76L84 221H62Z" fill="#d5dbeb"/>{ids.map(id=>{const r=stats.find(s=>s.id===id),fill=r.exercises?`rgba(24,58,241,${0.25+0.75*r.exercises/max})`:'#e1e6f3';return <g key={id} onClick={()=>setSelected(id)} style={{cursor:'pointer'}}><title>{r.label} · {r.exercises} упражнений</title>{shapes[id].map(path=><path key={path} d={path} fill={fill} stroke={selected===id?'#10152a':'white'} strokeWidth={selected===id?1.8:1}/>)}</g>})}</svg><small>{back?'Сзади':'Спереди'}</small></div>
}
export default function BodyMap({rows,today,onOpen}){
 const [days,setDays]=useState(7),[selected,setSelected]=useState('core'),[more,setMore]=useState(false),report=bodyMap(rows,today,days,moves),region=report.regions.find(r=>r.id===selected)
 return <section className="body-map"><div className="row flex"><h3><Activity size={18}/> Body Map · карта упражнений</h3><div className="chips">{[7,30,90].map(n=><button type="button" key={n} className={n===days?'chosen':''} aria-pressed={n===days} onClick={()=>{setDays(n);setMore(false)}}>{n} дн.</button>)}</div></div><p>{fmt(report.start)} – {fmt(report.end)}. Цвет показывает, сколько зарегистрированных упражнений связано с зоной тела, а не физическую нагрузку, состояние тканей или готовность к тренировке.</p>
 <div className="body-layout"><div className="body-figures"><Figure stats={report.regions} selected={selected} setSelected={id=>{setSelected(id);setMore(false)}}/><Figure back stats={report.regions} selected={selected} setSelected={id=>{setSelected(id);setMore(false)}}/></div><div className="body-regions">{report.regions.map(r=><button type="button" className={selected===r.id?'chosen':''} key={r.id} aria-pressed={selected===r.id} onClick={()=>{setSelected(r.id);setMore(false)}}><span>{r.label}</span><b>{r.exercises}</b></button>)}</div></div>
 <div className="body-region-detail"><h4>{region.label}</h4><p>{region.exercises} упражнений · {region.sets} отмеченных подходов · {region.days} дней{region.unquantified?' · без числа подходов: '+region.unquantified:''}.</p>{region.sources.length?region.sources.slice(0,more?region.sources.length:4).map(s=><button type="button" className="line record-row" key={s.id||s.date+s.exercises.join()} disabled={!s.id} onClick={()=>{const row=rows.find(x=>x.id===s.id&&!x.deleted);if(row)onOpen(row)}}><span>{s.exercises.join(', ')}<small>{fmt(s.date)} · источник</small></span><b>{s.sets} подх.</b></button>):<p>Записей структурированных упражнений для этой зоны нет. Это не означает, что она не работала.</p>}{region.sources.length>4&&<button type="button" className="text" onClick={()=>setMore(x=>!x)}>{more?'Свернуть':'Все записи'}</button>}</div>
 <small>Активности: {report.activities}. Без детализации упражнений: {report.noDetails}. Завершённые упражнения без карты: {report.unmapped}. Многосуставные упражнения могут учитываться в нескольких зонах; суммы не складываются.</small>
 </section>
}
