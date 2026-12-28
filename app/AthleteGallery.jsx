'use client'
import React,{useState} from 'react'
import {Upload,Trash2,Check} from 'lucide-react'
import {athleteCategories,readCover,coverRecord,coverId} from './athlete-visuals.mjs'
import {AthleteArt} from './AthleteArt'
import {photoData} from './storage'
export default function AthleteGallery({rows,today,initial,write,toast}){
 const [selected,S]=useState(initial||'strength'),[preview,P]=useState(''),[busy,B]=useState(false),[error,E]=useState('')
 const active=athleteCategories.find(c=>c.id===selected)||athleteCategories[0],stored=readCover(rows,active.id,today),candidate=preview?{...coverRecord(active.id,preview,today)}:stored
 async function load(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;B(true);E('');try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw new RangeError('Выбери JPEG, PNG или WebP до 12 МБ.');const data=await photoData(file);coverRecord(active.id,data,today);P(data)}catch(err){E(err instanceof RangeError?err.message:'Не удалось открыть изображение.')}finally{B(false)}}
 async function apply(){B(true);E('');try{await write([coverRecord(active.id,preview,today)]);P('');toast('Личная обложка сохранена на устройстве')}catch(err){E('Не удалось сохранить обложку.')}finally{B(false)}}
 async function remove(){if(!confirm('Удалить личную обложку только для категории «'+active.label+'»?'))return;B(true);E('');try{await write([{id:coverId(active.id),date:today,deleted:true}]);P('');toast('Встроенная обложка восстановлена')}catch{E('Не удалось удалить обложку.')}finally{B(false)}}
 return <div className="athlete-gallery stack"><p>Каждый тип тренировок получает свою обложку автоматически. Встроенные иллюстрации условные; личные фото можно заменить или удалить отдельно для каждой категории.</p>
 <SheetImport {...{write,today,toast,rows,busy,B}} reset={()=>P('')}/>
 <div className="athlete-choices">{athleteCategories.map(c=>{const row=readCover(rows,c.id,today);return <button key={c.id} type="button" className={c.id===active.id?'chosen':''} aria-pressed={c.id===active.id} disabled={busy} onClick={()=>{S(c.id);P('');E('')}}><div className="athlete-tile" style={{'--art-dark':c.dark,'--art-light':c.light}}><AthleteArt day={today} key={c.id+':'+(row?.updated||'default')} category={c} row={row}/><small>{c.en}</small></div><b>{c.label}</b><small>{row?'Личная':'Встроенная'}{c.id===active.id?' · выбрана':''}</small></button>})}</div>
 <h4>{active.label} · {active.en}</h4><div className="athlete-example" style={{'--art-dark':active.dark,'--art-light':active.light}}><AthleteArt day={today} key={active.id+':'+(preview?'preview':stored?.updated||'default')} category={active} row={candidate}/><div><small>FORM / ATHLETE</small><strong>{active.label}</strong><small>{active.desc}</small></div></div>
 <p>Фото уменьшается на устройстве, без метаданных исходного файла. После сохранения оно входит в личный журнал и, при включённой облачной синхронизации, доступно авторизованным участникам этого журнала. Фото не отправляется ИИ, не попадает в GitHub; без сети недоступный облачный файл заменяется встроенной иллюстрацией.</p>
 <div className="actions flex"><label className="btn"><Upload size={16}/>Выбрать фото<input hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={load}/></label>{preview&&<button type="button" className="primary" disabled={busy} onClick={apply}><Check size={16}/>Сохранить личную обложку</button>}{preview&&<button type="button" disabled={busy} onClick={()=>P('')}>Отмена</button>}{stored&&!preview&&<button type="button" disabled={busy} onClick={remove}><Trash2 size={16}/>Удалить личную</button>}</div>{error&&<p role="alert" className="warn">{error}</p>}</div>
}

// A single user-selected photograph can be a 3 × 2 contact sheet.
// Split on the device and save only after preview and explicit approval.
async function splitSheet(file){
 if(!file||file.size>24*1024*1024||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('Выбери PNG, JPEG или WebP до 24 МБ.')
 const source=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=source
  await img.decode()
  if(Math.abs(img.width/img.height-1.5)>.08||img.width<600)throw Error('Нужен коллаж 3 × 2 шириной от 600 пикселей.')
  const side=Math.min(800,Math.round(img.width/3))
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=side
  const context=canvas.getContext('2d',{alpha:false})
  const w=img.width/3,h=img.height/2
  return athleteCategories.map(({id,label},i)=>{
   context.drawImage(img,(i%3)*w,Math.floor(i/3)*h,w,h,0,0,side,side)
   return {id,label,photo:canvas.toDataURL('image/jpeg',.88)}
  })
 }finally{URL.revokeObjectURL(source)}
}
function SheetImport({write,today,toast,rows,busy,B,reset}){
 const [images,show]=useState([]),[error,fail]=useState('')
 async function load(e){
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  B(true);fail('');show([])
  try{show(await splitSheet(file));reset()}catch(e){fail(e.message)}finally{B(false)}
 }
 async function save(){
  if(athleteCategories.some(c=>readCover(rows,c.id,today))&&!confirm('Заменить существующие личные обложки всех шести категорий?'))return
  B(true);fail('')
  try{
   const records=images.map(x=>coverRecord(x.id,x.photo,today))
   await write(records);show([]);toast('Сохранено шесть обложек на устройстве')
  }catch{fail('Не все обложки сохранены. Проверь место на устройстве.')}finally{B(false)}
 }
 return <div className="sheetImport">
  <strong>Шесть обложек из одного файла</strong>
  <p>Выбери коллаж из трёх столбцов и двух рядов. Приложение разделит его на устройстве. После подтверждения обложки сохранятся в дневнике и синхронизируются при входе в профиль.</p>
  {!images.length?<label className="btn"><Upload size={16}/>Загрузить коллаж 3 × 2<input aria-label="Коллаж 3 на 2" hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={load}/></label>:<>
   <div className="coverGrid">{images.map(x=><div key={x.id}><img alt={x.label} src={x.photo}/><small>{x.label}</small></div>)}</div>
   <div className="actions flex"><button type="button" className="primary" disabled={busy} onClick={save}>Сохранить 6 обложек</button><button type="button" disabled={busy} onClick={()=>show([])}>Отмена</button></div>
  </>}
  {error&&<p role="alert">{error}</p>}
 </div>
}
