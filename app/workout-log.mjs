import {moves,options,focusSets} from './engine.mjs'
import {validDay} from './week-plan.mjs'

export const setUnit=m=>m?.dose?.endsWith('мин')?'мин':/ с( |$)/.test(m?.dose)?'сек':'повт.'
export function prescription(id,p={},position=0){
 const m=moves[id],base=Number(m.dose.match(/^(\d+) ×/)?.[1]||1)
 let count=base
 if([6,7,8].includes(p.focus)){
  if(p.time<=20)count=Math.min(base,position===2?1:2)
  else if(p.time<=40)count=Math.min(base,2)
  if(focusSets(p.focus,m)&&p.reduced)count=Math.max(1,count-1)
 }
 return {id,count,dose:m.dose.replace(/^\d+ ×/,count+' ×')}
}
export const plannedEntry=({id,count,dose,pair,order,rest,phase})=>({id,done:false,unit:setUnit(moves[id]),dose,...(pair?{pair,order}:{}),...(rest!=null?{rest}:{}),...(phase?{phase}:{}),sets:Array.from({length:count},()=>({}))})
export const performed=id=>({id,done:true,unit:setUnit(moves[id]),sets:[],recordOnly:true})
export function appendPerformed(work,ids){
 const result=work.map(x=>({...x}))
 for(const id of new Set(ids)){
  if(!moves[id])continue
  const i=result.findIndex(x=>x.id===id)
  if(i<0)result.push(performed(id))
  else if(!result[i].done)result[i]={...result[i],done:true,recordOnly:true}
 }
 return result
}
export function readAddition(hash,today){
 const m=/^#work-add=(\d{4}-\d{2}-\d{2})\.([0-9.]{1,60})$/.exec(hash)
 if(!m||!validDay(m[1])||m[1]>today)return null
 const ids=[...new Set(m[2].split('.').map(x=>/^\d{1,3}$/.test(x)?+x:-1))]
 return ids.length<=12&&ids.every(id=>moves[id])?{date:m[1],ids}:null
}
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').trim()
const aliases={90:'бабочка ноги отведение',91:'болгарский присед выпады гантели',92:'жим машины ногами платформа leg press',93:'бабочка ноги приведение',40:'бабочка грудь',38:'жим на наклонной',12:'жим штанги грудь',14:'турник спина',101:'брусья отжимания',102:'низкий турник австралийская тяга',103:'французские отжимания трицепс',104:'подъем ног в висе пресс',106:'выпрыжки из приседания прыжки',107:'подъем ног уголок пресс'}
export function choicesFor(work,query,config){
 const allowed=config?new Set([...new Set(moves.map(m=>m.group))].flatMap(g=>options(g,config)).filter(m=>config.focus!==12||m.gear<0).map(m=>m.id)):null
 return moves.filter(m=>(!allowed||allowed.has(m.id))&&!work.some(x=>x.id===m.id)&&normalize(query).split(/\s+/).every(t=>normalize(m.name+' '+(aliases[m.id]||'')).includes(t)))
}
export const filled=s=>s.n!==undefined&&s.n!==null&&s.n!==''
export const hasWeight=s=>s.kg!==undefined&&s.kg!==null&&s.kg!==''
export const hasInput=x=>x.done||x.sets?.some(s=>s.done||filled(s)||hasWeight(s))
export function validateWork(work){
 let pending=0
 for(const [index,x] of work.entries()){
  for(const s of x.sets||[]){
   if(!filled(s)&&!s.done&&!hasWeight(s))continue
   if(!Number.isInteger(+s.n)||+s.n<1||+s.n>999||hasWeight(s)&&(!Number.isFinite(+s.kg)||+s.kg<0||+s.kg>2000))
    return {index,error:'Проверь результат · '+(moves[x.id]?.name||'упражнение')+'. Заполни повторы или время. Если цифр нет, очисти поле веса.'}
   if(!s.done)pending++
  }
 }
 return {pending}
}
export function finishWork(work){
 return work.map(x=>{
  const sets=(x.sets||[]).filter(filled).map(s=>({...s,done:true}))
  return {...x,unit:x.unit||setUnit(moves[x.id]),done:sets.length>0||!!x.done,sets,recordOnly:!sets.length&&!!x.done}
 })
}
export function summaryText(x){
 const list=(x.sets||[]).filter(s=>s.done&&filled(s))
 return list.length?list.map(s=>(hasWeight(s)?s.kg+' кг × ':'')+s.n).join(' / ')+' '+(x.unit||setUnit(moves[x.id])):'Выполнено без цифр'
}
