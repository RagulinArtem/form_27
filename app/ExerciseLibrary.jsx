'use client'
import {useState} from 'react'
import {moves,options,gear} from './engine.mjs'
const labels={core:'Корпус',side:'Боковая стабилизация',legs:'Ноги',hips:'Таз',hinge:'Задняя цепь',calf:'Голень',bar:'Турник',push:'Жим',pull:'Тяга',arms:'Бицепс',triceps:'Трицепс',shoulder:'Плечи',mob:'Подвижность',ball:'Ведение',aim:'Работа с мячом',box:'Бокс',support:'Упор',hand:'Подготовка к стойке',jump:'Прыжки',easy:'Восстановление',test:'Контрольные упражнения'}
export function ExerciseLibrary({p,ask}){
 const [query,Q]=useState(''),[group,G]=useState(''),[today,T]=useState(false)
 const available=new Set(Object.keys(labels).flatMap(g=>options(g,p)).map(m=>m.id))
 const rows=moves.filter(m=>(!group||m.group===group)&&(!today||available.has(m.id))&&(m.name+' '+(gear[m.gear]||'без инвентаря')).toLowerCase().replace(/ё/g,'е').includes(query.toLowerCase().trim().replace(/ё/g,'е')))
 return <section><details className="finder"><summary>Каталог упражнений · {moves.length}</summary>
 <input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="Название или снаряд" aria-label="Поиск упражнений"/>
 <select aria-label="Группа упражнений" value={group} onChange={e=>G(e.target.value)}><option value="">Все группы</option>{Object.entries(labels).map(([id,s])=><option key={id} value={id}>{s}</option>)}</select>
 <label className="line"><input type="checkbox" checked={today} onChange={e=>T(e.target.checked)}/>Только доступные сегодня · {rows.length}</label>
 <div className="results">{rows.map(m=><details key={m.id}><summary className="line">{m.name}</summary>
 {available.has(m.id)?<><small>{gear[m.gear]||'Без инвентаря'} · {m.dose}</small><p>{m.cue}</p><button type="button" onClick={()=>ask('Как выполнить упражнение «'+m.name+'» с учётом моих ограничений?')}>Спросить тренера</button></>:<p>{m.group==='test'?'Запись для сравнения результатов.':'Исключено из подбора по условиям тренировки или ограничениям.'}</p>}</details>)}</div>
 </details></section>
}
