// Program IDs 19–26 are appended, not substituted for historical IDs.
export const catalog=[
 {id:19,name:'Street Athlete · Турники и брусья',goal:'Тяга, жим, руки, ноги и уголок',slots:[[14,57],[101,11],[102,17,66],[103,72,74],[4,36,7],[104,46],[67,31,68,44]],pairs:[[2,3],[4,5]]},
 {id:20,name:'Push · Грудь, плечи, трицепс',goal:'Жим, объём груди и плеч',slots:[[12,96,53,11],[38,96,53,13],[40,99,55],[28,64,62],[97,72,73,74],[21,20,44]],pairs:[[4,5]]},
 {id:21,name:'Pull · Спина и бицепс',goal:'Вертикальная и горизонтальная тяга, руки',slots:[[14,95,57,17],[15,100,16,58,102,17],[98,95,59,16,17],[105,29,60,62],[39,70,69,71],[41,39,69,71],[19,20,44]],pairs:[[3,4],[5,6]]},
 {id:22,name:'Legs · Ноги и таз',goal:'База силы ног для данка',slots:[[92,3,36,35],[91,4,36,35],[6,7,78],[7,78,94],[94,76,75],[90,76,75,77],[9,10,79]],pairs:[[4,5]]},
 {id:23,name:'Full Body · Всё тело',goal:'Ноги, грудь, спина, плечи и корпус',slots:[[92,3,36,35],[12,96,53,11],[14,95,57,17],[6,7,78],[15,100,16,58,102,17],[28,64,62,30],[20,44,46]],pairs:[[5,6]]},
 {id:24,name:'Home Athlete · Дом и поездка',goal:'Полноценная нагрузка с доступным инвентарём',slots:[[4,36,35],[53,11,13,56],[16,17,58,102,14,95],[7,78],[9,10,79],[44,20,46],[19,49,45]],pairs:[[0,1],[4,5]]},
 {id:25,name:'Calisthenics Skills · Выходы и флажок',goal:'Подводящие к выходу, флажку и L-sit',slots:[[26,27],[25,65,57],[14,95,17],[31,67,68],[19,49,50],[67,68,44],[61,30,62]],pairs:[[4,5]]},
 {id:26,name:'Dunk Lab · Ноги и взрывная сила',goal:'Качественные прыжки при готовности, иначе силовая база',slots:[[0],[1],[2,4,36,35],[92,3,36,35],[6,7,78],[9,10],[79,76,75],[20,44,46]],pairs:[]},
]
export const legacyMap={0:26,1:20,2:25,3:25,5:25,6:21,7:20,8:22,9:25,11:19,12:24,13:25,16:23,17:19,18:20}
export const modernFocus=id=>legacyMap[id]??id
export const programFor=id=>catalog.find(x=>x.id===id)
export const strengthFocus=id=>[20,21,22,23,26].includes(id)
// Exact roles and stable priority; missing equipment never masquerades as a full programme.
export function structuredPlan(p,moves,allowed){
 const entry=programFor(p.focus);if(!entry||p.stop||p.easy||p.recent||p.pain?.length)return null
 const selected=[],used=new Set()
 for(const [slot,choices] of entry.slots.entries()){
  const id=choices.find(id=>allowed.has(id)&&!used.has(id))
  if(id===undefined)continue
  used.add(id);selected.push({id,slot})
 }
 const limit=p.time<=20?3:p.time<=30?4:p.time<=45?5:7
 const items=selected.slice(0,limit).map(({id,slot},i)=>{
  const m=moves[id],base=Number(m.dose.match(/^(\d+) ×/)?.[1]||1)
  const count=m.group==='jump'||m.group==='bar'?base:p.time<=30||p.reduced?Math.min(base,2):p.time<=45?Math.min(base,3):base
  return {id,slot,count,dose:m.dose.replace(/^\d+ ×/,count+' ×'),rest:m.group==='jump'||m.group==='bar'?120:i<3?120:90,phase:m.group==='jump'||m.group==='bar'?'Техника':'Силовая'}
 })
 // Only adjacent, equal-length non-ballistic sets may be paired. No pair when limited.
 if(p.time>=45&&!p.reduced&&!p.travel)for(const [a,b] of entry.pairs){
  const i=items.findIndex(x=>x.slot===a),first=items[i],second=items[i+1]
  if(i<0||second?.slot!==b||[first,second].some(x=>['jump','bar','hand','support'].includes(moves[x.id].group)))continue
  const count=Math.min(first.count,second.count,3),pair=entry.id+'-'+a
  for(const [idx,x] of [[0,first],[1,second]]){x.count=count;x.dose=x.dose.replace(/^\d+ ×/,count+' ×');x.pair=pair;x.order=idx+1;x.rest=idx===0?0:90}
 }
 const missing=entry.slots.map((_,i)=>i).filter(i=>!selected.some(x=>x.slot===i))
 // Missing jumps are expected while building the base, not an unexplained cut.
 const noPull=entry.id===24&&missing.includes(2)||entry.id===19&&selected.find(x=>x.slot===2)?.id===66
 const unavailable=missing.filter(i=>!(entry.id===26&&i<2))
 const notice=entry.id===26&&!p.jumpReady?'Силовая база без прыжков до готовности колен.':noPull?'Нет доступного снаряда для полноценной горизонтальной тяги; отметь низкую перекладину или резинку.':unavailable.length?'Часть ролей недоступна с этим инвентарём или ограничениями.':' '
 return {items,missing,notice:notice.trim(),short:p.time<=30||items.length<5||noPull||unavailable.length>0}
}
// Alternate complementary sessions using the latest actual focus, not a random weekday.
export function cycleFocus(gear,last,slotCount=3,skills=[]){
 const hasGym=gear.some(x=>[1,2,7,11,13,14,15].includes(x)),hasBar=gear.includes(0)&&gear.includes(6)
 const wantsPull=skills.some(x=>[2,3,6].includes(x.skill)&&x.priority)
 const pool=hasGym?(slotCount>=3?[23,hasBar?19:21,22]:[23,hasBar?19:22]):hasBar?[19,25,24]:[24,23]
 const current=modernFocus(last)
 if(wantsPull&&hasBar&&current!==25&&current!==19)return 25
 const idx=pool.indexOf(current);return pool[(idx+1)%pool.length]
}
export function supersetInfo(work,i){
 const x=work[i];if(!x?.pair||![1,2].includes(x.order)||x.recordOnly||x.historyOnly)return null
 const j=i+(x.order===1?1:-1),partner=work[j]
 if(!partner||partner.pair!==x.pair||partner.order===x.order||partner.recordOnly||partner.historyOnly)return null
 if((x.sets||[]).length!==(partner.sets||[]).length)return null
 return {partner:j,order:x.order,rest:x.order===1?0:90,label:String.fromCharCode(65+[...new Set(work.filter(w=>w.pair).map(w=>w.pair))].indexOf(x.pair))}
}
