'use client'
import React,{useState} from 'react'
import {Target,Save,ChevronRight} from 'lucide-react'
import {skills} from './engine.mjs'
import {seasonGoalRecord,goalProgress,readSeasonGoals,goalId} from './season-goals.mjs'
const dt=d=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})
const initial=g=>({deadline:g?.deadline||'2027-12-31',weightTarget:g?.weightTarget??'',benchKg:g?.benchKg??'',benchReps:g?.benchReps??'',daysPerWeek:g?.daysPerWeek??'',skillTargets:g?.skillTargets||skills.map(()=>null)})
export default function SeasonGoals({rows,today,write,onOpen,compact=false,onEdit}){
 const saved=readSeasonGoals(rows,today),progress=goalProgress(rows,today,saved)
 const [form,F]=useState(()=>initial(saved)),[editing,E]=useState(false),[busy,B]=useState(false),[msg,M]=useState('')
 const set=(key,v)=>F(old=>({...old,[key]:v}))
 const source=id=>id&&onOpen&&<button type="button" className="text" onClick={()=>onOpen(id)}>Запись <ChevronRight size={14}/></button>
 const field=(k,label,min,max,step=1)=><label>{label}<input type="number" step={step} min={min} max={max} value={form[k]} onChange={e=>set(k,e.target.value)} placeholder="Не задано"/></label>
 async function save(e){e.preventDefault();B(true);M('');try{await write([seasonGoalRecord(form,today)]);E(false);M('Цели сохранены. План не меняется автоматически.')}catch(err){M(err instanceof RangeError?err.message:'Не удалось сохранить цели.')}finally{B(false)}}
 async function clear(){if(!confirm('Снять все цели сезона? Записи тренировок и замеры останутся.'))return;B(true);try{await write([{id:goalId,date:today,deleted:true}]);F(initial(null));E(false);M('Цели сняты.')}catch{M('Не удалось снять цели.')}finally{B(false)}}
 return <section className="progress-review"><div className="row flex"><h3><Target size={18}/> Мои цели сезона 2027</h3>{saved&&<small>до {dt(saved.deadline)}</small>}</div>
 <p>{saved?'Сравниваем только записанные результаты с твоими намерениями.':'Сформулируй, какой результат хочешь увидеть к концу сезона. Никаких целей от приложения без твоего выбора.'}</p>
 {!saved&&!editing&&<button type="button" className="primary" onClick={()=>{if(compact&&onEdit)onEdit();else E(true)}}>Задать цели</button>}
 {saved&&!editing&&<>
 {saved.weightTarget!==null&&<div className="line"><span>Целевой вес {saved.weightTarget} кг<small>{progress.weight?dt(progress.weight.date):'Нет замеров'}</small></span><div><b>{progress.weight?progress.weight.value+' кг':'—'}</b>{source(progress.weight?.id)}</div></div>}
 {saved.benchKg!==null&&<div className="line"><span>Жим лёжа · цель {saved.benchKg} кг × {saved.benchReps}<small>{progress.bench?dt(progress.bench.date):'Нет сопоставимых подходов'}</small></span><div><b>{progress.bench?progress.bench.kg+' кг × '+progress.bench.reps:'—'}</b>{source(progress.bench?.id)}</div></div>}
 {saved.daysPerWeek!==null&&<div className="line"><span>Активность · {saved.daysPerWeek} дней в неделю<small>Последние четыре семидневных периода</small></span><b>{progress.rhythm}/4</b></div>}
 {progress.skills.filter(s=>s.target!==null).map(s=><div key={s.i} className="line"><span>{s.label} · цель {s.target}/5<small>{s.actual===null?'Нет отметки':dt(s.date)+(s.reached?' · целевая ступень записана':'')}</small></span><div><b>{s.actual===null?'—':s.actual+'/5'}</b>{source(s.id)}</div></div>)}
 <small>Целевые значения не меняют нагрузку, рацион или допуск к упражнениям. Дни без записей неизвестны.</small><div className="actions flex"><button type="button" onClick={()=>{if(compact&&onEdit)onEdit();else{F(initial(saved));E(true)}}}>Изменить цели</button>{!compact&&<button type="button" disabled={busy} onClick={clear}>Снять цели</button>}</div>
 </>}
 {editing&&<form className="stack" onSubmit={save}><label>Срок<input type="date" min="2027-01-01" max="2027-12-31" required value={form.deadline} onChange={e=>set('deadline',e.target.value)}/></label>
 <div className="split">{field('weightTarget','Вес, кг',1,500,.1)}{field('daysPerWeek','Дней активности в неделю',1,7)}</div>
 <div className="split">{field('benchKg','Жим лёжа, кг',1,500,.5)}{field('benchReps','Жим · повторов за подход',1,50)}</div>
 <h4>Навыки · цель по ступеням</h4>{skills.map((s,i)=><label key={i}>{s[0]}<select value={form.skillTargets[i]??''} onChange={e=>set('skillTargets',form.skillTargets.map((v,j)=>j===i?e.target.value===''?null:Number(e.target.value):v))}><option value="">Не задана</option>{s[3].map((stage,j)=><option key={j} value={j+1}>{j+1}/5 · {stage}</option>)}</select></label>)}
 <small>Это намерения на сезон, не рекомендация к повышению нагрузки. Стойки и прыжки только после предусмотренных проверок и ограничений.</small><div className="actions flex"><button className="primary" disabled={busy} type="submit"><Save size={16}/>Сохранить цели</button><button type="button" disabled={busy} onClick={()=>{F(initial(saved));E(false)}}>Отмена</button></div></form>}
 {msg&&<p role="status">{msg}</p>}
 </section>
}
