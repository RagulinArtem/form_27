import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recoveryRecord,isRecoveryRecord,recoverySummary} from '../app/recovery.mjs'
import {recoveryReview} from '../app/recovery-review.mjs'
import {periodReport} from '../app/progress-report.mjs'
import {transfer} from '../standalone/transfer.mjs'
import {healthShortcut,healthImport} from '../app/steps.mjs'
const today='2026-12-27',date='2026-12-26'
test('единый отдых: виды, минуты и старые записи остаются совместимыми',()=>{
 const rows=['rest','sauna','massage','mobility'].map((method,i)=>({...recoveryRecord({date,method,min:20,comment:' synthetic '}),id:'r'+i,updated:1}))
 assert.ok(rows.every(isRecoveryRecord));assert.equal(rows[0].min,undefined)
 assert.equal(recoverySummary(rows).rest.minutes,null)
 assert.equal(recoverySummary(rows).sauna.minutes,20)
 assert.equal(recoveryReview(rows,today).current.recovery.massage.minutes,20)
 assert.equal(periodReport(rows,today).sessions,0)
 assert.equal(periodReport(rows,today).recordedDays,1)
 assert.equal(transfer(rows).length,4)
 assert.throws(()=>recoveryRecord({date,method:'unknown',min:20}))
 assert.throws(()=>recoveryRecord({date,method:'massage',min:0}))
 assert.equal(isRecoveryRecord({...rows[0],min:15}),false)
})
test('дневной итог из Команд: точная дата, шаги/сон, прежний формат, ошибки',()=>{
 assert.deepEqual(healthShortcut('#health=2026-12-26,1234,450',today),{date,steps:1234,sleepMinutes:450})
 assert.deepEqual(healthShortcut('#health=2026-12-26,-,450',today),{date,sleepMinutes:450})
 assert.deepEqual(healthShortcut('#steps=2026-12-26,1234',today),{date,steps:1234})
 assert.deepEqual(healthShortcut('#health=2026-12-26,0,-',today),{date,steps:0})
 for(const hash of ['#health=2026-12-26,-,-','#health=2026-12-26,3,1441','#health=2026-12-26,3,0','#health=2026-12-28,3,450','#health=2026-02-31,3,450','#health=2026-12-26,3,450&foo=1'])assert.equal(healthShortcut(hash,today),null)
})
test('дневной итог: повтор без дублей, обновление ID, ручной сон не перезаписывается',()=>{
 const rec=healthShortcut('#health=2026-12-26,1234,450',today),fresh=healthImport(rec,[],today)
 assert.equal(fresh.items.length,2)
 assert.equal(fresh.items[1].sleep,7.5)
 assert.equal(fresh.items[1].id,'apple-sleep-'+date)
 assert.deepEqual(healthImport(rec,fresh.items,today).items,[])
 const revised=healthImport({...rec,sleepMinutes:480},fresh.items,today)
 assert.equal(revised.items.length,1);assert.equal(revised.items[0].id,fresh.items[1].id)
 const manual=healthImport(rec,[{...fresh.items[0]},{kind:'measure',date,id:'manual',sleep:8}],today)
 assert.equal(manual.manualSleep,true);assert.deepEqual(manual.items,[])
 assert.equal(transfer(fresh.items).length,2)
 const review=recoveryReview(fresh.items,today)
 assert.equal(review.days[1].sleep.value,7.5);assert.equal(review.days[1].sessions,0)
})
