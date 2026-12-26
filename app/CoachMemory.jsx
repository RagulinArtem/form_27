'use client'
import React,{useState} from 'react'
import {BookOpen,Save,Trash2} from 'lucide-react'
import {memoryFields,memoryRecord,memoryId,longitudinalContext} from './coach-memory.mjs'
export default function CoachMemory({memory,rows,today,write}){
 const [values,setValues]=useState(()=>Object.fromEntries(memoryFields.map(([k])=>[k,memory?.[k]||'']))),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
 async function save(){setBusy(true);setError('');setMessage('');try{await write([memoryRecord(values,today)]);setMessage('Предпочтения сохранены.')}catch(e){setError(e instanceof RangeError?e.message:'Не удалось сохранить память.')}finally{setBusy(false)}}
 async function clear(){if(!confirm('Удалить сохранённые предпочтения тренера? Прежние ответы в журнале останутся.'))return;setBusy(true);setError('');try{await write([{id:memoryId,date:today,deleted:true}]);setValues({});setMessage('Предпочтения удалены.')}catch{setError('Не удалось удалить память.')}finally{setBusy(false)}}
 return <section className="coach-memory"><div className="row"><h3><BookOpen size={18}/> Память тренера</h3><small>{memory?'Сохранено':'Не настроена'}</small></div><p>Запиши цели и привычки, которые сам хочешь сохранить. Обновляй их вручную. Не вставляй ключи, пароли или другую ненужную личную информацию.</p>
 {memoryFields.map(([k,label])=><label key={k}>{label}<textarea maxLength={180} rows={2} value={values[k]||''} onChange={e=>setValues({...values,[k]:e.target.value})} placeholder="Короткая заметка по желанию"/><small>{(values[k]||'').length}/180</small></label>)}
 <div className="actions flex"><button type="button" className="primary" disabled={busy||!Object.values(values).some(x=>x.trim())} onClick={save}><Save size={16}/>Сохранить память</button>{memory&&<button type="button" disabled={busy} onClick={clear}><Trash2 size={16}/>Удалить память</button>}</div>{message&&<p role="status">{message}</p>}{error&&<p role="alert" className="warn">{error}</p>}
 <details><summary>Обзор 90 дней из записей</summary><p>{longitudinalContext(rows,today)}</p></details><small>Память синхронизируется в личном дневнике. В запрос попадёт только после выбора галочки «Добавить память и обзор 90 дней»; удаление памяти не удаляет контекст прежних ответов.</small>
 </section>
}
