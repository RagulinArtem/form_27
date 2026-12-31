export function weeklyReview(rows, date, target=3, programsV2=false) {
 const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
 if (!validDate(date)) throw new TypeError('Invalid review date');
 const shift = (s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
 const finite = (n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
 const unique = new Map(), anonymous=[];
 for (const x of rows || []) {
  if (!x || typeof x!=='object') continue;
  if (!x.id) { anonymous.push(x); continue; }
  const old=unique.get(x.id);
  if (!old || (x.updated||0)>=(old.updated||0)) unique.set(x.id,x);
 }
 const past=[...unique.values(),...anonymous].filter(x=>!x.deleted&&validDate(x.date)&&x.date<=date);
 const window=(end)=>past.filter(x=>x.date>=shift(end,-6)&&x.date<=end);
 const current=window(date), prior=window(shift(date,-7));
 const activities=current.filter(x=>x.kind==='activity');
 const previousActivities=prior.filter(x=>x.kind==='activity');
 const recent=current.filter(x=>x.date>=shift(date,-1));
 const average=(items,key,min,max)=>{
  const byDay=new Map();
  for (const x of items.filter(x=>x.kind==='measure'&&finite(x[key],min,max)).sort((a,b)=>(a.updated||0)-(b.updated||0))) byDay.set(x.date,x[key]);
  const values=[...byDay.values()];
  return {days:values.length,value:values.length>=3?values.reduce((a,b)=>a+b,0)/values.length:null};
 };
 const sleep=average(current,'sleep',0.1,24);
 const weight=average(current,'weight',1,500), previousWeight=average(prior,'weight',1,500);
 const soreness=recent.some(x=>x.kind==='activity'&&Array.isArray(x.aches)&&x.aches.length>0 || x.kind==='knee'&&(x.level>0||x.worse));
 const hard=recent.some(x=>x.kind==='activity'&&finite(x.rpe,7,10));
 const caution=soreness||hard||sleep.value!==null&&sleep.value<7;
 const skillChanges=[];
 for (const skill of new Set(current.filter(x=>x.kind==='skill'&&Number.isInteger(x.skill)).map(x=>x.skill))) {
  const latest=items=>items.filter(x=>x.kind==='skill'&&x.skill===skill&&Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=5).sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0))[0];
  const before=latest(past.filter(x=>x.date<shift(date,-6))), after=latest(current);
  if(before&&after&&after.stage>before.stage)skillChanges.push({skill,from:before.stage,to:after.stage});
 }
 const notes=[];
 if(!activities.length)notes.push('Нет записей занятий за последние 7 дней. Это не означает отсутствие активности.');
 else notes.push('Записано занятий: '+activities.length+'; за предыдущие 7 дней: '+previousActivities.length+'.');
 if(soreness)notes.push('Недавно отмечен дискомфорт. Не повышай нагрузку; перед занятием используй текущую проверку самочувствия.');
 if(hard)notes.push('Недавно была высокая субъективная нагрузка (RPE ≥ 7). Проверь восстановление.');
 if(sleep.value===null)notes.push('Для оценки сна нужны замеры минимум за три разных дня.');
 else notes.push('Средний сон по '+sleep.days+' дням: '+sleep.value.toFixed(1)+' ч.'+(sleep.value<7?' Учти восстановление.':''));
 if(weight.value!==null&&previousWeight.value!==null)notes.push('Изменение среднего веса за две недели: '+(weight.value-previousWeight.value).toFixed(2)+' кг. Само по себе не повод менять нагрузку.');
 if(skillChanges.length)notes.push('Подтверждён рост ступени навыков: '+skillChanges.length+'.');
 const nextMonday=shift(date,7-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7));
 const count=Math.max(1,Math.min(3,Number.isInteger(target)?target:3));
 if(target>3)notes.push('Предварительный ритм охватывает до трёх основных сессий; другие активности учитываются отдельно.');
 const priorWeeks=past.filter(x=>x.kind==='activity'&&x.date>=shift(date,-27));
 const byWeekday=new Map();
 for(const x of priorWeeks){const weekday=(new Date(x.date+'T00:00:00Z').getUTCDay()+6)%7;const days=byWeekday.get(weekday)||new Set();days.add(x.date);byWeekday.set(weekday,days);}
 const familiar=[...byWeekday.entries()].filter(([,dates])=>dates.size>=2).sort((a,b)=>b[1].size-a[1].size||a[0]-b[0]).map(([weekday])=>weekday);
 const chosen=[];
 if(familiar.length>=count&&priorWeeks.length>=4){for(const weekday of familiar){if(chosen.every(day=>Math.abs(day-weekday)>1&&Math.abs(day-weekday)<6))chosen.push(weekday);if(chosen.length===count)break;}}
 const adapted=chosen.length===count;
 if(adapted)notes.push('Предварительные дни выбраны по повторяющемуся ритму занятий за 28 дней, не по предполагаемой доступности.');
 const days=(programsV2?[{offset:1,label:'Силовая база'},{offset:3,label:'Навыки и силовая'},{offset:5,label:'Ноги и корпус'}]:[{offset:2,label:'Силовая база'},{offset:5,label:'Плечи или турник'},{offset:6,label:'Лёгкая практика'}]).slice(0,count);
 const slots=days.map((x,i)=>({date:shift(nextMonday,adapted?chosen.slice().sort((a,b)=>a-b)[i]:x.offset),label:caution?'Проверить восстановление · при необходимости отдых':x.label}));
 return {from:shift(date,-6),to:date,activities:activities.length,previousActivities:previousActivities.length,sleep,weight,previousWeight,skillChanges,caution,notes,slots,knownRpe:activities.filter(x=>finite(x.rpe,1,10)).length};
}
