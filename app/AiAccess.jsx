'use client'
import React from 'react'
import {send} from './storage'
import {RefreshCw,CloudOff,ShieldCheck} from 'lucide-react'
const messages={
 guest:['Открыт гостевой дневник','Для синхронизации и ИИ войди в свой профиль. На iPhone вход в Safari и в приложении на экране «Домой» может отличаться.'],
 expired:['Нужен повторный вход','Сеанс завершён или профиль изменился. Сохрани незавершённые данные и войди снова.'],
 profile:['У профиля нет доступа к ИИ','Проверь, что используешь тот же личный код, что и на другом устройстве. Новый дневник получает отдельные права.'],
 disabled:['Серверный ИИ на паузе','Для запросов отключён дневной или месячный бюджет.'],
 key:['Нет подключения к OpenRouter','Для серверного режима владельцу нужно настроить ключ на хостинге.'],
 offline:['Сервер недоступен','Локальный разбор недели и поиск продуктов доступны без сети.'],
 daily:['Дневной лимит исчерпан','Лимит обновится в 00:00 UTC.'],
 month:['Месячный резерв исчерпан','Включая резерв на запросы с неизвестной стоимостью.'],
 loading:['Проверяю подключение…',''],
 ready:['ИИ подключён',''],
 personal:['Подключён личный OpenRouter','Расходы списываются с личного ключа.']
}
export default function AiAccess({access,refresh,login,compact=false}){
 if(!access)return null
 const [title,detail]=messages[access.state]||messages.offline
 const signIn=['guest','expired'].includes(access.state)
 const Icon=access.ai?ShieldCheck:CloudOff
 return <div className={'aiAccess '+(access.ai?'aiReady':'')}>
  <div className="row flex"><strong role="status"><Icon size={17}/>{title}</strong>
   {!signIn&&<button type="button" className="text" onClick={refresh} disabled={access.state==='loading'} aria-label="Обновить статус ИИ"><RefreshCw size={16}/>Проверить</button>}</div>
  {detail&&<small>{detail}</small>}
  {access.left!=null&&<small>Осталось сегодня · {access.left} из {access.daily}</small>}
  {access.canLink&&!compact&&<Connect access={access} refresh={refresh}/>}
  {compact&&access.canLink&&!access.ai&&<small>Открой вкладку «Тренер», чтобы настроить личный OpenRouter.</small>}
  {signIn&&!compact&&<button type="button" className="btn" onClick={login}>Открыть настройки входа</button>}
  {signIn&&compact&&<small>Вход в профиль доступен в настройках вверху экрана.</small>}
 </div>
}

function Connect({access,refresh}){
 const [url,U]=React.useState(''),[code,C]=React.useState(''),[busy,B]=React.useState(false),[note,N]=React.useState('')
 async function change(action){
  if(busy)return
  B(true);N('')
  try{
   const r=await send(action==='ai-exchange'?{action,code:code.trim()}:{action})
   if(r.url){U(r.url);C('');return}
   if(action==='ai-exchange'){C('');U('')}
   if(r.error)return N(r.error)
   if(action==='ai-verify')N('OpenRouter принял ключ. Баланс и доступность модели проверяются при запросе.')
   else N(action==='ai-disconnect'?'Подключение удалено с устройства. Для отзыва ключа открой OpenRouter.':'Личный ключ подключён.')
  }catch{N('Не удалось завершить действие. Проверь сеть и обнови статус.')}
  finally{B(false);refresh()}
 }
 return <>
  {access.ai&&<button type="button" className="text" disabled={busy} onClick={()=>change('ai-verify')}>Проверить ключ без запроса к модели</button>}
  {access.personal?<><button type="button" className="btn" disabled={busy} onClick={()=>change('ai-disconnect')}>Отключить на этом устройстве</button>
   <small>После отключения снова применяются права профиля. Отозвать ключ можно в <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer">OpenRouter</a>.</small></>:
  <details className="linkAI">
   <summary>Подключить личный OpenRouter</summary>
   <small>Тренер и разбор еды будут использовать твой баланс OpenRouter. До 10 запросов в сутки на профиль. Ключ хранится на сервере в зашифрованном виде до выхода или окончания сеанса. Для другого устройства понадобится отдельное подключение.</small>
   {!url?<button type="button" className="btn" disabled={busy} onClick={()=>change('ai-connect')}>Начать подключение</button>:<>
    <a className="btn" target="_blank" rel="noreferrer" href={url}>1. Открыть OpenRouter ↗</a>
    <small>Проверь лимит и срок действия. Предложенные 5 USD и 30 дней можно изменить. Вернись сюда и вставь одноразовый код в течение 10 минут.</small>
    <label>2. Одноразовый код OpenRouter<input type="password" autoComplete="off" maxLength={1024} value={code} onChange={e=>C(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/></label>
    <button type="button" className="btn" disabled={busy||!code.trim()||/^sk-/i.test(code.trim())} onClick={()=>change('ai-exchange')}>Подтвердить подключение</button>
    <button type="button" className="text" disabled={busy} onClick={()=>{U('');C('')}}>Отменить</button>
   </>}
  </details>}
  {(note||busy)&&<small role="status">{busy?'Проверяю…':note}</small>}
 </>
}
