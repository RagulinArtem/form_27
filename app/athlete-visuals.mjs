import {latestRows} from './progress-report.mjs'
import {validDay} from './week-plan.mjs'
export const athleteCategories=[
 {id:'strength',label:'Сила',en:'STRENGTH',code:'01',desc:'Силовая и работа со своим весом',dark:'#0926bd',light:'#3155ff'},
 {id:'explosive',label:'Взрывная сила',en:'EXPLOSIVE',code:'02',desc:'Данк и прыжковая работа, если разрешена',dark:'#081fc3',light:'#3359ff'},
 {id:'control',label:'Контроль тела',en:'BODY CONTROL',code:'03',desc:'Калистеника и освоение элементов',dark:'#1024a3',light:'#515aff'},
 {id:'endurance',label:'Выносливость',en:'ENDURANCE',code:'04',desc:'Движение и спортивная практика',dark:'#063eab',light:'#1987e8'},
 {id:'combat',label:'Бокс',en:'COMBAT',code:'05',desc:'Техника без контакта',dark:'#112d9b',light:'#4258dc'},
 {id:'recovery',label:'Восстановление',en:'RECOVERY',code:'06',desc:'Лёгкое движение или отдых',dark:'#15378f',light:'#4175cc'}
]
const byId=id=>athleteCategories.find(x=>x.id===id)
export function categoryFor(plan,draft){
 // The current safety stop overrides any old draft's styling.
 if(plan?.stop)return byId('recovery')
 const config=draft?.config||plan||{},focus=Number.isInteger(draft?.focus)?draft.focus:config.focus
 if(config.stop||config.easy||focus===4||focus===10||config.travel?.mode==='road')return byId('recovery')
 if(focus===0||focus===26)return byId(config.jumpReady?'explosive':'strength')
 if([1,2,3,5,9,17,19,25].includes(focus))return byId('control')
 if(focus===14)return byId('endurance')
 if(focus===15)return byId('combat')
 return byId('strength')
}
const jpeg=photo=>typeof photo==='string'&&photo.length<=1600000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(photo)
export function coverId(category){if(!byId(category))throw new RangeError('Неизвестный тип обложки.');return 'hero-'+category}
export function coverRecord(category,photo,today){if(!validDay(today)||!jpeg(photo))throw new RangeError('Нужно сжатое JPEG-изображение допустимого размера.');return {id:coverId(category),kind:'hero-cover',category,date:today,photo}}
export function readCover(rows,category,today){const id=coverId(category),r=latestRows(rows,today).find(x=>x.id===id&&x.kind==='hero-cover'&&x.category===category);return r&&coverSource(r)?r:null}
export function coverSource(row){
 if(!row||row.deleted||!byId(row.category)||row.id!==coverId(row.category)||row.kind!=='hero-cover')return ''
 if(jpeg(row.photo))return row.photo
 const image=row.image;if(typeof image==='string'&&new RegExp('^'+row.id+'_[0-9]{1,16}$').test(image))return '/api/log?image='+encodeURIComponent(image)
 return ''
}

export function artwork(category,day,focus){
 const n=validDay(day)?Math.floor(Date.parse(day)/86400000):0
 const sets={strength:[2,10,4],recovery:[0,6,7,8],combat:[3],endurance:[9,4],control:[5,1,11],explosive:[-1]}
 const choices=category==='control'&&[2,11].includes(focus)?[1]:category==='control'&&[5,17].includes(focus)?[5]:sets[category]||[0]
 const tile=choices[Math.abs(n)%choices.length]
 return tile<0?null:{backgroundImage:'url(/sports'+(tile<6?'1':'2')+'.webp)',backgroundPosition:(tile%3*50)+'% '+(tile%6<3?0:100)+'%'}
}
