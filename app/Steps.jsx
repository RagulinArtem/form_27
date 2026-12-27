'use client'
import {useState} from 'react'
import {parseSteps,healthImport} from './steps.mjs'
import {Footprints,Upload} from 'lucide-react'
export function Steps({d,rows,store}){
 const [draft,set]=useState(''),[day,Day]=useState(d),[sources,S]=useState(new Map()),[source,P]=useState(''),[busy,B]=useState(false),[msg,M]=useState('')
 const [workouts,Workouts]=useState([]),[picks,Pick]=useState([]),[sleepSources,SleepSources]=useState(new Map()),[sleepSource,SleepSource]=useState('')
 const all=new Map(rows.filter(x=>x.kind==='steps').map(x=>[x.date,x.steps]))
 const selected=[...(sources.get(source)||[])].sort(([a],[b])=>b.localeCompare(a)).slice(0,365)
 const changed=selected.filter(([k,n])=>all.get(k)!==Math.round(n))
 const selectedSleep=[...(sleepSources.get(sleepSource)||[])].sort(([a],[b])=>b.localeCompare(a)).slice(0,365)
 const sleepReview=selectedSleep.map(([date,sleepMinutes])=>healthImport({date,sleepMinutes,source:'apple-health-export'},rows,d))
 const sleepItems=sleepReview.flatMap(r=>r.items),manualSleep=sleepReview.filter(r=>r.manualSleep).length
 async function load(file){
 if(!file)return
 B(true);M('Читаю файл на устройстве…');S(new Map())
 Workouts([]);Pick([]);SleepSources(new Map());SleepSource('')
 try{const batch=new Map(),sleep=new Map(),m=await parseSteps(file,d,batch,sleep)
 const fresh=[...batch.values()].filter(x=>!rows.some(r=>r.id===x.id)).sort((a,b)=>b.id.localeCompare(a.id)).slice(0,100)
 Workouts(fresh)
 if(!m.size&&!fresh.length&&!sleep.size)throw Error('В файле нет поддерживаемых шагов, сна или тренировок.')
 S(m);P([...m.keys()][0]||'');SleepSources(sleep);SleepSource([...sleep.keys()][0]||'');M('Проверь источники и подтверди только нужные итоги.')}catch(e){M(e.message)}finally{B(false)}
 }
 async function save(items){
 B(true)
 try{await store(items.map(([date,n])=>({kind:'steps',date,id:'steps-'+date,steps:Math.round(n)})));M('Дней записано · '+items.length);set('');S(new Map())}catch{M('Не удалось сохранить. Проверь место на устройстве.')}finally{B(false)}
 }
 return <section><div className="row"><h3><Footprints size={21}/> Apple Health · шаги и сон</h3><strong>{all.get(d)?.toLocaleString('ru')??'—'} сегодня</strong></div>
 <p>Введи дневной итог или выбери выгрузку из «Здоровья» на iPhone либо CSV с часов. Результат появится в «Прогрессе».</p>
 <div className="split"><label>Дата<input type="date" value={day} max={d} onChange={e=>Day(e.target.value)}/></label><label>Итого за день<input type="number" min="0" max="999999" value={draft} placeholder={String(all.get(day)??'Шаги')} onChange={e=>set(e.target.value)}/></label></div>
 <div className="actions flex"><button disabled={busy||!day||day>d||!/^\d{1,6}$/.test(draft)} onClick={()=>save([[day,+draft]])}>{all.has(day)?'Обновить итог':'Записать'}</button><label className="btn"><Upload size={16}/>ZIP, XML или CSV<input hidden type="file" accept=".zip,.xml,.csv" disabled={busy} onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label></div>
 {selected.length>0&&<><p>Выбери один источник. Совпадающие даты будут обновлены.</p><select value={source} onChange={e=>P(e.target.value)}>{[...sources.keys()].map(k=><option key={k}>{k}</option>)}</select>
 <p>{selected.at(-1)[0]} — {selected[0][0]} · {selected.length} дн. · заменится {changed.filter(([k])=>all.has(k)).length}</p>
 {selected.slice(0,4).map(([k,n])=><div key={k} className="line">{k}<b>{Math.round(n)}</b></div>)}
 <button disabled={busy||!changed.length} onClick={()=>save(changed)}>{changed.length?'Сохранить · '+changed.length:'Уже записано'}</button> <button disabled={busy} onClick={()=>S(new Map())}>Отмена</button></>}
 {selectedSleep.length>0&&<div className="progress-review"><h4>Сон Apple Health · дневные итоги</h4><p>Выбери один источник. Время в постели не считается сном; перекрывающиеся фазы объединены, отмеченные периоды бодрствования исключены. Ночь отнесена к локальной дате её окончания, паузы не считаются сном. Итоги могут отличаться от приложения «Здоровье».</p><label>Источник сна<select value={sleepSource} onChange={e=>SleepSource(e.target.value)}>{[...sleepSources.keys()].map(k=><option key={k}>{k}</option>)}</select></label><p>{selectedSleep.at(-1)[0]} — {selectedSleep[0][0]} · {selectedSleep.length} дн. · новых или обновляемых {sleepItems.length} · ручных замеров сохранено {manualSleep}</p>{selectedSleep.slice(0,4).map(([k,n])=><div key={k} className="line"><span>{k}</span><b>{Math.floor(n/60)} ч {n%60} мин</b></div>)}<div className="actions flex"><button type="button" disabled={busy||!sleepItems.length} onClick={async()=>{B(true);try{await store(sleepItems);M('Дней сна записано · '+sleepItems.length);SleepSources(new Map())}catch{M('Не удалось сохранить итоги сна.')}finally{B(false)}}}>{sleepItems.length?'Подтвердить сон · '+sleepItems.length:'Новых итогов нет'}</button><button type="button" disabled={busy} onClick={()=>SleepSources(new Map())}>Отмена</button></div></div>}
 {msg&&<p role="status">{msg}</p>}
 {workouts.length>0&&<details open><summary>Занятия Apple Health · {workouts.length}</summary><p>Проверь совпадения с ручным вводом. Переносятся только отмеченные тренировки. Тяжесть RPE можно добавить в журнале.</p><div style={{maxHeight:290,overflow:'auto'}}>{workouts.map(x=><label key={x.id} className="check"><input type="checkbox" checked={picks.includes(x.id)} onChange={e=>Pick(e.target.checked?[...picks,x.id]:picks.filter(k=>k!==x.id))}/>{x.date} · {x.title} · {x.min} мин {rows.some(r=>r.kind==='activity'&&r.date===x.date&&r.sport===x.sport)?'· проверь дубль':''}</label>)}</div><button disabled={busy||!picks.length} onClick={async()=>{B(true);try{await store(workouts.filter(x=>picks.includes(x.id)));Workouts(workouts.filter(x=>!picks.includes(x.id)));M('Добавлено занятий · '+picks.length);Pick([])}catch{M('Ошибка записи')}finally{B(false)}}}>Добавить · {picks.length}</button></details>}
 <details><summary>Как выгрузить данные</summary><p>На iPhone открой «Здоровье» → профиль → экспорт всех данных здоровья. Сохрани архив в «Файлы» и выбери здесь. Для других приложений подойдёт CSV с шапкой date;steps и строками вида 2026-12-25;8520.</p><p>Файл разбирается на устройстве. В журнал попадут только подтверждённые дневные суммы шагов и сна за последние 365 дат из файла и выбранные занятия из 100 последних новых записей. Для шагов и занятий учитывается дата начала, для сна — локальная дата окончания эпизода. Итоги одного источника могут отличаться от сводки телефона. Повтори импорт для обновления.</p></details>
 <details><summary>Apple Watch и «Команды» iPhone</summary><p>Передай дневные итоги за завершившийся локальный день: шаги и минуты фактического сна (дата пробуждения). Не складывай данные разных устройств или перекрывающиеся фазы сна. В «Командах» выбери один источник Apple Health, вычисли итоги, подставь дату yyyy-MM-dd и целые числа; если показателя нет, поставь «-». Открой URL и подтверди значения в личном профиле.</p><code style={{overflowWrap:'anywhere'}}>{typeof location==='undefined'?'':location.origin}/#health=2026-12-25,8520,450</code><p>Повторный ввод обновляет тот же дневной итог без дублей. Если сон уже внесён вручную, он сохранится. Старый формат #steps=дата,шаги тоже работает. Ссылка содержит личные итоги: не отправляй её другим. Формат поддерживается приложением; автоматизацию на iPhone нужно настроить и проверить отдельно.</p></details>
 </section>
}
