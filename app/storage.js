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
export async function send(v){const r=await fetch('/api/log',{method:'POST',headers:{...profileHeaders(),'Content-Type':'application/json','x-forma':'27'},body:JSON.stringify(v)});if(!r.ok)throw Object.assign(Error(),{status:r.status});return r.json()}
export async function photoData(file){
 if(!file)return ''
 const im=await createImageBitmap(file),k=Math.min(1,1100/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
 return c.toDataURL('image/jpeg',.79)
}
