import {validDay} from './week-plan.mjs'
export function isSaunaRecord(row){
 return !!row&&row.kind==='recovery'&&row.method==='sauna'&&!row.deleted&&validDay(row.date)&&Number.isInteger(row.min)&&row.min>=1&&row.min<=1440&&(row.comment==null||typeof row.comment==='string'&&row.comment.length<=800)
}
// Factual journal only: minutes are not a recommendation or a measure of load.
export function saunaRecord({date,min,comment=''}){
 const record={kind:'recovery',method:'sauna',date,min,comment}
 if(!isSaunaRecord(record))throw new RangeError('Укажи фактическое время в минутах (целое число от 1 до 1440).')
 return {...record,comment:(comment??'').trim()}
}
export function saunaSummary(rows){
 const records=rows.filter(isSaunaRecord)
 return {sessions:records.length,minutes:records.length?records.reduce((n,r)=>n+r.min,0):null,ids:records.map(r=>r.id).filter(Boolean)}
}
