// A travel preset only changes equipment, available time and program preference.
// Daily readiness, discomfort, training history and medical restrictions remain separate.
export const travelPresets=[
 {id:'hotel',label:'Отель без инвентаря',description:'Пол и свободное место; без предположений о мебели или снарядах.',place:1,gear:[],focus:12},
 {id:'band',label:'С резинкой',description:'Только собственная резинка; отметь дополнительный инвентарь вручную.',place:1,gear:[5],focus:16},
 {id:'road',label:'День дороги',description:'Короткая лёгкая практика или отдых; без силовой цели.',place:1,gear:[],focus:4},
 {id:'gym',label:'Незнакомый зал',description:'Сначала выбери фактически доступные снаряды в настройках.',place:0,gear:[],focus:12}
]
const snapshot=c=>({place:c.place,gear:Array.isArray(c.gear)?[...c.gear]:[],time:c.time,focus:c.focus??null,variant:c.variant||0,court:!!c.court})
export function beginTravel(config,id,time=20){
 const preset=travelPresets.find(x=>x.id===id);if(!preset||![20,40].includes(time))throw new RangeError('Invalid travel preset')
 return {...config,place:preset.place,gear:[...preset.gear],time:preset.id==='road'?20:time,focus:preset.focus,variant:0,court:false,travel:{mode:id,before:config.travel?.before||snapshot(config)}}
}
export function endTravel(config){
 if(!config.travel)return config
 const {travel,...rest}=config,before=travel.before
 // Do not restore an outdated pain, energy, readiness or workout record.
 return {...rest,...(before?{place:before.place,gear:[...before.gear],time:before.time,focus:before.focus,variant:before.variant,court:before.court}:{place:1,gear:[],time:20,focus:4,variant:0,court:false})}
}
