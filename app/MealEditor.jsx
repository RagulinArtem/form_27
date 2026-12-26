'use client'
import {useState} from 'react'
import {Plus,Trash2,Sparkles,Calculator,BookOpen} from 'lucide-react'
import {foods,searchFoods,portion,estimate,totals} from './nutrition.mjs'
import {send,photoData} from './storage'
const groups=[...new Set(foods.map(x=>x.group))]
const label=items=>items.map(x=>x.name).join(', ').slice(0,120)
function listSource(x){
 return x.source==='ai'?'ИИ':x.source?'USDA · '+x.source:'Ориентировочно'
}
export function MealEditor({v,V,ai,toast,working,W,photo,dateInput,field,units}){
 const [query,Q]=useState(''),[group,G]=useState(''),[limit,L]=useState(12),[busy,B]=useState(false),[error,E]=useState('')
 const rows=searchFoods(query,group),items=v.items||[],hasPhoto=!!(v.image||v.photo)
 function change(next){
  if(next.length>20)return toast('До 20 продуктов в одной записи')
  V({...v,items:next,...totals(next),name:!v.name||v.name===label(items)?label(next):v.name,manual:false})
 }
 function local(){
  const result=estimate(v.text||v.name||'')
  if(!result.items.length)return E('Не нашёл продукты. Попробуй поиск по базе или добавь КБЖУ вручную.')
  E('')
  V({...v,...result,model:undefined,usage:undefined,changed:false,manual:false,name:v.name&&v.name!==label(items)?v.name:label(result.items)})
 }
 async function analyze(){
  if(!navigator.onLine)return E('Для ИИ нужна сеть. Справочник работает офлайн.')
  if(!confirm('Передать '+(hasPhoto?'фото блюда и ':'')+'описание через OpenRouter в OpenAI для оценки КБЖУ? Запрос платный. Оценка заменит текущий состав.'))return
  B(true);W(true);E('')
  try{
   let image=v.photo
   if(!image&&v.image){
    const res=await fetch('/api/log?image='+encodeURIComponent(v.image))
    if(!res.ok)throw Error('Фото недоступно. Прикрепи его ещё раз.')
    image=await photoData(await res.blob())
   }
   const result=await send({action:'estimate',text:v.text||v.name,photo:image})
   if(result.error)throw Error(result.error)
   if(!result.items?.length)throw Error('Обнови страницу для разбора по ингредиентам.')
   V({...v,...result,changed:false,manual:false,name:v.name&&v.name!==label(items)?v.name:result.name})
  }catch(e){E(e.message||'Нет ответа. Попробуй ещё раз или используй базу.')}
  finally{B(false);W(false)}
 }
 return <fieldset className="mealEditor" disabled={working}>
  {dateInput}
  <label>Что на тарелке?<textarea maxLength={700} value={v.text||''} onChange={e=>V({...v,text:e.target.value,changed:v.kcal!=null})} placeholder="2 яйца, рис 150 г, куриная грудка 120 г"/></label>
  <div className="actions flex">{photo}<button type="button" onClick={local}><Calculator size={17}/>Разобрать текст</button></div>
  {ai?<button type="button" className="primary" onClick={analyze} disabled={!hasPhoto&&!v.text&&!v.name}><Sparkles size={17}/>{busy?'Разбираю порцию…':hasPhoto?'Распознать фото':'Оценить описание с ИИ'}</button>:<small>Распознавание фото требует подключения ИИ и сети.</small>}
  <small>Фото и текст можно уточнить перед расчётом. Повторный расчёт заменяет список. Проверь заправку и вес до сохранения.</small>{v.model&&<small>Модель оценки: {v.model}{typeof v.usage?.total_tokens==='number'?' · '+v.usage.total_tokens+' токенов':''}{typeof v.usage?.cost==='number'?' · 
  {error&&<p role="alert" className="hint">{error}</p>}
  <details className="finder">
   <summary><BookOpen size={17}/>Добавить из базы · {foods.length}</summary>
   <input type="search" aria-label="Поиск еды" placeholder="Например, сырники" value={query} onChange={e=>{Q(e.target.value);L(12)}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
   <select aria-label="Категория еды" value={group} onChange={e=>{G(e.target.value);L(12)}}><option value="">Все категории</option>{groups.map(g=><option key={g}>{g}</option>)}</select>
   <small>Найдено · {rows.length} · Порции примерные</small>
   <div className="results">{rows.slice(0,limit).map(x=><button type="button" className="line" key={x.name} onClick={()=>{change([...items,portion(x)]);E('')}}><span>{x.name}<small>{x.portion} {x.unit} · {totals([portion(x)]).kcal} ккал</small></span><Plus size={18}/></button>)}
   {rows.length>limit&&<button type="button" onClick={()=>L(limit+20)}>Ещё</button>}</div>
  </details>
  {v.note&&<p className="hint">{v.note}</p>}
  {items.length>0&&<div aria-live="polite">
   <h4>Состав · {items.length}</h4>
   {items.map((x,i)=><div className="ingredient" key={i}>
    <div><b>{x.name}</b><small>{listSource(x)} · {totals([x]).kcal} ккал</small></div>
    <label>{x.assumed?'≈ ':''}{x.unit}<input aria-label={x.name+' · '+x.unit} type="number" step="any" min="0.01" max="5000" required value={x.amount} onChange={e=>change(items.map((a,j)=>j!==i?a:{...a,amount:e.target.value===''?'':+e.target.value,assumed:false}))}/></label>
    <button type="button" aria-label={'Убрать '+x.name} onClick={()=>change(items.filter((_,j)=>j!==i))}><Trash2 size={16}/></button>
   </div>)}
   <p>≈ Примерная порция. Крупы по умолчанию варёные, овсяные хлопья сухие. Для напитков 1 мл ≈ 1 г.</p>
  </div>}
  {field('name','Название в дневнике',{type:'text',required:true,maxLength:140,placeholder:'Обед'})}
  <div className="split" onChange={()=>V(prev=>({...prev,changed:false,manual:true}))}>{Object.entries(units).map(([k,s])=>field(k,s,{max:20000,required:true}))}</div>
  {v.manual&&items.length>0&&<small>Итог изменён вручную. При изменении состава он пересчитается.</small>}
 </fieldset>
}
+v.usage.cost.toFixed(5):''}</small>}
  {error&&<p role="alert" className="hint">{error}</p>}
  <details className="finder">
   <summary><BookOpen size={17}/>Добавить из базы · {foods.length}</summary>
   <input type="search" aria-label="Поиск еды" placeholder="Например, сырники" value={query} onChange={e=>{Q(e.target.value);L(12)}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
   <select aria-label="Категория еды" value={group} onChange={e=>{G(e.target.value);L(12)}}><option value="">Все категории</option>{groups.map(g=><option key={g}>{g}</option>)}</select>
   <small>Найдено · {rows.length} · Порции примерные</small>
   <div className="results">{rows.slice(0,limit).map(x=><button type="button" className="line" key={x.name} onClick={()=>{change([...items,portion(x)]);E('')}}><span>{x.name}<small>{x.portion} {x.unit} · {totals([portion(x)]).kcal} ккал</small></span><Plus size={18}/></button>)}
   {rows.length>limit&&<button type="button" onClick={()=>L(limit+20)}>Ещё</button>}</div>
  </details>
  {v.note&&<p className="hint">{v.note}</p>}
  {items.length>0&&<div aria-live="polite">
   <h4>Состав · {items.length}</h4>
   {items.map((x,i)=><div className="ingredient" key={i}>
    <div><b>{x.name}</b><small>{listSource(x)} · {totals([x]).kcal} ккал</small></div>
    <label>{x.assumed?'≈ ':''}{x.unit}<input aria-label={x.name+' · '+x.unit} type="number" step="any" min="0.01" max="5000" required value={x.amount} onChange={e=>change(items.map((a,j)=>j!==i?a:{...a,amount:e.target.value===''?'':+e.target.value,assumed:false}))}/></label>
    <button type="button" aria-label={'Убрать '+x.name} onClick={()=>change(items.filter((_,j)=>j!==i))}><Trash2 size={16}/></button>
   </div>)}
   <p>≈ Примерная порция. Крупы по умолчанию варёные, овсяные хлопья сухие. Для напитков 1 мл ≈ 1 г.</p>
  </div>}
  {field('name','Название в дневнике',{type:'text',required:true,maxLength:140,placeholder:'Обед'})}
  <div className="split" onChange={()=>V(prev=>({...prev,changed:false,manual:true}))}>{Object.entries(units).map(([k,s])=>field(k,s,{max:20000,required:true}))}</div>
  {v.manual&&items.length>0&&<small>Итог изменён вручную. При изменении состава он пересчитается.</small>}
 </fieldset>
}
