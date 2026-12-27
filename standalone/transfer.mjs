import {validDay} from '../app/week-plan.mjs'
import {isRecoveryRecord,recoveryRecord} from '../app/recovery.mjs'
import {seasonGoalRecord,goalId} from '../app/season-goals.mjs'
const kinds=new Set(['activity','settings','measure','skill','meal','steps','knee','week-plan','food-day','recovery','season-goals'])
export function transfer(raw,existing=[]){
 if(!Array.isArray(raw)||raw.length>5000)throw Error('Нужен экспорт Форма 27 до 5000 записей.')
 const ids=new Set(existing.map(x=>x.id)),items=[]
 for(const row of raw){
  if(!row||!kinds.has(row.kind)||typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(row.id)||ids.has(row.id)||row.deleted||!validDay(row.date))continue
  if(['aches','items','work','days','missing','pain'].some(k=>row[k]!=null&&!Array.isArray(row[k])))continue
  if(Object.values(row).some(x=>x&&typeof x==='object'&&!Array.isArray(x)&&x!==row.config&&x!==row.usage&&x!==row.macros))continue
  if(row.work?.some(x=>!x||typeof x!=='object'||x.sets!=null&&(!Array.isArray(x.sets)||x.sets.some(s=>!s||typeof s!=='object'))))continue
  if(row.items?.some(x=>!x||typeof x.name!=='string'))continue
  if(row.kind==='skill'&&(!Number.isInteger(row.skill)||row.skill<0||row.skill>6||!Number.isInteger(row.stage)||row.stage<0||row.stage>5))continue
  const {pending,photo,image,updated,...item}=row
  if(JSON.stringify(item).length>23900)continue
  if(item.kind==='recovery'){if(!isRecoveryRecord(item))continue;items.push({id:item.id,...recoveryRecord(item)})}
  else if(item.kind==='season-goals'){try{if(item.id!==goalId)continue;items.push(seasonGoalRecord(item,item.date))}catch{continue}}
  else items.push(item)
  ids.add(row.id)
 }
 return items
}
