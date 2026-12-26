'use client'
import React,{useState} from 'react'
import {Calculator} from 'lucide-react'
import {usageSummary,compareModelCost} from './ai-usage.mjs'
const money=n=>n===null?'—':Number(n).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:6})+' USD'
const taskName={coach:'Тренер',food:'Питание'}
export default function UsagePanel({rows,today}){
 const [days,setDays]=useState(30),[task,setTask]=useState('food'),[input,setInput]=useState(''),[output,setOutput]=useState(''),[rates,setRates]=useState([{name:'Модель A',input:'',output:''},{name:'Модель B',input:'',output:''}])
 const report=usageSummary(rows,today,days),sample=report.sample[task]
 const chooseTask=task=>{setTask(task);setInput('');setOutput('')}
 return <section className="ai-usage"><div className="row flex"><h3><Calculator size={18}/> Использование ИИ</h3><div className="chips">{[7,30,90].map(n=><button type="button" key={n} className={n===days?'chosen':''} aria-pressed={n===days} onClick={()=>{setDays(n);setInput('');setOutput('')}}>{n} дн.</button>)}</div></div><p>Суммы только по сохранённым ответам тренера и оценкам еды. Не полный счёт провайдера; неудачные запросы, несохранённые оценки и пропуски могут отсутствовать.</p>
 <div className="report-metrics"><div><b>{report.records}</b><small>Записей с ИИ</small></div><div><b>{money(report.cost)}</b><small>Стоимость · {report.knownCost}/{report.records}</small></div><div><b>{report.tokens??'—'}</b><small>Токены · {report.knownTokens}/{report.records}</small></div></div>
 {report.groups.map(g=><div className="line usage-row" key={g.task+g.model}><span>{taskName[g.task]} · {g.model}<small>Записей: {g.records} · стоимость известна: {g.knownCost}</small></span><b>{money(g.knownCost?g.cost:null)}</b></div>)}
 <details><summary>Оценить стоимость альтернативных моделей</summary><p>Укажи ставки из <a href="https://openrouter.ai/models" target="_blank" rel="noreferrer">каталога OpenRouter</a> за миллион токенов. Это калькулятор, не тест качества или фактический счёт. Модель приложения не меняется.</p>
 <div className="chips">{Object.entries(taskName).map(([k,name])=><button type="button" key={k} className={task===k?'chosen':''} aria-pressed={task===k} onClick={()=>chooseTask(k)}>{name}</button>)}</div><p>{sample.count?'Среднее из '+sample.count+' записей с обеими разбивками токенов. Можно подставить его в пример.':'Нет сохранённых пар токенов. Введи собственный пример.'}</p>{sample.count>0&&<button type="button" onClick={()=>{setInput(String(sample.input));setOutput(String(sample.output))}}>Использовать среднее</button>}
 <div className="split"><label>Входные токены<input type="number" min="0" step="1" value={input} onChange={e=>setInput(e.target.value)}/></label><label>Выходные токены<input type="number" min="0" step="1" value={output} onChange={e=>setOutput(e.target.value)}/></label></div>
 {rates.map((r,i)=><div className="model-rate" key={i}><label>Модель {i===0?'A':'B'}<input value={r.name} maxLength={80} onChange={e=>setRates(rates.map((x,j)=>i===j?{...x,name:e.target.value}:x))}/></label><div className="split">{[['input','Вход · USD/1 млн'],['output','Выход · USD/1 млн']].map(([key,title])=><label key={key}>{title}<input type="number" min="0" step="any" value={r[key]} onChange={e=>setRates(rates.map((x,j)=>i===j?{...x,[key]:e.target.value}:x))}/></label>)}</div><div className="line">Оценка одного запроса<b>{money(compareModelCost(input,output,r.input,r.output))}</b></div></div>)}
 <small>Фото, кэширование, reasoning, минимальные сборы и маршрутизация могут менять фактическую цену. Сходная длина запроса не доказывает одинаковое качество.</small></details>
 </section>
}
