'use client'
import {useState,useEffect,useRef} from 'react'
import {Sparkles,Send,Trash2,Pause,Play,RotateCw,StepBack,StepForward} from 'lucide-react'
import {evidence} from './retrieval.mjs'
import {send} from './storage'
import {moves,places,gear,areas} from './engine.mjs'
import {draw,cams} from './pose'
export function Trainer({d,p,rows,ai,title,write,initial,review}){
 const [q,Q]=useState(initial||''),[busy,B]=useState(false),[err,ErrorText]=useState(''),[personal,Personal]=useState(true),[follow,Follow]=useState(false)
 const history=rows.filter(x=>x.kind==='chat')
 const ctx=title+' · '+places[p.place]+' · '+p.time+' мин · '+p.gear.map(i=>gear[i]).join(', ')+'. '+(p.pain.length?'Дискомфорт '+p.pain.map(i=>areas[i]).join(', ')+'. ':'')+(p.stop?'Тренировку отменить.':!p.jumpReady?'Без прыжков.':'Только низкие прыжки при отсутствии симптомов.')
 const weekContext=review&&/недел|план/.test(q.toLowerCase())?' Предварительный недельный обзор: '+review.notes.join(' ')+' Ритм: '+review.slots.map(s=>s.date+' '+s.label).join('; '):''
 const refs=evidence(personal?rows:[],q,d,personal?ctx+weekContext:'')
 const previous=follow&&personal&&history.length?(history[0].question+' / '+history[0].answer).slice(0,900):''
 async function ask(){
 if(!q.trim()||busy)return
 B(true);ErrorText('')
 try{const r=await send({action:'coach',text:q,refs,previous});if(!r.answer){ErrorText(r.error||'Сервис пока недоступен.');return}
 await write([{id:crypto.randomUUID(),date:d,kind:'chat',question:q,answer:r.answer,refs,model:r.model,usage:r.usage}]);Q('');Follow(false)}
 catch{ErrorText('Не удалось получить ответ или сохранить его. Проверь подключение.')}finally{B(false)}
 }
 return <div className="layout coach"><div className="stack"><section><div className="row"><h3>Спроси тренера</h3><small>GPT-5.4</small></div>
 <div className="chips">{['Как улучшить касание без прыжков?','Разбери мою неделю','Сравни жим с Benchmark #001','Как перейти к чистому выходу?','Что уже получается при моём росте?'].map(x=><button key={x} onClick={()=>Q(x)}>{x}</button>)}</div>
 <textarea aria-label="Вопрос тренеру" rows={4} value={q} maxLength={1200} placeholder="Опиши вопрос, инвентарь или ощущения…" onChange={e=>Q(e.target.value)}/>
 <label className="check"><input type="checkbox" checked={personal} onChange={e=>Personal(e.target.checked)}/>Учитывать профиль и журнал</label>
 {!!history.length&&personal&&<label className="check"><input type="checkbox" checked={follow} onChange={e=>Follow(e.target.checked)}/>Продолжить последний разговор</label>}
 <details><summary>Что отправится модели · {refs.length}</summary><References refs={refs}/>{previous&&<p>{previous}</p>}</details>
 <p className="fine">Вопрос и выбранный контекст уйдут через OpenRouter в модель OpenAI. Запрос платный. Фото и заметки из журнала в подборку не входят. Ответ сохранится в дневнике.</p>
 <button className="primary" disabled={!q.trim()||busy||!ai} onClick={ask}><Send size={17}/>{busy?'Разбираю записи…':'Спросить'}</button>
 {!ai&&<p>Для ответов нужна связь с сервером. Проверь синхронизацию.</p>}{err&&<p className="warn">{err}</p>}</section>
 {history.map(x=><section key={x.id}><small>{x.date} · {x.model}{typeof x.usage?.total_tokens==='number'?' · '+x.usage.total_tokens+' токенов':''}{typeof x.usage?.cost==='number'?' · <h4>{x.question}</h4><div className="answer">{x.answer}</div><details><summary>Контекст ответа · {x.refs.length}</summary><References refs={x.refs}/></details><button className="text" onClick={()=>{if(confirm('Удалить этот вопрос и ответ?'))write([{id:x.id,date:x.date,deleted:true}])}}><Trash2 size={16}/>Удалить</button></section>)}</div>
 <div className="stack"><section className="coachGoal"><Sparkles/><h3>Сегодня</h3><p>{ctx}</p></section><section><h3>Как читать ответ</h3><p>Цифры в скобках соответствуют материалам под ответом. Проверь даты, подходы и ограничения. Тренер не меняет план автоматически.</p><p>При боли остановись. Для диагностики и возвращения к нагрузке после травмы нужен специалист.</p></section></div></div>
}
function References({refs}){return <div className="refs">{refs.map(x=><div key={x.id}><b>[{x.id}] {x.title}</b><p>{x.text}</p>{x.url&&<a href={x.url} target="_blank" rel="noreferrer">Первоисточник</a>}</div>)}</div>}
const phases={
 jump:['Старт','Подсед','Толчок','Полёт','Посадка'],squat:['Старт','Вниз','Низ','Подъём'],air:['Старт','Вниз','Пауза','Подъём'],pull:['Вис','Тяга','Верх','Вниз'],rdl:['Старт','Наклон','Низ','Возврат'],split:['Стойка','Вниз','Низ','Вверх'],bench:['Старт','Вниз','Касание','Жим'],floor:['Планка','Вниз','Низ','Вверх'],bridge:['Старт','Подъём','Верх','Возврат'],plank:['Опора','Удержание'],chair:['Сидя','Подъём','Вверху','Возврат'],calf:['Опора','Подъём','Пауза','Вниз'],curl:['Старт','Сгибание','Верх','Вниз'],row:['Старт','Тяга','Пауза','Возврат'],raise:['Старт','Вверх','Пауза','Вниз']}
const cues={jump:['Вся стопа на полу.','Руки назад.','Выпрямись, руки вверх.','Вытянись вверх.','Мягкая посадка и пауза.'],bench:['Упоры или страхующий.','Кисти над локтями.','Не отбивай гриф.','Вверх и немного к стойкам.'],floor:['Собери корпус.','Локти по диагонали назад.','Поясница нейтральна.','Поднимай корпус целиком.'],pull:['Стабилизируй плечи.','Локти вниз.','Не тянись подбородком.','Опускайся плавно.'],air:['Опора на всю стопу.','Колени по линии стоп.','Только комфортная глубина.','Без рывка.'],chair:['Стопы у стула.','Слегка наклонись вперёд.','Сохрани баланс.','Садись медленно.']}
export function Demo({id,cue}){
 const cv=useRef(),[go,G]=useState(false),[az,A]=useState(cams[id][0]),[t,T]=useState(0),[slow,Z]=useState(false),pointer=useRef(null)
 const items=phases[id],ts=id==='jump'?[0,.26,.43,.56,.82]:items.map((_,i)=>i/items.length),phase=ts.findLastIndex(x=>x<=t)
 useEffect(()=>{if(cv.current)draw(cv.current,id,t,az)},[id,t,az])
 useEffect(()=>{if(!go)return;let f,prev=performance.now();function loop(now){const gap=now-prev;if(gap>=48){T(a=>(a+Math.min(100,gap)/(slow?8000:4000))%1);prev=now}f=requestAnimationFrame(loop)}f=requestAnimationFrame(loop);return()=>cancelAnimationFrame(f)},[go,slow])
 function set(t){G(false);T(t)}
 return <div className="demo"><canvas ref={cv} width="360" height="360" aria-label="3D-модель. Проведи пальцем для поворота." onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointer.current=[e.clientX,az]}} onPointerMove={e=>{if(pointer.current)A(pointer.current[1]+(pointer.current[0]-e.clientX)*.017)}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null}/>
 <input type="range" min="0" max="1" step=".001" value={t} onChange={e=>set(+e.target.value)} aria-label="Фаза движения"/>
 <div className="controls">{[[StepBack,'Предыдущий этап',()=>set(ts[(phase+items.length-1)%items.length])],[go?Pause:Play,go?'Пауза':'Пуск',()=>G(!go)],[StepForward,'Следующий этап',()=>set(ts[(phase+1)%items.length])],[RotateCw,'Ракурс',()=>A(az+.785)]].map(([I,n,fn])=><button type="button" key={n} aria-label={n} title={n} onClick={fn}><I size={18}/></button>)}<button type="button" onClick={()=>Z(!slow)}>{slow?'½×':'1×'}</button></div>
 <div className="chips">{items.map((n,i)=><button type="button" key={n} className={i===phase?'chosen':''} onClick={()=>set(ts[i])}>{n}</button>)}</div><p>{cues[id]?.[phase]||cue}</p></div>
}
export function Atlas({ask}){
 const all=moves.filter(x=>x.pose),[id,I]=useState(36),m=moves[id]
 return <section><div className="row"><h3>Техника в 3D</h3><small>{all.length} упражнений</small></div><div className="split"><div><select value={id} aria-label="Упражнение в 3D" onChange={e=>I(+e.target.value)}>{all.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><p>{m.cue}</p><small>Схема для изучения техники. Амплитуда и скорость индивидуальны. Перетаскивай модель для поворота. Выбирай этапы под ней.</small><button className="text" onClick={()=>ask('Разбери технику упражнения «'+m.name+'» с моими ограничениями.')}><Sparkles size={16}/>Спросить тренера</button></div><Demo key={m.id} id={m.pose} cue={m.cue}/></div></section>
}
+x.usage.cost.toFixed(5):''}</small><h4>{x.question}</h4><div className="answer">{x.answer}</div><details><summary>Контекст ответа · {x.refs.length}</summary><References refs={x.refs}/></details><button className="text" onClick={()=>{if(confirm('Удалить этот вопрос и ответ?'))write([{id:x.id,date:x.date,deleted:true}])}}><Trash2 size={16}/>Удалить</button></section>)}</div>
 <div className="stack"><section className="coachGoal"><Sparkles/><h3>Сегодня</h3><p>{ctx}</p></section><section><h3>Как читать ответ</h3><p>Цифры в скобках соответствуют материалам под ответом. Проверь даты, подходы и ограничения. Тренер не меняет план автоматически.</p><p>При боли остановись. Для диагностики и возвращения к нагрузке после травмы нужен специалист.</p></section></div></div>
}
function References({refs}){return <div className="refs">{refs.map(x=><div key={x.id}><b>[{x.id}] {x.title}</b><p>{x.text}</p>{x.url&&<a href={x.url} target="_blank" rel="noreferrer">Первоисточник</a>}</div>)}</div>}
const phases={
 jump:['Старт','Подсед','Толчок','Полёт','Посадка'],squat:['Старт','Вниз','Низ','Подъём'],air:['Старт','Вниз','Пауза','Подъём'],pull:['Вис','Тяга','Верх','Вниз'],rdl:['Старт','Наклон','Низ','Возврат'],split:['Стойка','Вниз','Низ','Вверх'],bench:['Старт','Вниз','Касание','Жим'],floor:['Планка','Вниз','Низ','Вверх'],bridge:['Старт','Подъём','Верх','Возврат'],plank:['Опора','Удержание'],chair:['Сидя','Подъём','Вверху','Возврат'],calf:['Опора','Подъём','Пауза','Вниз'],curl:['Старт','Сгибание','Верх','Вниз'],row:['Старт','Тяга','Пауза','Возврат'],raise:['Старт','Вверх','Пауза','Вниз']}
const cues={jump:['Вся стопа на полу.','Руки назад.','Выпрямись, руки вверх.','Вытянись вверх.','Мягкая посадка и пауза.'],bench:['Упоры или страхующий.','Кисти над локтями.','Не отбивай гриф.','Вверх и немного к стойкам.'],floor:['Собери корпус.','Локти по диагонали назад.','Поясница нейтральна.','Поднимай корпус целиком.'],pull:['Стабилизируй плечи.','Локти вниз.','Не тянись подбородком.','Опускайся плавно.'],air:['Опора на всю стопу.','Колени по линии стоп.','Только комфортная глубина.','Без рывка.'],chair:['Стопы у стула.','Слегка наклонись вперёд.','Сохрани баланс.','Садись медленно.']}
export function Demo({id,cue}){
 const cv=useRef(),[go,G]=useState(false),[az,A]=useState(cams[id][0]),[t,T]=useState(0),[slow,Z]=useState(false),pointer=useRef(null)
 const items=phases[id],ts=id==='jump'?[0,.26,.43,.56,.82]:items.map((_,i)=>i/items.length),phase=ts.findLastIndex(x=>x<=t)
 useEffect(()=>{if(cv.current)draw(cv.current,id,t,az)},[id,t,az])
 useEffect(()=>{if(!go)return;let f,prev=performance.now();function loop(now){const gap=now-prev;if(gap>=48){T(a=>(a+Math.min(100,gap)/(slow?8000:4000))%1);prev=now}f=requestAnimationFrame(loop)}f=requestAnimationFrame(loop);return()=>cancelAnimationFrame(f)},[go,slow])
 function set(t){G(false);T(t)}
 return <div className="demo"><canvas ref={cv} width="360" height="360" aria-label="3D-модель. Проведи пальцем для поворота." onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointer.current=[e.clientX,az]}} onPointerMove={e=>{if(pointer.current)A(pointer.current[1]+(pointer.current[0]-e.clientX)*.017)}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null}/>
 <input type="range" min="0" max="1" step=".001" value={t} onChange={e=>set(+e.target.value)} aria-label="Фаза движения"/>
 <div className="controls">{[[StepBack,'Предыдущий этап',()=>set(ts[(phase+items.length-1)%items.length])],[go?Pause:Play,go?'Пауза':'Пуск',()=>G(!go)],[StepForward,'Следующий этап',()=>set(ts[(phase+1)%items.length])],[RotateCw,'Ракурс',()=>A(az+.785)]].map(([I,n,fn])=><button type="button" key={n} aria-label={n} title={n} onClick={fn}><I size={18}/></button>)}<button type="button" onClick={()=>Z(!slow)}>{slow?'½×':'1×'}</button></div>
 <div className="chips">{items.map((n,i)=><button type="button" key={n} className={i===phase?'chosen':''} onClick={()=>set(ts[i])}>{n}</button>)}</div><p>{cues[id]?.[phase]||cue}</p></div>
}
export function Atlas({ask}){
 const all=moves.filter(x=>x.pose),[id,I]=useState(36),m=moves[id]
 return <section><div className="row"><h3>Техника в 3D</h3><small>{all.length} упражнений</small></div><div className="split"><div><select value={id} aria-label="Упражнение в 3D" onChange={e=>I(+e.target.value)}>{all.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><p>{m.cue}</p><small>Схема для изучения техники. Амплитуда и скорость индивидуальны. Перетаскивай модель для поворота. Выбирай этапы под ней.</small><button className="text" onClick={()=>ask('Разбери технику упражнения «'+m.name+'» с моими ограничениями.')}><Sparkles size={16}/>Спросить тренера</button></div><Demo key={m.id} id={m.pose} cue={m.cue}/></div></section>
}
