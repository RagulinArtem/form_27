import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sleepSample,dailySleep} from '../app/apple-sleep.mjs'
import {parseSteps,healthImport} from '../app/steps.mjs'
const today='2026-12-27'
const rec=(v,s,e,source='Watch')=>'<Record type="HKCategoryTypeIdentifierSleepAnalysis" value="HKCategoryValueSleepAnalysis'+v+'" sourceName="'+source+'" startDate="'+s+'" endDate="'+e+'"/>'
test('Apple Health sleep: overlapping stages and awake excluded; overnight date from end',async()=>{
 const tags=[rec('AsleepCore','2026-12-25 23:00:00 +0300','2026-12-26 02:00:00 +0300'),rec('AsleepDeep','2026-12-26 01:00:00 +0300','2026-12-26 03:00:00 +0300'),rec('Awake','2026-12-26 02:00:00 +0300','2026-12-26 02:30:00 +0300'),rec('AsleepREM','2026-12-26 03:15:00 +0300','2026-12-26 06:00:00 +0300'),rec('InBed','2026-12-25 22:00:00 +0300','2026-12-26 07:00:00 +0300'),rec('AsleepUnspecified','2026-12-26 13:00:00 +0300','2026-12-26 13:30:00 +0300'),rec('Asleep','2026-12-25 23:00:00 +0300','2026-12-26 07:00:00 +0300','Phone')]
 const samples=new Map(),steps=await parseSteps(new File(tags,'synthetic.xml'),today,new Map(),samples)
 assert.equal(steps.size,0); assert.equal(samples.get('Watch').get('2026-12-26'),405)
 assert.equal(samples.get('Watch').has('2026-12-25'),false);assert.equal(samples.get('Phone').get('2026-12-26'),480)
 const preview=healthImport({date:'2026-12-26',sleepMinutes:405,source:'apple-health-export'},[],today)
 assert.equal(preview.items[0].sleep,6.75);assert.equal(preview.items[0].source,'apple-health-export')
 assert.equal(healthImport({date:'2026-12-26',sleepMinutes:405},preview.items,today).items.length,0)
})
test('sleep elapsed time uses explicit time zone offset; invalid and future samples excluded',()=>{
 const dst=sleepSample(rec('AsleepCore','2026-10-24 23:00:00 +0200','2026-10-25 07:00:00 +0100'),today)
 assert.equal(dailySleep([dst],today).get('2026-10-25'),540)
 for(const x of [rec('AsleepCore','2026-02-31 01:00:00 +0300','2026-03-01 03:00:00 +0300'),rec('AsleepCore','2026-12-25 23:00:00','2026-12-26 01:00:00'),rec('Awake','2026-12-27 21:00:00 +0300','2026-12-28 01:00:00 +0300')])assert.equal(sleepSample(x,today),null)
})
