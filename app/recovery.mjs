import {validDay} from './week-plan.mjs'
export const recoveryMethods={rest:'День отдыха',sauna:'Баня / сауна',massage:'Массаж',mobility:'Мобильность / растяжка'}
export function recoveryLabel(method){return Object.hasOwn(recoveryMethods,method)?recoveryMethods[method]:'Восстановление'}
export function isRecoveryRecord(row){
 return !!row&&row.kind==='recovery'&&Object.hasOwn(recoveryMethods,row.method)&&!row.deleted&&validDay(row.date)&&
 (row.method==='rest'?row.min==null:Number.isInteger(row.min)&&row.min>=1&&row.min<=1440)&&
 (row.comment==null||typeof row.comment==='string'&&row.comment.length<=800)
}
// Factual journal only: minutes are not a recommendation or a measure of load.
export function recoveryRecord({date,method,min,comment=''}){
 const record={kind:'recovery',method,date,...(method==='rest'?{}:{min}),comment}
 if(!isRecoveryRecord(record))throw new RangeError('Выбери вид отдыха и укажи фактическое время в минутах (от 1 до 1440), если оно требуется.')
 return {...record,comment:(comment??'').trim()}
}
export const isSaunaRecord=row=>isRecoveryRecord(row)&&row.method==='sauna'
export const saunaRecord=v=>recoveryRecord({...v,method:'sauna'})
export function recoverySummary(rows){
 const valid=rows.filter(isRecoveryRecord)
 return Object.fromEntries(Object.keys(recoveryMethods).map(method=>{
  const records=valid.filter(r=>r.method===method)
  return [method,{sessions:records.length,minutes:method!=='rest'&&records.length?records.reduce((n,r)=>n+r.min,0):null,ids:records.map(r=>r.id).filter(Boolean)}]
 }))
}
export const saunaSummary=rows=>recoverySummary(rows).sauna
