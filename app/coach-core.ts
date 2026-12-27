import {mealPrompt,parseMeal} from './meal-ai.mjs'
import {prompt} from './retrieval.mjs'
import {providerMetadata} from './ai-usage.mjs'
export const model='openai/gpt-5.4'
export function makeCoach(env:{OPENROUTER_API_KEY?:string}){
const key=env.OPENROUTER_API_KEY?.trim()
const enabled=()=>Boolean(key)
async function answer(o:any){
 const food=o.action==='estimate'
 if(!enabled())return {error:'Модель не подключена'}
 const text=String(o.text||'').slice(0,1200)
 if(!food&&(!text.trim()||!Array.isArray(o.refs)||o.refs.length>16||JSON.stringify(o.refs).length>8500))return {error:'Проверь объём контекста.'}
 if(food&&!o.photo&&!text.trim())return {error:'Прикрепи фото или опиши блюдо.'}
 const content:any[]=[{type:'text',text:food?text||'Блюдо на фото':JSON.stringify({question:text,sources:o.refs,previous:String(o.previous||'').slice(0,900)})}]
 if(food&&o.photo)content.push({type:'image_url',image_url:{url:o.photo}})
 try{
 const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,messages:[{role:'system',content:food?mealPrompt:prompt},{role:'user',content}],max_tokens:food?2000:1250,reasoning:{effort:'none'},provider:{zdr:true,data_collection:'deny',max_price:{prompt:5,completion:30,request:0,image:0.05},allow_fallbacks:true},...(food?{response_format:{type:'json_object'}}:{})})})
 const data:any=await r.json().catch(()=>null)
 if(!r.ok||data?.error){
  const code=r.ok?Number(data.error.code):r.status
  const reason=({400:'Провайдер отклонил формат запроса. Проверь описание или замени фото.',401:'OpenRouter отклонил ключ. Проверь подключение ИИ.',402:'В OpenRouter недостаточно средств или исчерпан лимит ключа.',403:'OpenRouter запретил запрос. Проверь разрешения ключа и модели.',404:'Нет доступного маршрута GPT-5.4 с заданной приватностью и ценой.',408:'Провайдер не успел ответить. Повтори позже.',413:'Фото слишком большое. Попробуй уменьшить его.',429:'OpenRouter ограничил частоту запросов. Повтори позже.',502:'Провайдер модели временно недоступен.',503:'Сейчас нет свободного маршрута для модели.'} as Record<number,string>)[code]
  return {error:reason||'Ошибка сервиса ИИ. Повтори позже.',providerStatus:Number.isInteger(code)?code:undefined}
 }
 const result=data?.choices?.[0]?.message?.content
 const metadata=providerMetadata(data,model)
 if(data?.choices?.[0]?.finish_reason==='length')return {...metadata,error:'Ответ обрезан. Сократи вопрос или раздели блюдо на части.'}
 if(!result||typeof result!=='string')return {...metadata,error:'Модель не вернула результат. Попробуй уточнить запрос.'}
 if(!food)return {answer:result.slice(0,5000),...metadata}
 try{
  const meal=parseMeal(JSON.parse(result.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'')))
  return {...meal,...metadata,estimate_source:'ai'}
 }catch{return {...metadata,error:'Ответ пришёл без разбора состава. Уточни блюдо и размер порции.'}}
 }catch(e){return {error:(e as Error)?.name==='TimeoutError'?'Модель не ответила за 45 секунд. Повтори позже.':'Не удалось связаться с OpenRouter. Проверь сеть и попробуй позже.'}}
}
return {enabled,answer}
}
