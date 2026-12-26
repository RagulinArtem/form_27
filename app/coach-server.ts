import {mealPrompt,parseMeal} from './meal-ai.mjs'
import {env} from 'cloudflare:workers'
import {prompt} from './retrieval.mjs'
export const model='openai/gpt-5.4'
export const enabled=()=>!!(env as any).OPENROUTER_API_KEY
export async function answer(o:any){
 const food=o.action==='estimate'
 if(!enabled())return {error:'Модель не подключена'}
 const text=String(o.text||'').slice(0,1200)
 if(!food&&(!text.trim()||!Array.isArray(o.refs)||o.refs.length>16||JSON.stringify(o.refs).length>8500))return {error:'Проверь объём контекста.'}
 const content:any[]=[{type:'text',text:food?text||'Блюдо на фото':JSON.stringify({question:text,sources:o.refs,previous:String(o.previous||'').slice(0,900)})}]
 if(food&&o.photo)content.push({type:'image_url',image_url:{url:o.photo}})
 try{
 const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+(env as any).OPENROUTER_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,messages:[{role:'system',content:food?mealPrompt:prompt},{role:'user',content}],max_tokens:food?2000:1250,reasoning:{effort:'none'},provider:{zdr:true,data_collection:'deny'},...(food?{response_format:{type:'json_object'}}:{})})})
 if(!r.ok)return {error:({401:'Проверь ключ OpenRouter.',402:'Нет баланса OpenRouter.',429:'Лимит запросов.'} as any)[r.status]||'Нет ответа провайдера. Попробуй позже.'}
 const data:any=await r.json(),result=data.choices?.[0]?.message?.content
 if(!result||typeof result!=='string')throw Error()
 const actualModel=typeof data.model==='string'?data.model.slice(0,120):model
 const usage=data.usage&&typeof data.usage==='object'?Object.fromEntries(['prompt_tokens','completion_tokens','total_tokens','cost'].filter(k=>typeof data.usage[k]==='number'&&Number.isFinite(data.usage[k])&&data.usage[k]>=0).map(k=>[k,data.usage[k]])):undefined
 if(!food)return {answer:result.slice(0,5000),model:actualModel,usage}
 const meal=parseMeal(JSON.parse(result))
 return {...meal,model:actualModel,usage}
 }catch{return {error:'Нет ответа от модели. Проверь сеть и попробуй позже.'}}
}
