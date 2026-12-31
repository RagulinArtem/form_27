import {catalog,structuredPlan,programFor} from './programs-v2.mjs'
import {extras,routines,required} from './training.mjs'
export const places=['Зал','Дом','Турники','Площадка']
export const gear=['Турник','Гантели','Скамья и штанга','Стена и мат','Кольцо','Резинка','Брусья','Нижний блок','Устойчивый стул','Баскетбольный мяч','Сведение и разведение ног','Жим ногами','Сгибание ног','Верхний блок','Грудной жим','Бабочка для груди','Низкая перекладина']
export const kits=[[0,1,2,5,6,7,10,11,12,13,14,15],[],[0,6],[4]]
export const sports=['Калистеника','Силовая','Бег','Баскетбол','Бокс','Акробатика','Плавание','Велосипед','Ходьба','Восстановление','Другое']
export const skills=[
 ['Данк','см','Начало',['Касание кольца','Касание на 5 см выше','Данк теннисным мячом','Данк мини-мячом','Данк мячом №7'],'Измеряй касание с разбега от пола одной рукой в одной обуви. Если нет кольца, используй безопасную мишень на свободной площадке. Прибавка в 5 см не гарантирует данк.'],
 ['Стойка на руках','с','Начало',['Упор «уголок» 3 × 20 с','Выход из стойки с тренером','Стойка у стены 20 с','Без опоры 5 с','Без опоры 20 с'],'Стойки и другие перевёрнутые позы на паузе до очной оценки дискомфорта в голове и глазах. Затем освой безопасный выход с тренером. Кисти и плечи должны быть готовы к опоре. Секунды свободной стойки записывай отдельно от опоры.'],
 ['Выход на две','повт.','С раскачкой',['С раскачкой','Высокая тяга 3 × 3','Чистый переход с тренером','Без раскачки','3 чистых подряд'],'Зачёт чистого повтора — симметричный переход без маха и опора на обе прямые руки. '],
 ['Флажок','с','Базовая опора',['Боковая планка 30 с с двух сторон','Вертикальная опора с тренером','Группировка со страховкой','Одна нога прямая','Горизонталь 3 с'],'Здесь важны плечи и боковая линия корпуса. К опорам на вертикальной стойке переходи с тренером на исправном оборудовании. Не делай рывок в горизонталь.'],
 ['Ходьба на руках','м','После стойки',['Свободная стойка 10 с','Перенос веса с поддержкой','Первые два шага','3 метра','10 метров'],'Отложи шаги, пока не освоишь выход и устойчивую стойку. Первые шаги с наблюдающим тренером на свободном покрытии.'],
 ['Сальто','зан.','Только с тренером',['Вводное занятие','Контроль приземления','Подводящие с тренером','Элемент со страховкой','Зачёт тренером'],'Первые попытки только с квалифицированным тренером в оборудованном зале. Не повторяй самостоятельно на батуте или полу.'],
 ['Уголок L-sit','с','С прямыми руками',['Упор 15 с','Группировка 10 с','Одна нога прямая','Уголок 5 с','Уголок 15 с'],'Осваивай устойчивый упор без боли, разгружая ноги на полу. Если запястья беспокоят, пропусти упор.']
]
export const defaults=[0,0,0,0,0,0,0]
export const sessions=['Данк и сила ног','Плечи и корпус','Выход на две и корпус','Флажок и баланс','Лёгкая тренировка',...routines.map(r=>r.name),...catalog.map(r=>r.name)]
export const areas=['Кисти','Локти','Плечи','Колени','Ахиллы','Спина']
const db=[
['jump','Прыжок с места','2 × 1',-1,'345','Низкий прыжок с небольшим усилием. Отдельные прыжки, тихая посадка, замри на 2 с. Отдых 90 с.','jump'],
['jump','Касание с разбега','2 × 1',4,'345','По одной попытке с привычного разбега, паузы 90–120 с. Остановись при снижении высоты.'],
['jump','Ритм последних шагов','3 × 3',-1,'345','Без отрыва от пола. Предпоследний шаг чуть длиннее, последний быстрый.'],
['legs','Присед с гантелью','2 × 8–10',1,'01345','Начни без веса. Держи гантель у груди, опора на всю стопу.','squat'],
['legs','Сплит-присед','2 × 6–10 / ногу',-1,'345','Задняя стопа на носке. Опускайся вертикально, вставай через переднюю стопу.','split'],
['legs','Присед с паузой','2 × 8–12',-1,'345','Пауза 2 с в комфортной глубине. Колени по линии стоп.'],
['hinge','Румынская тяга','2 × 8–10',1,'012345','Сначала отработай наклон без веса. Веди таз назад, держи гантели близко к ногам.','rdl'],
['hinge','Ягодичный мост','3 × 10–15',-1,'35','Стопы на полу. Подними таз без прогиба, сделай паузу на 2 с.'],
['hinge','Наклон на одной ноге','2 × 6 / ногу',-1,'345','Свободная нога уходит назад. Слегка держись за опору и держи таз ровно.'],
['calf','Подъём на носки','2 × 12–15',-1,'34','Секунда наверху, 2 секунды вниз. Без пружины, рядом с опорой.','calf'],
['calf','Подъём пяток сидя','2 × 15',8,'34','Сядь, стопы плоско на полу. Плавно поднимай и опускай пятки.'],
['push','Отжимания','3 × 8–15',-1,'0125','Корпус прямой, локти по диагонали назад. Оставь 2–3 повтора.'],
['push','Жим лёжа','3 × 5–8',2,'0125','Страхующий или упоры обязательны. Для начала лёгкий вес. Не отбивай гриф.','bench'],
['push','Отжимания с паузой','3 × 6–10',-1,'0125','Замри на секунду внизу без провисания таза.'],
['pull','Подтягивания без маха','3 × 5–8',0,'0125','Держи корпус собранным. Опускайся плавно. Не проверяй максимум.','pull'],
['pull','Тяга блока сидя','3 × 8–12',7,'0125','К животу, без рывков и отклонения корпуса.','row'],
['pull','Тяга гантели к поясу','3 × 8–12 / руку',1,'0125','Упрись свободной рукой в устойчивую опору, не вращай корпус.'],
['pull','Тяга резинки сидя','3 × 12',5,'0125','Проверь резинку и крепление на уровне живота. Сведи лопатки без рывка.'],
['pull','Подъёмы рук буквой W','2 × 10',-1,'25','Лёжа на животе, слегка подними согнутые руки и сведи лопатки. Это облегчённая работа спины, полноценную тягу верни при доступе к снаряду.'],
['core','Боковая планка','2 × 15–30 с / бок',-1,'125','Локоть под плечом, таз в линию. Для флажка работай на обе стороны.'],
['core','Мёртвый жук','2 × 8 / сторону',-1,'5','Лёжа на спине, медленно вытягивай противоположные руку и ногу. Поясница стабильна.'],
['core','Планка на предплечьях','2 × 25–40 с',-1,'125','Локти под плечами. Остановись до провисания поясницы.','plank'],
['hand','Упор уголком на полу','3 × 15–20 с',-1,'012345','Ладони на полу, таз высоко, обе стопы на полу. Отталкивайся плечами от пола. Без маха.'],
['hand','Перенос веса в упоре','3 × 5 / сторону',-1,'012345','На четвереньках медленно переноси вес с руки на руку. Пальцы широко.'],
['hand','Стойка у стены','3 × 10–20 с',3,'012345','Только после обучения безопасному выходу и с подстраховкой. Прекрати до усталости.'],
['bar','Высокие подтягивания','3 × 2',0,'0125','Строго и симметрично, без маха. Достаточно комфортной высоты. Отдых 2 минуты.'],
['bar','Лопаточные подтягивания','2 × 6',0,'0125','Небольшое движение лопатками с прямыми руками. Без рывков.'],
['bar','Сведение лопаток лёжа','2 × 8',-1,'25','Без перекладины. Лёжа лицом вниз вытягивай руки вперёд и плавно веди локти к рёбрам.'],
['shoulder','Махи гантелями','2 × 12–15',1,'012','Лёгкие гантели, руки немного вперёд до уровня плеч.','raise'],
['shoulder','Разведение резинки','2 × 12',5,'012','Используй лёгкую резинку. Руки перед грудью, плечи не поднимай.'],
['shoulder','Скольжение рук у стены','2 × 8',-1,'25','Предплечья на стене. Скользи вверх в комфортной амплитуде.'],
['support','Упор на брусьях','3 × 10–15 с',6,'0125','Не проваливайся в плечах. Стопы рядом с опорой, без махов.'],
['support','Подъёмы ног сидя','2 × 6–10',-1,'5','Сядь, выпрями ноги. Попеременно приподнимай пятки, не заваливая корпус.'],
['easy','Спокойная ходьба','8–15 мин',-1,'345','Темп, в котором можно говорить. Только при отсутствии боли.'],
['easy','Дыхание лёжа','3 мин',-1,'','Дыши спокойно в удобном положении. Не задерживай дыхание.'],
['legs','Вставание со стула','1 × 6–8',8,'345','Высокий стул у стены. Вставай без рывка. Медленно садись. При боли остановись.','chair'],
['legs','Неглубокий присед','1 × 6–8',-1,'345','Без веса, рядом с опорой. Только комфортная глубина. Колени по линии стоп.','air'],
['test','Взрывные отжимания','пауза',-1,'0125','Не выполнять при дискомфорте кистей.'],
['push','Наклонный жим гантелей','2 × 6–8',1,'0125','Спина на скамье, кисти над локтями.'],
['arms','Сгибание рук с гантелями','2 × 8–10',1,'0125','Локти близко к корпусу. Без раскачки.','curl'],
['push','Сведение рук в тренажёре','2 × 8–10',15,'012','Не уводи руки глубоко назад.'],
['arms','Молотковые сгибания','2 × 8–10',1,'0125','Кисти нейтрально.'],
['test','Удержание ног в висе','2 × 10 с',0,'0125','Прямые ноги, без маха.'],
['test','L-sit на брусьях','2 × 10 с',6,'0125','Опора только при полном комфорте кистей.'],
['core','Hollow body','2 × 20–30 с',-1,'5','Поясница касается пола. Согни колени для облегчения. Не задерживай дыхание.'],
...extras
]
for(const [i,id] of Object.entries({5:'air',7:'bridge',11:'floor',13:'floor'}))db[i][6]=id
export const moves=db.map(([group,name,dose,gear,risk,cue,pose],id)=>({id,group,name,dose,gear,risk,cue,pose}))
export const patterns=[['jump','legs','pull','hinge','push','calf','core'],['hand','push','legs','pull','shoulder','core'],['bar','legs','push','hinge','core','shoulder'],['core','support','legs','pull','push','calf'],['easy','mob','core'],...routines.map(r=>r.groups),...catalog.map(()=>[])]
export function kneeState(rows,d){
 const recent=rows.filter(x=>!x.deleted&&x.date<=d)
 const check=recent.find(x=>x.kind==='knee'&&x.date===d)
 const setback=recent.filter(x=>x.kind==='knee'&&(x.level!==0||x.worse)||x.kind==='activity'&&x.aches?.includes(3)).map(x=>x.date).sort().at(-1)||''
 const clear=check?.level===0&&!check.worse
 const sessions=recent.filter(x=>x.kind==='activity'&&x.date>setback&&x.date<d&&recent.some(y=>y.kind==='knee'&&y.level===0&&y.morning&&!y.worse&&Date.parse(y.date)-Date.parse(x.date)===86400000))
 const days=ids=>[...new Set(sessions.filter(x=>x.work?.some(w=>w.done&&ids.includes(w.id))).map(x=>x.date))].sort()
 const base=days([35,36,3,4,5]), hops=days([0])
 const trained=!!clear&&base.length>=2&&Date.parse(d)-Date.parse(base[0])>=14*86400000
 return {check,clear,trained,ready:trained&&!!check.jumpOK,base:base.length,hops:hops.length,stop:check?.level===2,ache:!!check&&!clear}
}
export function options(group,p){
 let arr=moves.filter(x=>x.group===group&&(x.gear<0||p.gear.includes(x.gear))&&!p.pain.some(k=>x.risk.includes(String(k)))&&(x.name!=='Стойка у стены'||p.wall)&&(x.name!=='Касание с разбега'||p.jumpReady))
 if(p.stop||group==='test')return []
 if(p.easy||p.pain.length||p.recent)arr=arr.filter(x=>['easy','mob'].includes(x.group)||x.id===20||x.id===45)
 arr=arr.filter(x=>![22,24,37].includes(x.id))
 arr=arr.filter(x=>![38,91,100].includes(x.id)||p.gear.includes(2))
 if(!p.trained)arr=arr.filter(x=>![91,92,94].includes(x.id))
 if(group==='jump')arr=arr.filter(x=>!p.travel&&p.jumpReady&&(x.id!==1||p.approach))
 if(!p.clear)arr=arr.filter(x=>!x.risk.includes('3'))
 if(!p.trained)arr=arr.filter(x=>![3,4,5,6,8].includes(x.id))
 return arr
}
// Rank by training role first. Alternatives must still pass every readiness and kit filter.
const strengthSlots={
 7:[[12,96,53,11],[38,53,56,13],[40,99,11,55],[97,72,73,74],[64,28,62],[44,20,45]],
 6:[[14,95,57,17,18],[15,100,16,59,60],[98,16,17,58,62],[29,64,61,63],[39,41,70,69,71],[20,44,45]],
 8:[[92,3,4,36,35],[6,94,7,78],[90,93,76,75],[9,10],[20,44,45],[81,80]]
}
export const focusSets=(focus,move)=>[7,20].includes(focus)?move?.group==='push':[6,21].includes(focus)?['pull','bar'].includes(move?.group):[8,22,26].includes(focus)?['legs','hinge','hips','calf'].includes(move?.group):false
export function priorSets(rows,focus){
 return rows.reduce((n,r)=>n+(r.work||[]).reduce((k,x)=>k+(x.done&&focusSets(focus,moves[x.id])?(x.sets||[]).filter(s=>s.done&&+s.n>0).length:0),0),0)
}
export function strengthPlan(p){
 const allowed=new Set([...new Set(moves.map(m=>m.group))].flatMap(g=>options(g,p)).map(m=>m.id))
 const result=[]
 for(const [index,slot] of strengthSlots[p.focus].entries()){
  const choices=slot.filter(id=>allowed.has(id)&&!result.includes(id))
  if(!choices.length)continue
  const rotate=index!==0&&p.variant&&choices.length>1
  const pick=choices[rotate?p.variant%Math.min(choices.length,2):0]
  result.push(pick)
 }
 return result.slice(0,p.time<=20?3:p.time<=40?5:6)
}
export function programDetails(p){
 if(!programFor(p.focus))return null
 const allowed=new Set([...new Set(moves.map(m=>m.group))].flatMap(g=>options(g,p)).map(m=>m.id))
 return structuredPlan(p,moves,allowed)
}
export function plan(p){
 if(p.stop)return []
 const detail=programDetails(p);if(detail?.items.length)return detail.items.map(x=>x.id)
 if(programFor(p.focus))return plan({...p,focus:4,easy:true})
 const limited=p.easy||p.pain.length||p.recent
 const focus=limited?4:required[p.focus]!=null&&!p.gear.includes(required[p.focus])?12:p.focus
 if(strengthSlots[focus])return strengthPlan(p)
 let groups=patterns[focus]||patterns[4]
 if(!limited&&p.focus===0&&!p.clear)groups=['pull','push','core','shoulder']
 return groups.map(g=>{
 let a=options(g,p)
 if(!a.length)return null
 let best=a.filter(x=>x.gear>=0)
 if(g==='push'||g==='legs'||g==='hinge'||g==='hand'||g==='shoulder'||g==='support')best=a
 if(focus===12)best=a.filter(x=>x.gear<0)
 if(focus===11&&g==='bar')best=a.filter(x=>x.gear===0)
 if(focus===17&&g==='support')best=a.filter(x=>x.gear===6)
 if(g==='jump'&&p.gear.includes(4)&&p.approach)best=a.filter(x=>x.gear===4)
 if(g==='core'&&p.focus===3)best=a.filter(x=>x.name==='Боковая планка')
 if(!best.length)best=a
 if(focus!==12&&focus!==17&&focus!==11&&p.variant&&a.length>1&&best.length===1)best=a
 const pick=best[(p.variant||0)%best.length]
 return pick.id
 }).filter(x=>x!==null).slice(0,p.time<=20?3:p.time<=40?5:7)
}
export {estimate,foods} from './nutrition.mjs'
export function readActivities(text){
 const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
 const sep=rows[0].includes(';')?';':','
 if(rows.shift().trim()!==['date','sport','minutes','rpe','km'].join(sep))throw Error('Нужна шапка date;sport;minutes;rpe;km')
 if(!rows.length||rows.length>300)throw Error('От 1 до 300 записей за импорт')
 return rows.map((line,i)=>{
 const cols=line.split(sep).map(a=>a.trim()),[date,sport,m,r,k]=cols,min=Number(m),rpe=Number(r),km=Number((k||'').replace(',','.'))
 if(cols.length!==5||!sports.includes(sport)||!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Number.isInteger(min)||min<1||min>1440||!Number.isInteger(rpe)||rpe<1||rpe>10||!(km>=0&&km<=2000))throw Error('Проверь строку '+(i+2))
 return {date,sport,min,rpe,km,kind:'activity'}
 })
}
