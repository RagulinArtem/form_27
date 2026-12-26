'use client'
import React,{useState as state,useEffect as effect,useRef as ref} from 'react'
import {Sparkles,LayoutDashboard,ChartNoAxesCombined,Utensils,BookOpen,Plus,Target,Check,RefreshCw,Settings2,Timer,MapPin,Play,ChevronRight,X,Activity,Camera,Trash2,Download,CloudCheck,Dumbbell,Footprints,Hand,Flag,ArrowUpFromLine,Orbit,MoveUpRight,Flame,Scale,SlidersHorizontal,CalendarDays,NotebookPen,Pause,ChevronLeft,Pencil,RotateCw,Star,CloudOff,WifiOff,CheckCircle2,Volleyball,Save} from 'lucide-react'
import {places,gear,kits,sports,skills,defaults,sessions,areas,moves,options,plan,estimate,readActivities,kneeState} from './engine.mjs'
import {journal,send,photoData} from './storage'
import {Trainer,Demo,Atlas} from './Trainer'
import {shortcut} from './steps.mjs'
import {MealEditor} from './MealEditor'
import {ExerciseLibrary} from './ExerciseLibrary'
import {foods} from './nutrition.mjs'
import {rotation,required} from './training.mjs'
import {Steps} from './Steps'
import {weeklyReview} from './weekly.mjs'
import WeekPlan from './WeekPlan'
import ProgressReport from './ProgressReport'
import {readWeekPlan,shiftDay} from './week-plan.mjs'
import {storyFor} from './stories.mjs'
const nav=['Сегодня','Навыки','Журнал','Питание','Прогресс','Тренер'],icons=[LayoutDashboard,Target,BookOpen,Utensils,ChartNoAxesCombined,Sparkles],skillIcons=[Volleyball,Hand,ArrowUpFromLine,Flag,Footprints,Orbit,Dumbbell]
const iso=(d=new Date())=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const shift=(s,n)=>{let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)}
const dt=(s,extra={})=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',...extra})
const sum=(arr,k)=>Math.round(arr.reduce((n,x)=>n+(+x[k]||0),0))
const toggle=(a,i)=>a.includes(i)?a.filter(x=>x!==i):[...a,i]
const img=x=>x.photo||(x.image?'/api/log?image='+x.image:'')
const profile={kcal:2900,p:135,f:80,c:410,weight:77,weekly:3}
const units={kcal:'ккал',p:'Белки, г',f:'Жиры, г',c:'Углеводы, г'},body={weight:'Вес, кг',waist:'Талия, см',chest:'Грудь, см',arm:'Бицепс, см',hip:'Бедро, см',reach:'Рука стоя, см',touch:'Касание с разбега, см',sleep:'Сон, ч',pulse:'Пульс покоя'}
const issue='При боли останови движение. Если она возвращается или есть отёк, обратись к врачу.'
function Btn({children,icon:Icon,onClick,cl='',...rest}){return <button type="button" className={cl} onClick={onClick} {...rest}>{Icon&&<Icon size={18}/>}{children}</button>}
function Choices({items,val,set,multi=false}){return <div className="chips">{items.map((x,i)=><Btn key={i} cl={(multi?val.includes(i):val===i)?'chosen':''} onClick={()=>set(multi?toggle(val,i):i)}>{x}</Btn>)}</div>}
function Input({label,k,v,set,type='number',...attrs}){return <label>{label}<input type={type} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} value={v[k]??''} onChange={e=>set({...v,[k]:type==='number'&&e.target.value!==''?+e.target.value:e.target.value})} {...attrs}/></label>}
function Meter({n,max}){return <div className="bar"><i style={{width:Math.min(100,n*100/Math.max(max,1))+'%'}}/></div>}
function Plot({data,unit}){
 if(data.length<2)return <p>Для графика нужны записи за два разных дня.</p>
 const low=Math.min(...data.map(x=>x[1])),high=Math.max(...data.map(x=>x[1])),time=x=>Date.parse(x[0]),start=time(data[0]),span=time(data.at(-1))-start||1
 const pts=data.map(x=>[12+(time(x)-start)/span*576,123-((x[1]-low)/(high-low||1))*102])
 return <div><div className="row"><small>Мин. {low} {unit}</small><small>Макс. {high} {unit}</small></div><svg viewBox="0 0 600 140" width="100%">{[21,72,123].map(y=><path key={y} d={'M12 '+y+'h576'} stroke="#e3e8ec" strokeDasharray="5 6"/>)}<polyline points={pts.join(' ')} stroke="#193eff" strokeWidth="4" fill="none" strokeLinejoin="round"/>{pts.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5" fill="#173bfa"><title>{dt(data[i][0])} · {data[i][1]}</title></circle>)}</svg><div className="row"><small>{dt(data[0][0])}</small><small>{dt(data.at(-1)[0])}</small></div></div>
}
export default function Board({uid}){
 const [ready,R]=state(false),[d,D]=state(''),[tab,T]=state(0),[rows,L]=state([]),[modal,M]=state(''),[v,V]=state({}),[app,A]=state({place:0,gear:kits[0],pain:[],time:60,energy:1,variant:0}),[notify,N]=state(''),[status,S]=state('Подключение'),[ai,AI]=state(false),[offline,O]=state(false),[filter,F]=state('Все'),[exercise,E]=state(-1),[period,P]=state(30),[metric,Q]=state('weight'),[working,W]=state(false),[draft,U]=state(null),[foodDay,Y]=state(''),[win,B]=state(0)
 const [handoff,Handoff]=state(null)
 effect(()=>{function read(){const rec=shortcut(location.hash,iso());if(!rec)return;Handoff(rec);T(2);history.replaceState(null,'',location.pathname+location.search)}
 read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read)},[])
 const [question,Question]=state('')
 const db=ref(),lock=ref(false),again=ref(false),timeout=ref(),dlg=ref()
 const toast=x=>{N(x);clearTimeout(timeout.current);timeout.current=setTimeout(()=>N(''),4200)}
 const refresh=async()=>{const all=await db.current.all();L(all.filter(x=>!x.deleted));return all}
 async function sync(){
 if(lock.current){again.current=true;return}
 lock.current=true
 try{await refresh();S('Обновление');AI(await db.current.sync());await refresh();S('Синхронизировано')}
 catch{S(uid?'На устройстве':'Локально')}
 finally{lock.current=false;if(again.current){again.current=false;sync()}}
 }
 effect(()=>{const today=iso();D(today);Y(today);db.current=journal(uid);try{const a=JSON.parse(localStorage.getItem('forma-conf-'+uid));if(a)A(a);U(JSON.parse(localStorage.getItem('forma-draft-'+uid)));O(localStorage.getItem('forma-off')==='yes')}catch{}R(true);sync()
 const wake=()=>{if(!document.hidden){D(iso());sync()}}
 const sw=e=>{let ok=e.data==='ready';O(ok);localStorage.setItem('forma-off',ok?'yes':'no');toast(ok?'Офлайн-доступ готов':'Не удалось загрузить офлайн-версию')}
 window.addEventListener('online',wake);document.addEventListener('visibilitychange',wake);navigator.serviceWorker?.addEventListener('message',sw)
 return()=>{window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake);navigator.serviceWorker?.removeEventListener('message',sw)}},[])
 effect(()=>{if(modal){dlg.current?.showModal();dlg.current?.scrollTo(0,0)}else dlg.current?.close()},[modal])
 effect(()=>{if(ready)localStorage.setItem('forma-conf-'+uid,JSON.stringify(app))},[app,ready])
 effect(()=>{if(modal==='work'){localStorage.setItem('forma-draft-'+uid,JSON.stringify(v));U(v)}},[modal,v])
 if(!ready)return <div className="loading">ФОРМА <em>27</em></div>
 const active=rows.filter(x=>x.kind==='activity'),meals=rows.filter(x=>x.kind==='meal'),stats=rows.filter(x=>x.kind==='measure'||x.id==='benchmark-001'&&x.weight),logs=rows.filter(x=>x.kind==='skill')
 const cfg={...profile,...rows.find(x=>x.kind==='settings')},past=n=>x=>x.date<=d&&x.date>=shift(d,1-n),recent=active.filter(past(2)),hard=recent.some(x=>x.rpe>=7||(!x.rpe&&x.sport!=='Ходьба')||['Баскетбол','Акробатика','Бокс'].includes(x.sport)||x.focus!==undefined&&x.focus!==4)
 const start=shift(d,-((new Date(d+'T12:00:00').getDay()+6)%7)),wk=active.filter(x=>x.date>=start&&x.date<=d),weekday=new Date(d+'T12:00:00').getDay()
 const review=weeklyReview(rows,d,cfg.weekly),story=storyFor(d)
 const nextWeek=shiftDay(start,7),currentPlan=readWeekPlan(rows,start),nextPlan=readWeekPlan(rows,nextWeek)
 const knee=kneeState(rows,d),bench=active.find(x=>x.id==='benchmark-001')
 const aches=[...new Set(recent.flatMap(x=>x.aches||[]))],pain=[...new Set([...app.pain,...aches,...(knee.ache?[3]:[]),...(knee.check&&!knee.check.wristOK?[0]:[])])]
 const selected=app.focus
 const next=selected!=null&&(required[selected]==null||app.gear.includes(required[selected]))?selected:rotation(app.gear,active.filter(x=>x.focus!==undefined&&x.focus!==4).length)
 const stage=i=>logs.find(x=>x.skill===i)?.stage??defaults[i],easy=!knee.check||app.energy===0||hard||pain.length>0||next===4
 const p={...app,variant:(app.variant||0)+Math.floor(active.filter(x=>x.focus===next).length/3),pain,focus:easy?4:next,easy,recent:hard,wall:false,clear:knee.clear,trained:knee.trained,stop:knee.stop,jumpReady:knee.ready&&!easy,approach:knee.ready&&!easy&&knee.hops>=2&&app.court}
 const list=plan(p),food=meals.filter(x=>x.date===foodDay),today=meals.filter(x=>x.date===d),total=sum(today,'kcal'),last=k=>stats.find(x=>x[k]!==undefined&&x[k]!=='')?.[k]
 const title=p.stop?'День отдыха':easy?'Лёгкий день':p.focus===0&&!p.jumpReady?(p.clear?'База для данка':'Верх и корпус'):sessions[p.focus]
 const minutes=easy?Math.min(app.time,20):app.time
 const open=(m,o={})=>{E(-1);V({date:d,...o});M(m)}
 const close=()=>M('')
 const go=i=>{T(i);window.scrollTo(0,0)}
 const add=(kind,o={})=>open(kind,{kind,...(kind==='activity'?{sport:'Бег',min:30,rpe:5}:kind==='meal'?{date:foodDay||d}:{}),...o})
 const workBench=x=>x?.work?.find(a=>a.id===12&&a.done)?.sets?.filter(s=>s.done&&+s.kg>0)||[]
 const loadBench=Math.max(0,...workBench(bench).map(s=>+s.kg))
 const atLoad=x=>workBench(x).filter(s=>+s.kg===loadBench).slice(0,2).map(s=>+s.n)
 const comparisons=active.filter(x=>atLoad(x).length&&x.date>=bench?.date)
 const ask=q=>{Question(q);go(5)}
 async function store(items){for(const x of items)await db.current.save(x);await refresh();sync()}
 const check=()=>open('check',{kind:'knee',id:'knee-'+d,...knee.check})
 function repeat(){
 if(!knee.check)return check()
 if(p.easy||p.stop||p.pain.length||hard)return toast('Сегодня оставь восстановление. Проверь ограничения в плане.')
 if(draft)return toast('Сначала заверши начатую тренировку.')
 if(!p.gear.includes(2))return toast('Выбери скамью и штангу в настройках тренировки.')
 if(!confirm('Продолжай только при полном отсутствии симптомов, с упорами или страхующим. При дискомфорте остановись.'))return
 const ids=[12,options('pull',p)[0]?.id,44].filter(i=>i!=null)
 open('work',{kind:'activity',date:d,focus:2,config:p,title:'Контрольный жим и корпус',sport:'Силовая',min:Math.min(40,p.time),rpe:6,work:ids.map(id=>({id,done:false,...(id===12?{sets:[{},{},{},{}]}:{})})),started:Date.now()})
 }
 function startWorkout(){
 if(!knee.check)return check()
 if(p.stop)return toast('Пропусти тренировку и обратись за медицинской помощью.')
 if(draft){
 const blocked=draft.date!==d||draft.work.some(x=>!options(moves[x.id].group,p).some(y=>y.id===x.id))
 if(blocked)return open('stale',draft)
 return open('work',{...draft,config:p})
 }
 open('work',{kind:'activity',date:d,focus:p.focus,config:p,title,sport:easy?'Восстановление':p.focus===14?'Баскетбол':p.focus===15?'Бокс':[6,7,16,18].includes(p.focus)?'Силовая':'Калистеника',min:minutes,rpe:easy?2:6,work:list.map(id=>({id,done:false})),started:Date.now()})}
 function editSet(i,o){V({...v,work:v.work.map((x,j)=>i===j?{...x,...o}:x)})}
 function clearDraft(){U(null);localStorage.removeItem('forma-draft-'+uid);close()}
 async function save(o){
 try{await db.current.save({id:crypto.randomUUID(),...o});await refresh();if(modal==='work'||modal==='stale'){clearDraft();A(a=>({...a,focus:null,energy:1,pain:[],variant:0}))};close();toast(o.deleted?'Запись удалена':'Сохранено на устройстве');sync()}
 catch{toast('Ошибка сохранения. Проверь место на устройстве.')}
 }
 async function submit(e){e.preventDefault()
 if(working)return
 if(modal==='measure'&&v.touch&&v.reach&&v.touch<v.reach)return toast('Проверь высоту касания с разбега')
 if(modal==='work'&&v.work.some(a=>a.sets?.some(s=>s.done&&!(s.n>0))))return toast('Проверь результаты подходов')
 if(modal==='work'&&!v.work.some(x=>x.done))return toast('Отметь хотя бы одно выполненное упражнение')
 if(modal==='measure'&&!Object.keys(body).some(k=>v[k]>0)&&!img(v))return toast('Добавь замер или фотографию')
 if(modal==='meal'&&v.changed&&!confirm('Описание или фото изменилось. Сохранить текущие значения без повторного расчёта?'))return
 if(modal==='meal'&&v.items?.length&&v.missing?.length&&!confirm('Часть продуктов не распознана. Сохранить только показанный состав?'))return
 if(modal==='meal'&&!v.name?.trim())return toast('Укажи название блюда')
 if(modal==='settings')return save({...v,id:'settings',kind:'settings'})
 return save(modal==='meal'?{...v,changed:false}:v)}
 const step=(i)=>add('skill',{skill:i,stage:stage(i)})
 const dateInput=<Input k="date" type="date" label="Дата" required max={d} v={v} set={V}/>
 const field=(k,label,attrs={})=><Input key={k} label={label} k={k} v={v} set={V} {...attrs}/>
 const photo=<div className="photo">{img(v)&&<img src={img(v)} alt="Прикреплённое фото"/>}<label className="btn"><Camera size={18}/>{img(v)?'Заменить':'Добавить фото'}<input hidden type="file" accept="image/*" onChange={async e=>{try{W(true);const image=await photoData(e.target.files[0]);if(image)V({...v,photo:image,...(v.kind==='meal'&&v.kcal!=null?{changed:true}:{})})}catch{toast('Выбери JPEG или PNG')}finally{W(false)}}}/></label></div>
 const level=(i)=>skills[i][3][stage(i)]||'Цель достигнута'
 const dashboardSkills=[0,1,2]
 const weekWeight=n=>stats.filter(x=>x.kind==='measure'&&x.weight>0&&x.date<=shift(d,-7*n)&&x.date>=shift(d,-7*n-6)).reduce((a,x)=>({...a,[x.date]:x.weight}),{})
 const ww=[0,1].map(n=>Object.values(weekWeight(n))).map(a=>a.length>=3?a.reduce((s,x)=>s+x,0)/a.length:null)
 const grouped=rows.filter(x=>!['settings','chat','steps','knee','week-plan'].includes(x.kind)&&(filter==='Все'||x.kind===filter||x.sport===filter))
 const logRow=x=>{let a=x.kind==='activity',b=x.kind==='skill',m=x.kind==='meal'
 return <button type="button" key={x.id} className="log" onClick={()=>open('detail',x)}>{img(x)?<img src={img(x)} alt=""/>:<span className="sq">{a?<Activity/>:b?<Target/>:m?<Utensils/>:<Scale/>}</span>}<div><strong>{a?x.title||x.sport:b?skills[x.skill][0]:m?x.name:'Замеры и фото'}</strong><small>{dt(x.date,{year:'numeric'})} · {a?!x.min?'Длительность не указана':x.min+' мин · '+(x.rpe?'RPE '+x.rpe:'RPE не указан')+(x.km?' · '+x.km+' км':''):b?(x.value?x.value+' '+skills[x.skill][1]+' · ':'')+x.stage+'/5':m?x.kcal+' ккал':x.weight?x.weight+' кг':x.waist?x.waist+' см':'Замер'}</small></div><ChevronRight size={17}/></button>}
 const addButtons=<div className="actions"><Btn icon={Plus} cl="primary" onClick={()=>add('activity')}>Активность</Btn><Btn icon={Camera} onClick={()=>add('measure')}>Замеры</Btn></div>
 const skillBox=(i,mini=false)=>{const sk=skills[i],I=skillIcons[i];return <button type="button" className={'skill '+(mini?'mini':'')} key={i} onClick={()=>step(i)}><span className={'sq tone'+i}><I/></span><div><div className="row"><strong>{sk[0]}</strong><small>{stage(i)} / 5</small></div><div className="segments">{sk[3].map((s,j)=><i key={j} className={j<stage(i)?'fill':''}/>)}</div><small>{stage(i)<5?'Далее · ':''}{level(i)}</small></div>{!mini&&<ChevronRight size={19}/>}</button>}
 const line=Object.entries(rows.filter(past(period)).reduce((r,x)=>{if(metric==='steps'&&x.kind==='steps')r[x.date]=x.steps;else if(metric==='min'&&x.kind==='activity'&&x.min)r[x.date]=(r[x.date]||0)+x.min;else if(metric==='kcal'&&x.kind==='meal')r[x.date]=(r[x.date]||0)+x.kcal;else if((x.kind==='measure'||x.id==='benchmark-001'&&metric==='weight')&&x[metric]>0)r[x.date]??=x[metric];else if(metric==='load'&&x.kind==='activity'&&x.min&&x.rpe)r[x.date]=(r[x.date]||0)+x.min*x.rpe;return r},{})).sort()
 const range=active.filter(past(period)),photos=stats.filter(img),chartOpts={steps:'Шаги',min:'Минуты активности',load:'Нагрузка · мин × RPE',...body,kcal:'Калории питания'}
 const mTitle={check:'Проверка перед занятием',stale:'План изменился',import:'Импорт активностей',settings:'Мои настройки',picker:'Подобрать тренировку',work:v.title,activity:'Запись активности',detail:'Детали записи',meal:'Добавить блюдо',measure:'Замеры и фото',skill:skills[v.skill]?.[0],add:'Новая запись',remove:'Удалить запись?',reset:'Завершить без записи?'}
 return <><header><div className="wrap row"><button className="brand" onClick={()=>go(0)}><img src="/favicon.svg" alt=""/>ФОРМА <em>27</em></button><nav>{nav.map((n,i)=>{let I=icons[i];return <Btn key={n} cl={tab===i?'active':''} icon={I} onClick={()=>{Question('');go(i)}}>{n}</Btn>})}</nav><div className="actions"><Btn cl="plain" aria-label="Синхронизация" onClick={()=>{sync();toast(status)}} title={status} icon={status==='Синхронизировано'?CloudCheck:CloudOff}/><Btn cl="avatar" aria-label="Настройки" onClick={()=>open('settings',cfg)}>Ф</Btn></div></div></header>
 <main className="wrap"><div className="row top"><div><div className="eyebrow">{dt(d,{weekday:'long',month:'long'})}</div><h1>{['Сегодня','Мои навыки','Журнал','Питание','Прогресс','Тренер'][tab]}</h1></div><Btn icon={Plus} cl="primary" onClick={()=>tab===3?add('meal'):tab===4?add('measure'):open('add')}>{tab===3?'Добавить блюдо':tab===4?'Замер':'Запись'}</Btn></div>
 {tab===0&&<>
 <div className="layout"><div className="stack"><div className="hero"><div className="heroimg"/><div className="cover"><div className="tag"><i/>{draft?'Тренировка начата':'План на сегодня'}</div><h2>{(draft?.title||title)==='Данк и сила ног'?<>Данк и сила<br/>ног</>:draft?.title||title}</h2><div className="meta"><span><Timer/>{draft?.min||minutes} мин</span><span><MapPin/>{places[draft?.config?.place??p.place]}</span><span><Dumbbell/>{draft?.work.length||list.length} упр.</span></div><div className="actions"><Btn disabled={p.stop} icon={Play} cl="white" onClick={startWorkout}>{p.stop?'Отдых':draft?'Продолжить':knee.check?'Начать тренировку':'Проверить самочувствие'}</Btn><Btn aria-label="Настроить план" title="Настроить план" cl="glass" icon={SlidersHorizontal} onClick={()=>open('picker',app)}/></div></div></div>
 <section><div className="row"><h3>Колени и кисти</h3><Btn cl="text" onClick={check}>{knee.check?'Изменить':'Отметить'}</Btn></div>
 <p>{p.stop?'Пропусти тренировку. При сильной боли, выраженном отёке, блокировке или нестабильности нужна срочная очная помощь.':!knee.check?'Уточни самочувствие перед стартом. Пока исключены упражнения на ноги и опора на кисти.':knee.ache?'Без нагрузки на колени. Если боль повторяется, обратись к врачу.':p.jumpReady?'Низкие прыжки только при полном комфорте.':'Без прыжков. Базовых занятий с отметкой на следующее утро — '+knee.base+'.'}</p><small>Стойки и взрывные отжимания на паузе. Не повторяй перевёрнутые позы до очной оценки симптомов.</small></section>
 <section><div className="row"><h3>На этой неделе</h3><Btn cl="text" onClick={()=>go(4)}>Аналитика <ChevronRight size={16}/></Btn></div><div className="week">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((n,i)=>{let day=shift(start,i),count=wk.filter(x=>x.date===day).length;return <button key={n} className={(d===day?'now ':'')+(count?'done':'')} onClick={()=>day<=d?add('activity',{date:day}):open('picker',app)}><small>{n}</small><b>{+day.slice(-2)}</b>{count?<Check size={15}/>:<i className={(currentPlan?currentPlan.days.includes(day):[2,5,6].includes(i))?'sched':''}/>}</button>})}</div><div className="numbers"><div><b>{wk.length}<span> / {cfg.weekly}</span></b><small>Тренировок</small></div><div><b>{sum(wk,'min')} <span>мин</span></b><small>Активность</small></div><div><b>{sum(wk,'km')?wk.reduce((s,x)=>s+(+x.km||0),0).toFixed(1):'0'} <span>км</span></b><small>Дистанция</small></div></div><details><summary>Обзор и план следующей недели</summary><p>Записи за {dt(review.from)} — {dt(review.to)}. Предварительный ритм, не назначение нагрузки.</p>{review.notes.map(n=><p key={n}>{n}</p>)}{!nextPlan&&review.slots.map(s=><div className="line" key={s.date}><b>{dt(s.date,{weekday:"short"})}</b><span>{s.label}</span></div>)}{currentPlan&&<WeekPlan key={currentPlan.id+':'+currentPlan.updated} start={start} today={d} stored={currentPlan} rows={rows} caution={review.caution} onSave={async record=>{await store([record]);toast('План сохранён на устройстве')}}/>}<WeekPlan key={nextWeek+':'+(nextPlan?.updated||review.slots.map(s=>s.date).join(','))} start={nextWeek} today={d} stored={nextPlan} suggested={review.slots.map(slot=>slot.date)} rows={rows} caution={review.caution} onSave={async record=>{await store([record]);toast('План сохранён на устройстве')}} onRemove={async record=>{await store([{id:record.id,date:record.date,deleted:true}]);toast('План отменён')}}/><p>Перед каждой сессией действует существующая проверка самочувствия и доступного инвентаря. Остальные активности учитывай при восстановлении.</p><Btn icon={Sparkles} cl="text" onClick={()=>ask("Разбери мою неделю и предложи адаптацию плана на следующую неделю с учётом восстановления, навыков и ограничений.")}>Обсудить с тренером</Btn></details></section>
 </div><div className="stack"><section><div className="row"><h3>Цели 2027</h3><Btn cl="text" onClick={()=>go(1)}>Все навыки <ChevronRight size={16}/></Btn></div>{dashboardSkills.map(i=>skillBox(i,true))}</section>{story&&<section className="daily-story"><div className="eyebrow">BEYOND LIMITS · {story.category}</div><h3>История дня</h3><div className="story-stat">{story.stat}</div><p>{story.body}</p><small>{story.event} · Исторический факт · <a href={story.url} target="_blank" rel="noreferrer">{story.source}</a></small></section>}
 <section><div className="row"><h3>Питание</h3><Btn cl="text" onClick={()=>{Y(d);go(3)}}>Дневник <ChevronRight size={16}/></Btn></div><div className="nutri"><div className="donut" style={{'--pct':Math.min(100,total/cfg.kcal*100)+'%'}}><div><b>{total}</b><small>ккал</small></div></div><div className="grow"><strong>Цель {cfg.kcal} ккал</strong><p>Белок · {sum(today,'p')} из {cfg.p} г</p><Meter n={sum(today,'p')} max={cfg.p}/></div></div></section></div></div>
 <section><div className="row"><h3>Состав тренировки</h3><Btn icon={Settings2} onClick={()=>open('picker',app)}>Изменить</Btn></div><p>{p.stop?'Тренировка отменена.':!knee.check?'Предварительный вариант до проверки самочувствия.':easy?(p.pain.length?'Отмечен дискомфорт. Убрал сложные элементы и нагрузку на выбранные зоны. '+issue:hard?'За последние два дня была нагрузка. Сегодня — лёгкое движение без прыжков и сложных элементов.':'Мало сил. Сократили занятие, оставили простые движения.'):'После разминки начни с техники. Сохрани 2–3 повтора в запасе. В силовых отдыхай 90–150 с. При ухудшении техники остановись.'}</p><div className="split">{list.map((id,i)=><div className="exercise" key={id}><span>{moves[id].name}</span><b>{moves[id].dose}</b></div>)}</div></section></>}
 {tab===1&&<><section className="blue"><h3>Контроль тела · сезон 2027</h3><p>Основной фокус — данк и стойка. Второй — чистый выход на две. Каждый этап подтверждай после устойчивого выполнения. Пять ступеней показывают освоенные задачи, а не процент физической готовности.</p></section><div className="split">{skills.map((_,i)=>skillBox(i))}</div><ExerciseLibrary p={p} ask={ask}/><Atlas ask={ask}/><section><h3>Ритм недели</h3><p>Среда — комфортная силовая база. Суббота — плечи или турник, чередуй их. Воскресенье — лёгкая практика. В неделю с площадкой перенеси субботнюю силовую на пятницу, а в воскресенье выбери площадку. Бокс или батут с тренером заменяют дополнительную сессию.</p><p>Не назначай прыжки по календарю. Сначала оцени комфорт лёгкой работы ног в день тренировки и утром после неё. При повторяющихся симптомах обсуди нагрузку с врачом.</p></section></>}
 {tab===2&&<>{handoff&&<section><h3>Из «Команд» на iPhone</h3><p>{handoff.date} · {handoff.steps} шагов. Сохранение заменит итог за этот день.</p><Btn cl="primary" onClick={async()=>{await store([{kind:'steps',id:'steps-'+handoff.date,...handoff}]);Handoff(null)}}>Подтвердить</Btn> <Btn onClick={()=>Handoff(null)}>Пропустить</Btn></section>}<Steps d={d} rows={rows} store={store}/><section><div className="row flex"><h3>История</h3>{addButtons}</div><div className="chips">{['Все','activity','skill','meal','measure',...new Set(active.map(x=>x.sport))].map(x=><Btn key={x} cl={filter===x?'chosen':''} onClick={()=>F(x)}>{({activity:'Тренировки',skill:'Навыки',meal:'Еда',measure:'Замеры'})[x]||x}</Btn>)}</div>{grouped.length?grouped.map(logRow):<p>Здесь появятся сохранённые результаты. Можно добавить прошлую дату и фото.</p>}<Btn cl="text" onClick={()=>open('import')}>Загрузить из CSV</Btn></section></>}
 {tab===3&&<><section><div className="row"><Btn icon={ChevronLeft} aria-label="Назад" onClick={()=>Y(shift(foodDay,-1))}/><input type="date" aria-label="День питания" max={d} value={foodDay} onChange={e=>Y(e.target.value&&e.target.value<d?e.target.value:d)}/><Btn icon={ChevronRight} aria-label="Вперёд" disabled={foodDay>=d} onClick={()=>Y(shift(foodDay,1))}/></div><div className="macros">{Object.keys(units).map(k=><div key={k}><small>{units[k]}</small><h3>{sum(food,k)} <small>/ {cfg[k]}</small></h3><Meter n={sum(food,k)} max={cfg[k]}/></div>)}</div></section>
 <div className="layout"><section><h3>За день</h3>{food.length?food.map(logRow):<p>Сфотографируй блюдо или введи состав и вес.</p>}<Btn icon={Plus} onClick={()=>add('meal')}>Фото, текст или база · {foods.length}</Btn></section>
 <section><h3>Быстрый выбор</h3><p>Примерная порция. Перед записью уточни состав по этикетке.</p>{[['Завтрак','овсянка 70 г, молоко 250 мл, скир 150 г, банан'],['Полдник в офисе','скир 200 г, яблоко, орехи 25 г'],['Ужин','лосось 150 г, картофель 300 г, помидор'],['Коктейль','молоко 250 мл, творог 100 г, банан, овсянка 30 г'],...Array.from(new Set(meals.map(x=>x.name).filter(n=>!['Завтрак','Ужин','Полдник в офисе','Коктейль'].includes(n)))).slice(0,4).map(name=>[name,null])].map(([n,s],i)=><button key={i} className="line" onClick={()=>{let a=meals.find(x=>x.name===n);add('meal',s?{name:n,text:s,...estimate(s)}:{name:n,kcal:a.kcal,p:a.p,f:a.f,c:a.c,text:a.text,items:a.items,note:a.note,manual:a.manual})}}>{n}<Plus size={16}/></button>)}</section></div><section><h3>Питание и прыжок</h3><p>Сначала проверь динамику на пути к {cfg.weight} кг. Сравнивай средний утренний вес за неделю с предыдущей, а также талию и касание. Калории в настройках — пробная цель. Расход от спорта автоматически не вычитается.</p></section></>}
 {tab===4&&<><div className="layout"><section><div className="row flex"><h3>Динамика</h3><Choices items={['7 дн.','30 дн.','90 дн.','Год']} val={[7,30,90,365].indexOf(period)} set={i=>P([7,30,90,365][i])}/></div><select value={metric} onChange={e=>Q(e.target.value)}>{Object.entries(chartOpts).map(([k,x])=><option key={k} value={k}>{x}</option>)}</select><Plot data={line} unit={chartOpts[metric].split(', ')[1]||''}/><div className="numbers"><div><b>{range.length}</b><small>Занятий</small></div><div><b>{sum(range,'min')}</b><small>Минут</small></div><div><b>{range.reduce((n,x)=>n+(x.min*x.rpe||0),0)}</b><small>Мин × RPE</small></div></div><p>Дни без длительности и RPE пропущены в расчёте нагрузки. Нагрузка — минуты × субъективная тяжесть от 1 до 10. Сравнивай её со своей обычной неделей. Этот показатель не определяет риск травмы.</p></section>
 <section><h3>Форма и прыжок</h3>{[['Вес',last('weight')||'—','кг'],['Талия',last('waist'),'см'],['Касание',last('touch'),'см'],['Прыжок',stats.find(x=>x.reach&&x.touch)?Object.values(stats.filter(x=>x.reach&&x.touch)).map(x=>x.touch-x.reach)[0]:null,'см'],['Цель по весу',cfg.weight,'кг']].map(([k,n,u])=><div className="line" key={k}>{k}<b>{n!=null?n+' '+u:'—'}</b></div>)}<small>* Стартовая оценка из профиля. Для высоты прыжка добавь оба касания в один замер.</small></section></div>
 {bench&&<section><div className="row"><h3>Benchmark #001</h3><Btn cl="text" onClick={()=>open('detail',bench)}>Все подходы</Btn></div><p>{dt(bench.date,{year:'numeric'})} · {bench.weight} кг · самочувствие {bench.well}/10</p>
 {bench.work.filter(x=>[12,43,44].includes(x.id)).map(x=><div key={x.id} className="line"><strong>{moves[x.id].name}</strong><span>{x.id===12?loadBench+' кг × '+atLoad(bench).join(' + '):summarize(x)}</span></div>)}
 <h4>Жим · первые два подхода с {loadBench} кг</h4>
 {comparisons.slice(0,5).map(x=><div key={x.id} className="line">{dt(x.date)}<b>{atLoad(x).join(' + ')} · {atLoad(x).reduce((a,b)=>a+b,0)*loadBench} кг за подходы</b></div>)}
 <p>После исчезновения симптомов сначала проверь лёгкую нагрузку. Ближайшая цель — два подхода по 5 с прежним весом, ровной техникой и запасом. Не добирай повторы через дискомфорт.</p>
 <Btn onClick={repeat} icon={Dumbbell}>Контрольная тренировка</Btn> <Btn icon={Sparkles} cl="text" onClick={()=>ask('Сравни мои новые подходы с Benchmark #001. Что менять дальше?')}>Сравнить с тренером</Btn></section>}
 <section><h3>Что меняется</h3><p>{ww[0]&&ww[1]?'По утренним замерам средний вес за 7 дней '+ww[0].toFixed(2)+' кг, за предыдущие 7 дней '+ww[1].toFixed(2)+' кг. Разница '+(ww[0]-ww[1]).toFixed(2)+' кг. Для решения о питании проверь ещё одну неделю и динамику талии.':'Добавь утренние замеры веса минимум за три разных дня в каждой из двух последних недель, чтобы сравнить средние.'}</p><p>{active.filter(past(7)).some(x=>x.aches?.length)?'За неделю отмечен дискомфорт. Отложи повышение нагрузки, проверь самочувствие утром и перед началом занятия.':'После занятий отмечай дискомфорт. Если он возвращается, обсуди это со спортивным врачом.'}</p>{skills.map((sk,i)=>{const a=logs.filter(x=>x.skill===i&&x.value>0&&past(period)(x));return a.length?<div key={i} className="line">{sk[0]} · лучший результат<b>{Math.max(...a.map(x=>x.value))} {sk[1]}</b></div>:null})}</section>
 <section><h3>За выбранный период</h3>{Array.from(new Set(range.map(x=>x.sport))).map(k=><div className="line" key={k}>{k}<b>{sum(range.filter(x=>x.sport===k),'min')} мин</b></div>)}{!range.length&&<p>Нагрузка появится после первой записи. Учитываются все виды активности.</p>}<strong>Внешний вес × повторы · {Math.round(range.reduce((n,x)=>n+volume(x),0))} кг</strong><p>Только отмеченные подходы с весом. Для парных гантелей записывай суммарный вес, для работы одной рукой или ногой — суммарные повторы.</p></section>
 <ProgressReport rows={rows} today={d} onOpen={row=>open('detail',row)}/><section><h3>Фотодневник</h3><p>Снимай при одинаковом освещении и с одного расстояния. Фото доступно в личном журнале.</p><div className="photos">{photos.map(x=><button key={x.id} onClick={()=>open('detail',x)}><img src={img(x)} alt="Форма"/>{dt(x.date)}</button>)}</div></section></>}
 {tab===5&&<Trainer d={d} rows={rows} review={review} currentPlan={currentPlan} nextPlan={nextPlan} p={{...p,time:minutes}} ai={ai} title={title} write={store} initial={question}/>}
 <footer>ФОРМА 27 <span>{status} · {offline?'Офлайн включён':'Онлайн-режим'}</span><Btn cl="text" onClick={()=>open('settings',cfg)}>Настройки</Btn></footer></main>
 <dialog ref={dlg} onCancel={e=>working?e.preventDefault():close()} onClick={e=>{if(!working&&e.target===dlg.current)close()}}>{modal&&<form onSubmit={submit}><div className="row modalhead"><h3>{mTitle[modal]}</h3><Btn icon={X} aria-label="Закрыть" disabled={working} cl="plain" onClick={close}/></div>
 {modal==='check'&&<><h4>Как колени сегодня?</h4><Choices items={['Без боли','Есть дискомфорт','Сильная боль, отёк или нестабильность']} val={v.level} set={level=>V({...v,level,jumpOK:false})}/>
 {v.level===2&&<p className="warn">Отмени тренировку. При значительном отёке, сильной боли, блокировке или подкашивании колена нужна срочная очная помощь.</p>}
 {active.some(x=>x.date===shift(d,-1))&&<><h4>Утро после вчерашней нагрузки</h4><Choices items={['Без ухудшения','Стало хуже','Не знаю']} val={v.worse?1:v.morning?0:2} set={i=>V({...v,morning:i===0,worse:i===1,jumpOK:false})}/></>}
 <label className="check"><input type="checkbox" checked={!!v.wristOK} onChange={e=>V({...v,wristOK:e.target.checked})}/>Кисти без боли в быту и при лёгком движении</label>
 <p>Перед нагрузкой 3–5 минут лёгкого движения, плавно разомни плечи и локти, открой и закрой ладони, мягко поверни предплечья. Не растягивай кисть через боль.</p>
 <p>Минимум для предложения низких прыжков — 14 дней с первого базового занятия, две тренировки ног с отметками на следующее утро и отдельное согласие. Это фильтр программы. При повторяющейся боли сначала обсуди возврат с врачом.</p>
 {kneeState([...rows.filter(x=>x.id!==v.id),v],d).trained&&<label className="check"><input type="checkbox" checked={!!v.jumpOK} onChange={e=>V({...v,jumpOK:e.target.checked})}/>Сегодня готов к низким прыжкам без боли</label>}
 <Btn cl="primary" disabled={v.level==null} onClick={()=>save(v)}>Обновить план</Btn></>}
 {modal==='stale'&&<><p>Черновик за другую дату или не соответствует текущим ограничениям. Можно сохранить уже выполненные подходы или удалить черновик.</p>{v.work.some(x=>x.done)&&<Btn onClick={async()=>{await save({...v,work:v.work.filter(x=>x.done)})}}>Сохранить выполненное</Btn>} <Btn onClick={()=>M('reset')}>Сбросить черновик</Btn></>}
 {modal==='add'&&<div className="stack">{[['activity','Спорт и тренировки',Activity],['measure','Замеры и фото',Camera],['meal','Питание',Utensils]].map(([k,t,I])=><Btn key={k} icon={I} onClick={()=>add(k,{date:d})}>{t}</Btn>)}<Btn icon={Target} onClick={()=>{close();go(1)}}>Результат по навыку</Btn></div>}
 {modal==='picker'&&<><h4>Где ты сегодня?</h4><Choices items={places} val={v.place} set={i=>V({...v,place:i,gear:kits[i],focus:null})}/><h4>Что есть рядом</h4><Choices items={gear} val={v.gear} multi set={gear=>V({...v,gear,focus:required[v.focus]!=null&&!gear.includes(required[v.focus])?null:v.focus})}/><h4>Время</h4><Choices items={['20 мин','40 мин','60 мин']} val={[20,40,60].indexOf(v.time)} set={i=>V({...v,time:[20,40,60][i]})}/><h4>Самочувствие</h4><Choices items={['Мало сил','Обычно','Бодро']} val={v.energy} set={energy=>V({...v,energy})}/><h4>Есть дискомфорт?</h4><Choices items={areas} val={v.pain} set={pain=>V({...v,pain})} multi/><p>{issue} При сильной боли пропусти тренировку.</p>
 <h4>Фокус · {sessions.length} программ</h4><select aria-label="Программа" value={v.focus??''} onChange={e=>V({...v,focus:e.target.value===''?null:+e.target.value})}><option value="">Автовыбор</option>{sessions.map((n,i)=><option value={i} key={i} disabled={required[i]!=null&&!v.gear.includes(required[i])}>{n}{required[i]!=null?' · '+gear[required[i]]:''}</option>)}</select>
 {v.gear.includes(4)&&<label className="line"><input type="checkbox" checked={!!v.court} onChange={e=>V({...v,court:e.target.checked})}/>Есть две недели безболезненной практики приземлений</label>}
 <p>Автовыбор чередует навыки. После тяжёлого дня, при боли или низком запасе сил остаются только лёгкие движения. Черновик начатой сессии хранит старый план.</p>
 <div className="actions flex"><Btn icon={RefreshCw} onClick={()=>{A({...v,variant:(v.variant||0)+1});close();go(0)}}>Другой вариант</Btn><Btn cl="primary" onClick={()=>{A({...v,variant:0});close();go(0)}}>Применить</Btn></div></>}
 {modal==='work'&&<><p>{places[v.config.place]} · {v.min} мин · Черновик на устройстве</p><p>{v.config.easy?'Выполняй только комфортные движения. Если боль сохраняется, отдохни.':'5 минут лёгкой разминки без боли. Мягкие движения кистями, локтями и плечами. Пропусти болезненные движения. Не добавляй прыжки к плану.'}</p>
 <Clock start={v.started} until={v.until}/>
 {v.work.map((x,i)=>{const m=moves[x.id],alt=options(m.group,v.config).filter(a=>a.id!==m.id&&(v.focus!==12||a.gear<0)),last=active.flatMap(o=>o.work||[]).find(a=>a.id===m.id&&a.done)
 const sets=x.sets||Array.from({length:m.dose.includes('×')?parseInt(m.dose):1},()=>({})),unit=m.dose.endsWith('мин')?'мин':/ с( |$)/.test(m.dose)?'сек':'повт.'
 function mark(j,obj){let updated=sets.map((s,k)=>j===k?{...s,...obj}:s);V({...v,until:obj.done?Date.now()+(m.group==='jump'?90000:120000):v.until,work:v.work.map((a,k)=>k===i?{...a,sets:updated,unit,done:updated.some(s=>s.done)}:a)})}
 return <div key={i} className="work"><button type="button" className="line" onClick={()=>E(exercise===i?-1:i)}><strong>{x.done?'✓ ':''}{m.name}</strong><span>{m.dose} {exercise===i?'−':'+'}</span></button>{exercise===i&&<><p>{m.cue} {m.id===12&&sets.length===4?'Первые два подхода разминочные, затем два рабочих без отказа. Вес выбирай по самочувствию.':''}</p>{m.pose&&<Demo key={m.pose} id={m.pose} cue={m.cue}/>}
 {last&&<p>Ранее · {summarize(last)}. {advice(active,m,v.config.easy)}</p>}
 {sets.map((s,j)=><div className="set" key={j}><b>{j+1}</b>{unit==='повт.'&&<input type="number" min="0" step=".25" aria-label="Вес" placeholder="кг" value={s.kg??''} onChange={e=>mark(j,{kg:e.target.value})}/>}<input type="number" aria-label={unit} min="1" max="999" placeholder={unit} value={s.n??''} onChange={e=>mark(j,{n:e.target.value,done:false})}/><Btn icon={Check} aria-label="Засчитать подход" cl={s.done?'primary':''} onClick={()=>s.n>0?mark(j,{done:!s.done}):toast('Внеси фактический результат')}/></div>)}
 {!x.done&&alt.length>0&&<select aria-label="Замена" value="" onChange={e=>{editSet(i,{id:+e.target.value,sets:undefined});toast('Упражнение заменено')}}><option value="" disabled>Заменить упражнение</option>{alt.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>}
 {!alt.length&&!x.done&&<small>Нет равноценной замены. Можно пропустить.</small>}</>}</div>})}
 <p>Открой упражнение, введи фактические повторы и отметь галочкой каждый подход. Вес тела в поле кг не включай.</p><Btn cl="text" onClick={()=>M('reset')}>Сбросить черновик</Btn></>}
 {modal==='reset'&&<><p>Отмеченные подходы этого черновика будут потеряны.</p><div className="actions"><Btn onClick={close}>Вернуться</Btn><Btn onClick={clearDraft}>Сбросить</Btn></div></>}
 {modal==='activity'&&<>{dateInput}<h4>Вид активности</h4><Choices items={sports} val={sports.indexOf(v.sport)} set={i=>V({...v,sport:sports[i]})}/>{field('title','Название',{type:'text',maxLength:90,placeholder:'Например, игра 3 × 3'})}<div className="split">{field('km','Дистанция, км',{step:'.01'})}{field('rounds','Раунды / интервалы',{step:1})}{field('hr','Средний пульс',{max:250})}{field('height','Набор высоты, м')}</div></>}
 {['work','activity'].includes(modal)&&<><div className="split">{field('min','Минуты',{required:true,min:1,max:1440})}{field('rpe','Тяжесть, RPE 1–10',{required:true,min:1,max:10,step:1})}</div><h4>Дискомфорт после</h4><Choices items={areas} multi val={v.aches||[]} set={aches=>V({...v,aches})}/></>}
 {modal==='measure'&&<>{dateInput}<div className="split">{Object.entries(body).map(([k,s])=>field(k,s,{max:k==='sleep'?24:500}))}</div></>}
 {modal==='skill'&&<><p>{skills[v.skill][4]}</p>{skills[v.skill][3].map((z,i)=><button type="button" key={z} className={'line level '+(v.stage>i?'yes':'')} onClick={()=>V({...v,stage:v.stage===i+1?i:i+1})}><CheckCircle2 size={20}/>{z}</button>)}<small>Выбери последний освоенный этап. Повторное нажатие снимает отметку.</small><div className="split">{dateInput}{field('value','Результат, '+skills[v.skill][1])}</div>{logs.filter(x=>x.skill===v.skill).slice(0,3).map(logRow)}</>}
 {modal==='meal'&&<MealEditor {...{v,V,ai,toast,working,W,photo,dateInput,field,units}}/>}
 {['measure','activity','skill','work'].includes(modal)&&<>{field('comment','Заметка',{type:'text',maxLength:800,placeholder:'Как прошло, ощущения, техника'})}{modal!=='work'&&photo}</>}
 {modal==='import'&&<><p>До 300 строк. Даты от старых к новым, тяжесть 1–10. Для дистанции допустима пустая ячейка. Совпадения по дате, спорту, времени, тяжести и километрам пропускаются.</p><p>Виды · {sports.join(', ')}.</p><pre>date;sport;minutes;rpe;km{'\n'}2026-12-01;Бег;32;5;5.2</pre><label className="btn">Выбрать файл<input hidden type="file" accept=".csv,text/csv" onChange={async e=>{try{const file=e.target.files[0];if(!file||file.size>250000)throw Error('Проверь размер файла');const items=readActivities(await file.text());if(items.some(x=>x.date>d))throw Error('Проверь даты в будущем');const signature=x=>[x.date,x.sport,x.min,x.rpe,x.km||0].join('|');let known=new Set(active.map(signature));V({items:items.filter(x=>{let k=signature(x);if(known.has(k))return false;known.add(k);return true})})}catch(err){V({error:err.message})}}}/></label>{v.error&&<p>{v.error}</p>}{v.items&&<><p>Новых записей · {v.items.length}</p>{v.items.slice(0,4).map((a,i)=><div className="line" key={i}>{a.date} · {a.sport} · {a.min} мин</div>)}<Btn cl="primary" disabled={working||!v.items.length} onClick={async()=>{W(true);try{for(let a of v.items)await db.current.save({...a,id:crypto.randomUUID()});await refresh();close();sync();toast('Импорт завершён')}catch{toast('Импорт прерван. Проверь записи.')}finally{W(false)}}}>Добавить в журнал</Btn></>}</>}
 {modal==='settings'&&<><p>горизонт 31 декабря 2027</p><div className="split">{Object.entries({...units,weekly:'Занятий в неделю',weight:'Целевой вес, кг'}).map(([k,s])=>field(k,s,{required:true,min:1,max:k==='weekly'?21:10000}))}</div>
 <h4>Доступ и данные</h4><p>{status}. Записи и уменьшенные фото синхронизируются с базой профиля при открытом приложении. Локальные копии остаются в этом браузере. Включай офлайн только на личном устройстве. Фото из облака и ИИ требуют сети.</p>
 <div className="actions flex"><Btn icon={WifiOff} onClick={async()=>{try{await navigator.serviceWorker.register('/sw.js');let reg=await navigator.serviceWorker.ready;reg.active.postMessage({type:'offline',on:!offline,urls:performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin+'/')&&/\.(js|css|ttf|woff2)(\?|$)/.test(x.name)).map(x=>x.name)});if(offline){O(false);localStorage.removeItem('forma-off')}else toast('Загрузка для офлайн-работы…')}catch{toast('Браузер не поддерживает офлайн-режим')}}}>{offline?'Выключить офлайн':'Включить офлайн'}</Btn>
 <Btn icon={Download} onClick={()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(rows.map(({photo,...x})=>x),null,2)],{type:'application/json'}));a.download='forma-'+d+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}}>JSON без фото</Btn></div></>}
 {modal==='detail'&&<><h4>{v.title||v.name||v.sport||skills[v.skill]?.[0]||'Замеры'} · {dt(v.date,{year:'numeric'})}</h4>{img(v)&&<img className="bigpic" src={img(v)} alt="Из журнала"/>}
 {Object.entries({...body,...units,min:'Минуты',rpe:'Тяжесть',km:'Км',rounds:'Раунды',hr:'Пульс',height:'Набор высоты',stage:'Освоено этапов',value:'Результат, '+skills[v.skill]?.[1]}).map(([k,t])=>v[k]!==undefined&&v[k]!==''?<div className="line" key={k}>{t}<b>{v[k]}</b></div>:null)}
 {v.kind==='meal'&&v.items?.map((x,i)=><div className="line" key={i}>{x.name}<b>{x.amount} {x.unit}</b></div>)}
 {v.kind==='meal'&&v.manual&&<small>Итог введён вручную</small>}
 {v.work?.filter(x=>x.done).map(x=><div key={x.id} className="line">{moves[x.id].name}<span>{summarize(x)}</span></div>)}{v.aches?.length>0&&<p>Дискомфорт · {v.aches.map(i=>areas[i]).join(', ')}</p>}<p>{v.text} {v.note} {v.comment}</p>
 <div className="actions"><Btn icon={Pencil} onClick={()=>M(v.kind)}>Править</Btn><Btn icon={Trash2} onClick={()=>M('remove')}>Удалить</Btn></div></>}
 {modal==='remove'&&<><p>Удалить запись и прикреплённую фотографию?</p><Btn onClick={()=>save({id:v.id,date:v.date,deleted:true})}>Подтвердить удаление</Btn></>}
 {['work','activity','measure','skill','meal','settings'].includes(modal)&&<button className="primary submit" type="submit" disabled={working}><Save size={18}/>{working?'Обработка…':modal==='work'?'Завершить тренировку':'Сохранить'}</button>}
 {notify&&<div className="toast">{notify}</div>}</form>}</dialog>{!modal&&notify&&<div className="toast">{notify}</div>}</>
}
function volume(x){return (x.work||[]).flatMap(a=>a.sets||[]).reduce((n,s)=>n+(s.done&&s.kg?+s.kg*s.n:0),0)}
function summarize(x){return (x.sets||[]).filter(s=>s.done).map(s=>(s.kg?s.kg+' кг × ':'')+s.n).join(' / ')+' '+x.unit}
function Clock({start,until}){const [tick,Z]=state(Date.now());effect(()=>{const i=setInterval(()=>Z(Date.now()),1000);return()=>clearInterval(i)},[]);const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');return <div className="line"><b>Время · {fmt(Math.max(0,Math.floor((tick-start)/1000)))}</b><b>{until>tick?'Отдых '+fmt(Math.ceil((until-tick)/1000)):'Готово к подходу'}</b></div>}
function advice(history,m,easy){
 const a=history.filter(x=>x.work?.some(y=>y.done&&y.id===m.id)).slice(0,2)
 if(m.risk.includes('3'))return 'Не прибавляй вес автоматически. Сначала проверь ощущения сейчас и на следующее утро.'
 if(easy||a.some(x=>x.aches?.length||x.rpe>=9))return 'Снизь нагрузку. Сохрани запас и не продолжай через боль.'
 if(['hand','bar','support','jump','aim','box','ball','mob'].includes(m.group))return 'Оставь прежнее число попыток. Цель — повторяемая техника без потери контроля.'
 const cap=+(m.dose.match(/–(\d+)/)?.[1]||0)
 if(!cap)return 'Повтори в комфортном темпе. Держи запас 2–3 повтора.'
 if(a.length===2&&a.every(x=>x.rpe>0&&x.rpe<=7&&x.work.find(y=>y.id===m.id).sets.filter(s=>s.done&&+s.n>=cap).length>=parseInt(m.dose)))return [1,2,7].includes(m.gear)?'Дважды достигнута верхняя граница. Если техника уверенная, попробуй минимальный шаг веса и начни с нижней границы.':'Если легко, попробуй вариант с медленным опусканием или паузой без увеличения объёма.'
 return 'Если есть 2–3 повтора в запасе, прибавь один повтор суммарно в пределах диапазона. В статике можно добавить 1 секунду.'
}
