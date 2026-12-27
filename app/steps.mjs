import {sleepSample,dailySleep} from './apple-sleep.mjs'
function valid(day,today){return /^\d{4}-\d\d-\d\d$/.test(day)&&day<=today&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day}
async function fromZip(file){
 const tail=await file.slice(Math.max(0,file.size-65557)).arrayBuffer(),v=new DataView(tail)
 let i=tail.byteLength-22
 while(i>=0&&v.getUint32(i,true)!==0x06054b50)i--
 if(i<0||v.getUint32(i+12,true)>16e6)throw Error('Распакуй архив и выбери XML.')
 const offset=v.getUint32(i+16,true)
 const dir=new DataView(await file.slice(offset,offset+v.getUint32(i+12,true)).arrayBuffer())
 for(let p=0;p+46<=dir.byteLength;){
 const short=n=>dir.getUint16(p+n,true),long=n=>dir.getUint32(p+n,true)
 if(long(0)!==0x02014b50)break
 const name=new TextDecoder().decode(new Uint8Array(dir.buffer,p+46,short(28)))
 if(/(^|\/)(export|экспорт)\.xml$/i.test(name)){
 const h=long(42),header=new DataView(await file.slice(h,h+30).arrayBuffer())
 const start=h+30+header.getUint16(26,true)+header.getUint16(28,true)
 const data=file.slice(start,start+long(20)).stream()
 if(short(10)===0)return data
 if(short(10)===8)return data.pipeThrough(new DecompressionStream('deflate-raw'))
 break
 }
 p+=46+short(28)+short(30)+short(32)
 }
 throw Error('Выбери основной XML из экспорта здоровья.')
}
export function shortcut(hash,today){
 const a=hash.match(/^#steps=(\d{4}-\d\d-\d\d),(\d{1,6})$/)
 return a&&valid(a[1],today)?{date:a[1],steps:+a[2]}:null
}
export function healthShortcut(hash,today){
 const old=shortcut(hash,today);if(old)return old
 const a=hash.match(/^#health=(\d{4}-\d\d-\d\d),(\d{1,6}|-),(\d{1,4}|-)$/)
 if(!a||!valid(a[1],today)||a[2]==='-'&&a[3]==='-')return null
 const sleepMinutes=a[3]==='-'?null:Number(a[3])
 if(sleepMinutes!==null&&(sleepMinutes<6||sleepMinutes>1440))return null
 return {date:a[1],...(a[2]==='-'?{}:{steps:Number(a[2])}),...(sleepMinutes===null?{}:{sleepMinutes})}
}
// Explicit daily totals only. Keep the date supplied by the device; never
// combine rolling timestamps, cross-source steps, or overwrite manual sleep.
// Repeat imports update the same ID only when the value changes.
export function healthImport(record,rows,today){
 if(!record||!valid(record.date,today))throw Error('Проверь дату итогов.')
 const {date,steps,sleepMinutes}=record,items=[]
 if(steps!==undefined){
  if(!Number.isInteger(steps)||steps<0||steps>999999)throw Error('Проверь шаги.')
  const id='steps-'+date
  if(!rows.some(r=>r.id===id&&!r.deleted&&r.steps===steps))items.push({id,date,kind:'steps',steps})
 }
 let manualSleep=false
 if(sleepMinutes!==undefined){
  if(!Number.isInteger(sleepMinutes)||sleepMinutes<6||sleepMinutes>1440)throw Error('Проверь минуты сна.')
  const id='apple-sleep-'+date,sleep=Number((sleepMinutes/60).toFixed(2))
  manualSleep=rows.some(r=>r.id!==id&&!r.deleted&&r.kind==='measure'&&r.date===date&&Number(r.sleep)>0)
  if(!manualSleep&&!rows.some(r=>r.id===id&&!r.deleted&&r.sleep===sleep))items.push({id,date,kind:'measure',sleep,source:record.source==='apple-health-export'?'apple-health-export':'apple-health-shortcut',note:'Apple Health · дневной итог сна'})
 }
 return {items,manualSleep}
}
const kinds={Running:'Бег',Basketball:'Баскетбол',Boxing:'Бокс',Swimming:'Плавание',Walking:'Ходьба',Cycling:'Велосипед',TraditionalStrengthTraining:'Силовая',FunctionalStrengthTraining:'Силовая',Hiking:'Ходьба',Gymnastics:'Акробатика'}
export async function parseSteps(file,today,workouts=new Map(),sleepSources=null){
 if(/\.csv$/i.test(file.name)){
 if(file.size>150000)throw Error('CSV слишком большой.')
 const lines=(await file.text()).trim().split(/\r?\n/),result=new Map()
 if(!/^date[;,]steps$/i.test(lines.shift()))throw Error('Нужна шапка date;steps')
 for(const line of lines){
 const a=line.match(/^(\d{4}-\d\d-\d\d)[;,](\d{1,6})$/)
 if(!a||!valid(a[1],today)||result.has(a[1]))throw Error('Проверь даты, повторы и шаги в CSV.')
 result.set(a[1],+a[2])
 }
 if(!result.size)throw Error('CSV пуст.')
 return new Map([['CSV',result]])
 }
 const stream=/\.zip$/i.test(file.name)?await fromZip(file):file.stream()
 const reader=stream.pipeThrough(new TextDecoderStream()).getReader(), sources=new Map()
 let remain='',size=0,sleepCount=0
 const samples=new Map()
 for(;;){
 const {value,done}=await reader.read()
 if(done)break
 size+=value.length
 if(size>1500000000){await reader.cancel();throw Error('Слишком большой экспорт. Используй CSV с дневными итогами.')}
 const text=remain+value, end=text.lastIndexOf('>')
 remain=text.slice(end+1).slice(-16000)
 if(sleepSources)for(const [tag] of text.slice(0,end+1).matchAll(/<Record\s[^>]*\btype="HKCategoryTypeIdentifierSleepAnalysis"[^>]*>/g)){
 const item=sleepSample(tag,today);if(!item)continue
 if(++sleepCount>500000){await reader.cancel();throw Error('Слишком много интервалов сна. Используй дневные итоги из Команд.')}
 if(!samples.has(item.source))samples.set(item.source,[])
 if(samples.size>128){await reader.cancel();throw Error('Слишком много источников сна.')}
 samples.get(item.source).push(item)
 }
 for(const [tag] of text.slice(0,end+1).matchAll(/<Workout\s[^>]*>/g)){
 const attr=k=>tag.match(new RegExp('\\b'+k+'="([^"]*)"'))?.[1]||''
 const start=attr('startDate'),date=start.slice(0,10),stamp=start.slice(0,19).replace(/\D/g,'')
 const type=attr('workoutActivityType').replace(/^HKWorkoutActivityType/,'')
 const min=Math.round(Number(attr('duration'))*({min:1,s:1/60,h:60}[attr('durationUnit')]||0))
 const km=Number(attr('totalDistance'))*({km:1,m:.001,mi:1.609344}[attr('totalDistanceUnit')]||0)
 if(!type||!valid(date,today)||stamp.length!==14||min<1||min>1440||!Number.isFinite(min))continue
 const id='apple-'+stamp,sport=kinds[type]||'Другое'
 workouts.set(id,{id,date,sport,min,kind:'activity',title:'Apple Health · '+sport+' · '+start.slice(11,16),...(km>0&&km<2000?{km:+km.toFixed(2)}:{})})
 }
 for(const [tag] of text.slice(0,end+1).matchAll(/<Record\s[^>]*\btype="HKQuantityTypeIdentifierStepCount"[^>]*>/g)){
 const day=tag.match(/startDate="(\d{4}-\d\d-\d\d)/)?.[1],n=Number(tag.match(/value="([\d.]+)"/)?.[1])
 const name=tag.match(/sourceName="([^"]+)"/)?.[1]?.slice(0,100)||'Здоровье'
 if(valid(day,today)&&n>=0&&n<1e6){
 if(!sources.has(name))sources.set(name,new Map())
 const a=sources.get(name)
 a.set(day,(a.get(day)||0)+n)
 }
 }
 }
 if(sleepSources)for(const [name,items] of samples){const days=dailySleep(items,today);if(days.size)sleepSources.set(name,days)}
 return sources
}
