'use client'
import React,{useState} from 'react'
import {ChartNoAxesCombined} from 'lucide-react'
import {moves} from './engine.mjs'
import {exerciseSeries,compareSeries,distinctDays} from './exercise-trends.mjs'
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})
export default function ExerciseTrends({rows,today,onOpen}){
 const [days,setDays]=useState(90),[move,setMove]=useState(null),[series,setSeries]=useState(null)
 const groups=exerciseSeries(rows,today,moves,days),choices=[...new Map(groups.map(g=>[g.moveId,g.name])).entries()],id=choices.some(([id])=>id===move)?move:choices[0]?.[0]
 const relevant=groups.filter(g=>g.moveId===id),g=relevant.find(x=>x.key===series)||relevant[0],comparison=compareSeries(g)
 const points=distinctDays(g).slice(0,8).reverse()
 const max=Math.max(1,...points.map(x=>x.best))
 return <section className="progress-review"><div className="row flex"><h3><ChartNoAxesCombined size={18}/> Прогресс упражнений</h3><div className="chips">{[30,90,365].map(n=><button type="button" className={days===n?'chosen':''} aria-pressed={days===n} key={n} onClick={()=>setDays(n)}>{n===365?'Год':n+' дн.'}</button>)}</div></div>
 <p>Сравниваем только записанные завершённые подходы одного упражнения, с одинаковым указанным весом и единицей. Это динамика журнала, не оценка силы и не назначение нагрузки.</p>
 {!g?<p>Нет подходов за выбранный период. Начни запись тренировки и отметь фактические результаты.</p>:<>
 <div className="split"><label>Упражнение<select aria-label="Упражнение для графика" value={id} onChange={e=>{setMove(Number(e.target.value));setSeries(null)}}>{choices.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Серия подходов<select aria-label="Серия подходов" value={g.key} onChange={e=>setSeries(e.target.value)}>{relevant.map(r=><option key={r.key} value={r.key}>{r.label} · {r.unit}</option>)}</select></label></div>
 <div className="report-metrics"><div><b>{g.points.length}</b><small>Записей тренировок</small></div><div><b>{distinctDays(g).length}</b><small>Разных дней</small></div><div><b>{fmt(g.points[0].best)} {g.unit}</b><small>Последний лучший подход</small></div><div><b>{comparison?(comparison.delta>0?'+':'')+fmt(comparison.delta)+' '+g.unit:'—'}</b><small>К предыдущей дате</small></div></div>
 {!g.comparable?<p>Вес неизвестен. Показываем фактические результаты отдельно; изменение при одинаковом весе не рассчитано.</p>:comparison?<p>{date(comparison.previous.date)}: {fmt(comparison.previous.best)} → {date(comparison.latest.date)}: {fmt(comparison.latest.best)} {g.unit}. Число подходов и условия могли различаться.</p>:<p>Для сравнения добавь результат за другой день при той же записи веса и единице.</p>}
 {g.comparable&&points.length>=2&&<div aria-label="График лучших подходов по дням" style={{display:'flex',gap:8,alignItems:'flex-end',minHeight:108,padding:'12px 0'}}>{points.map(p=><div key={p.id} style={{flex:1,minWidth:0,textAlign:'center'}}><small>{fmt(p.best)}</small><div style={{height:Math.max(4,p.best/max*64),background:'var(--blue,#193eff)',borderRadius:5,margin:'4px 0'}}/><small>{p.date.slice(8)}.{p.date.slice(5,7)}</small></div>)}</div>}
 <h4>Последние записи · фактические подходы</h4>{g.points.slice(0,8).map(p=><button type="button" key={p.id} className="line record-row" onClick={()=>{const row=rows.find(x=>x.id===p.id&&!x.deleted);if(row)onOpen(row)}}><span>{date(p.date)}<small>{p.sets} подх. · {p.rpe===null?'RPE не указан':'RPE '+p.rpe}{p.discomfort===true?' · отмечен дискомфорт':p.discomfort===null?' · дискомфорт не указан':''}</small></span><b>{p.values.map(fmt).join(' / ')} {g.unit}</b></button>)}<small>Нажми запись, чтобы увидеть исходную тренировку. Несколько тренировок за день отображаются отдельно; график берёт последнюю из них, а не случайный максимум.</small>
 </>}
 </section>
}
