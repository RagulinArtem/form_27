'use client'
import React,{useState} from 'react'
import {Check,Plus,ChevronUp,ChevronDown,Trash2} from 'lucide-react'
import {moves,options} from './engine.mjs'
import {supersetInfo} from './programs-v2.mjs'
import {moveFeedback} from './exercise-trends.mjs'
import {Demo} from './Trainer'
import {choicesFor,plannedEntry,prescription,performed,hasInput,setUnit,filled,hasWeight} from './workout-log.mjs'

export function WorkoutLog({v,V,live=false,rows,d,toast,exercise,E}){
 const [adding,A]=useState(false),[query,Q]=useState(''),[mode,M]=useState(live?'plan':'log')
 const work=v.work||[],config=live?v.config:null
 const search=adding?choicesFor(work,query,mode==='plan'?config:null).filter(m=>mode==='log'||m.group!=='jump'&&!v.aches?.length):[]
 const total=work.flatMap(x=>x.sets||[]).filter(s=>s.done).length
 const pending=work.flatMap(x=>x.sets||[]).filter(s=>!s.done&&filled(s)).length
 function update(list,index=exercise,rest=false){
  V({...v,work:list,...(rest!==false?{until:rest===0?null:Date.now()+rest*1000}:{})})
  E(index)
 }
 function add(id){
  if(work.length>=20)return toast('До 20 упражнений в записи')
  const item=mode==='log'?{...performed(id),historyOnly:true}:plannedEntry(prescription(id,config,work.length))
  update([...work,item],work.length);A(false);Q('')
 }
 function reorder(i,delta){
  const next=work.slice(),j=i+delta
  ;[next[i],next[j]]=[next[j],next[i]]
  update(next,j)
 }
 return <div className="workLog">
  <div className="workSummary"><b>Упражнения · {work.filter(x=>x.done).length} / {work.length}</b><span>{total} подх.</span></div>
  {pending>0&&<small role="status">Ещё {pending} с результатом без галочки. Перед сохранением предложим их засчитать.</small>}
  {work.map((x,i)=>{
   const m=moves[x.id]
   if(!m)return <p key={i}>Нет в каталоге · {x.id}</p>
   const logOnly=!live||x.recordOnly||x.historyOnly
   const pair=live&&!logOnly?supersetInfo(work,i):null
   const unit=x.unit||setUnit(m),sets=x.sets??(live?plannedEntry(prescription(m.id,config,i)).sets:[])
   const valid=!logOnly&&!v.aches?.length&&m.group!=='jump'
   const alt=valid?options(m.group,config).filter(a=>!work.some(y=>y.id===a.id)&&(v.focus!==12||a.gear<0)):[]
   const feedback=exercise===i&&!logOnly?moveFeedback(rows,d,moves,m.id,config,v.aches):null
   function edit(item,rest=false){update(work.map((a,j)=>j===i?item:a),i,rest)}
   function writeSets(next,rest=false){edit({...x,sets:next,unit,done:next.some(s=>s.done)||!!x.recordOnly},rest)}
   function mark(j,obj){
    const nextSets=sets.map((s,k)=>j===k?{...s,...obj}:s)
    if(obj.done&&live&&!logOnly&&pair){
      const partner=work[pair.partner],pairedDone=partner.sets[j]?.done
      const nextIdx=pair.order===1&&!pairedDone?pair.partner:pair.order===2&&pairedDone&&nextSets.some(s=>!s.done)?pair.partner:i
      const rest=pair.order===1&&!pairedDone?0:pair.order===2&&pairedDone||pair.order===1&&pairedDone?90:0
      update(work.map((a,k)=>k===i?{...x,sets:nextSets,unit,done:true}:a),nextIdx,rest);return
    }
    writeSets(nextSets,obj.done&&live&&!logOnly?(x.rest||120):false)
   }
   const done=sets.filter(s=>s.done).length
   return <div className="work" key={i}>
    <button type="button" className="line workToggle" aria-expanded={exercise===i} onClick={()=>E(exercise===i?-1:i)}>
     <span><strong>{x.done?'✓ ':''}{pair?pair.label+pair.order+' · ':''}{m.name}</strong><small>{logOnly?(done?done+' подх.':x.done?'Выполнено без цифр':'Без отметки'):(x.dose||m.dose)+' · '+done+' из '+sets.length}</small></span>
     {exercise===i?<ChevronUp size={19}/>:<ChevronDown size={19}/>}
    </button>
    {exercise===i&&<>
     {!logOnly&&<><p>{pair?'Суперсет '+pair.label+pair.order+' · '+(pair.order===1?'затем сразу второе движение':'после пары 90 с отдыха')+'. ':''}{m.cue} {m.id===12&&v.title==='Контрольный жим и корпус'?'Первые два подхода разминочные, затем два рабочих без отказа. Вес выбирай по самочувствию.':''}</p>
     {m.pose&&<details><summary>Техника в 3D</summary><Demo key={m.pose} id={m.pose} cue={m.cue}/></details>}
     {feedback&&<p><b>Последний раз · {feedback.point.date}</b> · {feedback.group.label} · {feedback.point.values.join(' / ')} {feedback.group.unit}. {feedback.comparison&&<>Предыдущий максимум · {feedback.comparison.previous.best} {feedback.group.unit}. </>}{feedback.note}</p>}</>}
     {logOnly&&<small>Только запись факта. Если не помнишь цифры, оставь отметку без подходов.</small>}
     {m.id===91&&<small>Укажи суммарный внешний вес и повторы на одну ногу.</small>}
     {sets.map((s,j)=><div className="set" key={j}><b>{j+1}</b>
      {unit==='повт.'&&<input type="number" inputMode="decimal" min="0" max="2000" step="any" aria-label="Вес" placeholder="кг" value={s.kg??''} onChange={e=>mark(j,{kg:e.target.value})}/>}
      <input type="number" inputMode="numeric" aria-label={unit} min="1" max="999" placeholder={unit} value={s.n??''} onChange={e=>mark(j,{n:e.target.value,done:false})}/>
      <button type="button" className={s.done?'primary':''} aria-label={s.done?'Снять отметку':'Засчитать подход'} aria-pressed={!!s.done} onClick={()=>s.n>0?mark(j,{done:!s.done}):toast('Внеси фактический результат')}><Check size={17}/></button>
      <button type="button" aria-label="Удалить подход" onClick={()=>{if((filled(s)||hasWeight(s))&&!confirm('Удалить подход с результатом?'))return;writeSets(sets.filter((_,k)=>k!==j))}}><Trash2 size={15}/></button>
     </div>)}
     <div className="actions flex">
      <button type="button" disabled={sets.length>=16} onClick={()=>writeSets([...sets,{}])}><Plus size={16}/>Подход</button>
      {!done&&<button type="button" onClick={()=>edit({...x,done:!x.done,recordOnly:!x.done})}>{x.done?'Убрать отметку':'Выполнено без цифр'}</button>}
      {i>0&&<button type="button" aria-label="Выше" onClick={()=>reorder(i,-1)}><ChevronUp size={17}/></button>}
      {i<work.length-1&&<button type="button" aria-label="Ниже" onClick={()=>reorder(i,1)}><ChevronDown size={17}/></button>}
      <button type="button" aria-label="Убрать упражнение" onClick={()=>{if(!hasInput(x)||confirm('Убрать упражнение и его результаты из этой записи?'))update(work.filter((_,j)=>i!==j),-1)}}><Trash2 size={17}/></button>
     </div>
     {!hasInput(x)&&alt.length>0&&<select aria-label="Замена" value="" onChange={e=>{edit(plannedEntry(prescription(+e.target.value,config,i)));toast('Упражнение заменено')}}><option value="" disabled>Заменить упражнение</option>{alt.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>}
    </>}
   </div>
  })}
  <button type="button" className="addMovement" onClick={()=>{A(!adding);Q('');M(live&&!v.aches?.length?'plan':'log')}}><Plus size={17}/>{adding?'Закрыть список':'Добавить упражнение'}</button>
  {adding&&<div className="moveSearch">
   {live&&!v.aches?.length&&<div className="chips">{[['plan','В план'],['log','Уже сделал']].map(([key,title])=><button type="button" className={mode===key?'chosen':''} key={key} onClick={()=>M(key)}>{title}</button>)}</div>}
   <small>{mode==='plan'?'Только доступные движения с учётом самочувствия. Для записи вне плана нажми «Уже сделал».':'Весь каталог для фиксации выполненного. Выбор сразу отметит упражнение без цифр.'}</small>
   <input type="search" aria-label="Найти упражнение" placeholder="Например, жим ногами" value={query} onChange={e=>Q(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
   <div className="results">{search.map(m=><button type="button" className="line" key={m.id} onClick={()=>add(m.id)}>{m.name}<Plus size={16}/></button>)}{!search.length&&<p>Проверь название или список выше. Для повторного подхода открой само упражнение.</p>}</div>
  </div>}
 </div>
}
