import {test} from 'node:test'
import assert from 'node:assert/strict'
import {saunaRecord,saunaSummary} from '../app/recovery.mjs'
import {recoveryReview} from '../app/recovery-review.mjs'
import {periodReport,personalRecords} from '../app/progress-report.mjs'
import {weeklyReview} from '../app/weekly.mjs'
import {focusPlan} from '../app/plan-focus.mjs'
import {evidence} from '../app/retrieval.mjs'
import {transfer} from '../standalone/transfer.mjs'
import {moves,skills} from '../app/engine.mjs'
const today='2026-12-27'
const sauna=(id,date=today,other={})=>({...saunaRecord({date,min:18,comment:' synthetic '}),id,updated:1,...other})
test('Баня: строго фактическая запись с минутами и необязательной заметкой, без RPE',()=>{
 assert.deepEqual(sauna('a'),{kind:'recovery',method:'sauna',date:today,min:18,comment:'synthetic',id:'a',updated:1})
 assert.equal(saunaRecord({date:today,min:1,comment:null}).comment,'')
 for(const min of ['',0,-1,1.5,1441,Infinity,'10'])assert.throws(()=>saunaRecord({date:today,min}))
 assert.throws(()=>saunaRecord({date:'2026-02-31',min:10}))
 assert.throws(()=>saunaRecord({date:today,min:10,comment:'x'.repeat(801)}))
 assert.deepEqual(saunaSummary([]),{sessions:0,minutes:null,ids:[]})
})
test('Баня учитывается отдельно в обзорах, не меняет счётчики тренировок и предписание',()=>{
 const training={id:'train',kind:'activity',sport:'Силовая',date:today,min:30,rpe:6,updated:1}
 const rows=[training,sauna('a'),sauna('a',today,{updated:2,min:25}),sauna('past','2026-12-20'),sauna('removed',today,{deleted:true}),sauna('future','2026-12-28'),sauna('invalid',today,{min:-1})]
 const review=recoveryReview(rows,today)
 assert.equal(review.current.sessions,1);assert.equal(review.days[0].minutes,30);assert.equal(review.days[0].maxRpe,6)
 assert.equal(review.current.saunaSessions,1);assert.equal(review.current.saunaMinutes,25)
 assert.equal(review.previous.saunaSessions,1);assert.equal(review.previous.saunaMinutes,18)
 assert.deepEqual(review.days[0].sauna,{sessions:1,minutes:25,ids:['a']})
 const report=periodReport(rows,today)
 assert.equal(report.sessions,1);assert.equal(report.activeDays,1);assert.equal(report.recordedDays,2);assert.equal(report.minutes,30);assert.equal(report.load,180);assert.equal(report.sauna.minutes,43)
 assert.deepEqual(personalRecords([sauna('a')],today,moves,skills),[])
 const week1=weeklyReview([training],today),week2=weeklyReview(rows,today)
 assert.deepEqual(week1,week2)
 const app={gear:[],time:60}
 assert.deepEqual(focusPlan([training],today,week1,week1.slots.map(x=>x.date),app),focusPlan(rows,today,week2,week2.slots.map(x=>x.date),app))
 const refs=evidence([training,sauna('a')],'баня и восстановление',today,'Цели')
 assert.ok(refs.some(x=>x.title==='Записи бани / сауны за неделю'&&x.text.includes('18 мин')))
 assert.match(refs.find(x=>x.title==='Неделя до '+today).text,/1 занятий/)
})
test('JSON переносит допустимую баню, не переносит фото, служебные поля и тренировочные значения',()=>{
 const row=sauna('a',today,{pending:true,image:'old',photo:'data:image/jpeg;base64,x',rpe:10,km:1})
 assert.deepEqual(transfer([row]),[{id:'a',...saunaRecord({date:today,min:18,comment:'synthetic'})}])
 assert.deepEqual(transfer([row],[{id:'a'}]),[])
 assert.deepEqual(transfer([sauna('blank',today,{min:0}),sauna('bad',today,{method:'bad'}),sauna('gone',today,{deleted:true})]),[])
})
