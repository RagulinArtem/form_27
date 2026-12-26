import {latestRows} from './progress-report.mjs'
import {shiftDay} from './week-plan.mjs'
const finite=(x,max=Number.MAX_SAFE_INTEGER)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max
const token=x=>finite(x,1000000000)&&Number.isInteger(x)
export function providerMetadata(data,requested){
 const actual=typeof data?.model==='string'&&data.model.trim()?data.model.trim().slice(0,120):null
 const usage={};for(const k of ['prompt_tokens','completion_tokens','total_tokens'])if(token(data?.usage?.[k]))usage[k]=data.usage[k];if(finite(data?.usage?.cost,1000000))usage.cost=data.usage.cost
 return {model:actual??undefined,requested_model:requested,actual_model_reported:actual!==null,usage:Object.keys(usage).length?usage:undefined}
}
export function modelLabel(row){
 if(row?.actual_model_reported===true&&row.model)return row.model
 if(row?.actual_model_reported===false)return 'Запрошена '+(row.requested_model||'неизвестная модель')+' · ответившая не указана'
 if(row?.model)return row.model+' · старая запись'
 return 'Модель не указана'
}
export function usageSummary(rows,today,days=30){
 if(![7,30,90].includes(days))throw new RangeError('Invalid period')
 const from=shiftDay(today,1-days),valid=latestRows(rows,today).filter(x=>x.date>=from&&(x.kind==='chat'||x.kind==='meal'&&(x.estimate_source==='ai'||x.model||x.requested_model||x.usage)))
 const buckets=new Map(),sample={coach:{count:0,input:0,output:0},food:{count:0,input:0,output:0}}
 for(const row of valid){
  const task=row.kind==='chat'?'coach':'food',model=modelLabel(row),key=task+'|'+model,stats=buckets.get(key)||{task,model,records:0,knownCost:0,cost:0,knownTokens:0,tokens:0}
  stats.records++;if(finite(row.usage?.cost,1000000)){stats.knownCost++;stats.cost+=row.usage.cost}if(token(row.usage?.total_tokens)){stats.knownTokens++;stats.tokens+=row.usage.total_tokens}
  if(token(row.usage?.prompt_tokens)&&token(row.usage?.completion_tokens)){sample[task].count++;sample[task].input+=row.usage.prompt_tokens;sample[task].output+=row.usage.completion_tokens}buckets.set(key,stats)
 }
 const groups=[...buckets.values()].sort((a,b)=>a.task.localeCompare(b.task)||a.model.localeCompare(b.model)),knownCost=groups.reduce((n,x)=>n+x.knownCost,0),knownTokens=groups.reduce((n,x)=>n+x.knownTokens,0)
 return {from,to:today,records:valid.length,knownCost,cost:knownCost?groups.reduce((n,x)=>n+x.cost,0):null,knownTokens,tokens:knownTokens?groups.reduce((n,x)=>n+x.tokens,0):null,groups,sample:Object.fromEntries(Object.entries(sample).map(([k,x])=>[k,{count:x.count,input:x.count?Math.round(x.input/x.count):null,output:x.count?Math.round(x.output/x.count):null}]))}
}
function nonnegative(value,max){if(typeof value==='string'){if(!/^\d+(?:\.\d+)?$/.test(value.trim()))return null;value=Number(value)}return finite(value,max)?value:null}
export function compareModelCost(input,output,inputRate,outputRate){
 const a=nonnegative(input,1000000000),b=nonnegative(output,1000000000),c=nonnegative(inputRate,1000000),d=nonnegative(outputRate,1000000)
 if([a,b,c,d].some(v=>v===null)||!Number.isInteger(a)||!Number.isInteger(b))return null
 return (a*c+b*d)/1000000
}
