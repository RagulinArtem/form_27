import {transfer} from './transfer.mjs'
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import Board from '../app/Board.jsx'
import '../app/globals.css'
import {send,bindProfile,journal} from '../app/storage.js'

function Account({id,offline}){
 const [code,C]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false)
 const [issued,Issued]=useState(false)
 async function create(){
  B(true)
  try{
   const r=await send({action:'register'})
   C(r.code);Issued(true);M('')
  }catch{M('Создание профилей сейчас недоступно. Гостевой дневник работает локально.')}finally{B(false)}
 }
 async function migrate(file){
  if(!file)return
  B(true)
  try{
   if(file.size>10000000)throw Error()
   const raw=JSON.parse(await file.text())
   const db=journal(id)
   await db.sync()
   const items=transfer(raw,await db.all())
   if(!items.length){M('Новых записей нет. Проверь файл и совпадения.');return}
   if(!confirm('Перенести в текущий облачный профиль '+items.length+' записей? Пропущено '+(raw.length-items.length)+'. Без фото и переписки. Используй только собственный экспорт.'))return
   let count=0
   for(let i=0;i<items.length;i+=40)count+=(await send({action:'import',rows:items.slice(i,i+40)})).added
   await db.sync()
   alert('Добавлено записей · '+count)
   location.reload()
  }catch{M('Проверь сеть и JSON до 10 МБ. Повторный перенос пропустит уже добавленные записи.')}finally{B(false)}
 }
 async function change(){
  B(true)
  try{
   if(id&&!confirm('Завершить сеанс на этом устройстве? Локальные данные останутся в браузере.'))return
   const response=await send({action:id?'logout':'login',code:code.trim()})
   if(!response.ok)throw Error()
   localStorage.removeItem('forma-profile')
   location.reload()
  }catch{M('Проверь подключение и код доступа.')}finally{B(false)}
 }
 return <div className="accountPanel">
  <h4>{id?'Облачный профиль':'На этом устройстве'}</h4>
  <p>{id?'Записи этого профиля синхронизируются при подключении. Выход не очищает локальную копию. Используй личное устройство.':'Гостевые записи хранятся в этом браузере. После входа откроется отдельный дневник. В публичном профиле доступно до 5 МБ для фото и до 4000 записей в пределах 2 млн символов. Выйди, чтобы вернуться к гостевым записям.'}</p>
  {!id&&!issued&&<button type="button" className="btn" disabled={busy||offline} onClick={create}>Создать личный дневник</button>}
  {issued&&<><p>Сохрани этот секретный код в менеджере паролей, затем войди. Он открывает дневник на других устройствах. Без него восстановить доступ нельзя.</p><code style={{display:'block',overflowWrap:'anywhere',userSelect:'all'}}>{code}</code><button className="btn" type="button" onClick={()=>navigator.clipboard.writeText(code).then(()=>M('Код скопирован'),()=>M('Выдели код для копирования'))}>Скопировать код</button></>}
  {!id&&!issued&&<label>Код личного профиля<input type="password" autoComplete="off" maxLength={70} value={code} onChange={e=>C(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(!busy&&code)change()}}}/></label>}
  <button className="btn primary" type="button" disabled={busy||offline||!id&&!code} onClick={change}>{id?'Выйти из профиля':'Войти по коду'}</button>
  {id&&<label className="btn">Перенести JSON без фото<input hidden type="file" accept=".json,application/json" disabled={busy||offline} onChange={e=>{migrate(e.target.files[0]);e.target.value=''}}/></label>}
  {msg&&<p role="alert">{msg}</p>}
  <details><summary>Как установить на телефон</summary><p>На iPhone открой адрес в Safari. Нажми «Поделиться», затем «На экран Домой», включи «Открывать как веб-приложение» и нажми «Добавить». Установи до ввода записей и открой нужный профиль в самом приложении.</p><p>На Android в меню Chrome выбери установку приложения. Для автономной работы включи офлайн-доступ ниже.</p></details>
  <small>Версия · {__RELEASE__.slice(0,8)}</small>
 </div>
}
async function boot(){
 let id='',offline=false
 try{
  const response=await fetch('/api/session',{cache:'no-store'})
  if(!response.ok)throw Error()
  id=(await response.json()).id||''
  if(id)localStorage.setItem('forma-profile',id)
  else localStorage.removeItem('forma-profile')
 }catch{
  offline=true
  if(localStorage.getItem('forma-off')==='yes')id=localStorage.getItem('forma-profile')||''
 }
 bindProfile(id)
 createRoot(document.getElementById('root')).render(<Board uid={id} account={<Account id={id} offline={offline}/>}/>)
 if(offline)window.addEventListener('online',()=>location.reload(),{once:true})
}
boot()
