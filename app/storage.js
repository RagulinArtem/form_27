let scope=null
export function bindProfile(id){scope=id}
const profileHeaders=()=>scope===null?{}:{'x-forma-profile':scope}
export function journal(uid){
 let initialized=false
 const db=new Promise((ok,no)=>{const r=indexedDB.open('forma-27-v1-'+uid,1);r.onupgradeneeded=()=>r.result.createObjectStore('logs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 async function io(cmd,arg){const d=await db;return new Promise((ok,no)=>{const tx=d.transaction('logs',cmd==='put'?'readwrite':'readonly'),r=tx.objectStore('logs')[cmd](...(arg?[arg]:[]));tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error)})}
 async function all(){return (await io('getAll')).sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated)}
 return {all,async save(v){await io('put',{...v,updated:Date.now(),pending:true})},
 async sync(){
 if(!uid)throw Error('Локально')
 if(!initialized){await send({action:"init"});initialized=true}
 let full=false
 for(let row of (await all()).filter(x=>x.pending)){
 const {photo,pending,...item}=row
 let r
 try{r=await send({item,photo})}catch(e){if(e.status===413){full=true;continue}throw e}
 if(!r.item)throw Error()
 if((await io('get',item.id))?.updated===item.updated)await io('put',r.item)
 }
 let after='',ai=false,budget=null
 do{let r=await fetch('/api/log?after='+encodeURIComponent(after),{cache:'no-store',headers:profileHeaders()})
 if(!r.ok)throw Error()
 let out=await r.json()
 ai=out.ai;budget=out.budget??null
 for(let a of out.data){let old=await io('get',a.id);if(!old||(!old.pending&&old.updated<a.updated))await io('put',a)}
 after=out.data.length===80?out.data.at(-1).id:''
 }while(after)
 if(full)throw Object.assign(Error(),{status:413})
 return {ai,budget}}}
}
export async function send(v){
 const r=await fetch('/api/log',{method:'POST',headers:{...profileHeaders(),'Content-Type':'application/json','x-forma':'27'},body:JSON.stringify(v)})
 if(!r.ok){
  const messages={401:'Войди в профиль повторно.',403:'ИИ недоступен для этого профиля. Проверь подключение.',409:'Профиль изменился. Обнови страницу.',413:'Фото или запись превышает лимит. Выбери другое изображение.',429:'Слишком много запросов. Повтори позже.'}
  throw Object.assign(Error(messages[r.status]||'Ошибка сервера. Повтори позже.'),{status:r.status})
 }
 return r.json()
}
export async function photoData(file){
 if(!file)return ''
 if(file.size>35*1024*1024)throw Error('Фото больше 35 МБ. Уменьши его перед загрузкой.')
 let im,src,c
 try{
  try{im=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch{
   // Safari may support native decoding even when ImageBitmap rejects a HEIF file.
   im=new Image()
   src=URL.createObjectURL(file)
   await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error('Не удалось открыть фото. На iPhone выбери JPEG, PNG или скриншот блюда.'));im.src=src})
  }
  if(!im.width||!im.height)throw Error('Не удалось прочитать размеры снимка.')
  c=document.createElement('canvas')
  for(const [side,quality] of [[1280,.82],[1100,.76],[900,.69],[720,.62]]){
   const k=Math.min(1,side/Math.max(im.width,im.height))
   c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k))
   const ctx=c.getContext('2d',{alpha:false})
   if(!ctx)break
   ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
   ctx.drawImage(im,0,0,c.width,c.height)
   const result=c.toDataURL('image/jpeg',quality)
   if(result.startsWith('data:image/jpeg;base64,/9j/')&&result.length<1450000)return result
  }
  throw Error('Не получилось сжать снимок. Попробуй фото меньшего размера.')
 }finally{
  im?.close?.()
  if(src)URL.revokeObjectURL(src)
  if(c)c.width=c.height=1
 }
}
