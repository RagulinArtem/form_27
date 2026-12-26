import data from './food-data.mjs'
const clean=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/(\d),(?=\d)/g,'$1.').replace(/(\d)\s+%/g,'$1%')
const tokens=s=>clean(s).match(/\d+(?:\.\d+)?%?|[a-zа-я一-鿿]+/gu)||[]
const key=s=>tokens(s).join(' ')
export const foods=data.map(([group,n,portion,k,p,f,c,source])=>{
 const [name,...aliases]=n.split('|')
 const unit=group==='Напитки'||/^(молоко|обезжиренное молоко|протеин на воде|протеиновый коктейль на молоке|кефир|ряженка|сливки|айран|банановый протеиновый коктейль)/i.test(name)?'мл':'г'
 return {name,aliases,group,portion,values:[k,p,f,c],source,unit,terms:[name,...aliases].map(key)}
})
const dict=new Map()
for(const x of foods)for(const term of x.terms)if(!dict.has(term))dict.set(term,x)
const width=Math.max(...[...dict.keys()].map(x=>x.split(' ').length))
export function searchFoods(query,group=''){
 const q=key(query), words=q.split(' ')
 const score=x=>x.terms.includes(q)?2:x.terms.some(a=>a.startsWith(q))?1:0
 return foods.filter(x=>(!group||x.group===group)&&words.every(w=>x.terms.some(n=>n.includes(w)))).sort((a,b)=>score(b)-score(a))
}
export function portion({name,values,unit,source,portion},amount=portion,assumed=true){
 return {name,amount,unit,values,source,assumed}
}
export function totals(items){
 const [kcal,p,f,c]=[0,1,2,3].map(i=>{
  const n=items.reduce((s,x)=>s+x.values[i]*Number(x.amount)/100,0)
  return i?Math.round(n*10)/10:Math.round(n)
 })
 return {kcal,p,f,c}
}
function qty(t,i){
 if(!/^\d+(\.\d+)?$/.test(t[i]))return
 const n=+t[i],u=t[i+1]
 if(/^(г|гр|грамм[аы]?|граммов|g|мл|миллилитр(ов|а)?|ml|кг|килограмм(а|ов)?|kg|л|литр(а|ов)?|l)$/.test(u))
 return {weight:n*(/^(кг|кил|kg|л|l)/.test(u)?1000:1),size:2}
 if(/^(шт|штук[аи]?|порци[яийю]|куск[аи]|кусок)$/.test(u))return {count:n,size:2}
 return {count:n,size:1,bare:true}
}
function match(t,i){
 for(let j=Math.min(width,t.length-i);j>0;j--){
  const x=dict.get(t.slice(i,i+j).join(' '))
  if(x)return {x,j}
 }
}
export function estimate(text){
 const items=[],missing=[]
 for(const piece of clean(text).split(/[,;+\n]/)){
 const nums={один:'1',одна:'1',одно:'1',два:'2',две:'2',три:'3',четыре:'4',пять:'5',шесть:'6',полтора:'1.5',половина:'0.5'}
 const t=tokens(piece).map(w=>Object.hasOwn(nums,w)?nums[w]:w)
 let i=0
 while(i<t.length){
  if(/^(и|с|из|на|со|в|плюс|завтрак|обед|ужин|перекус|съел|съела|выпил|выпила|примерно|около)$/.test(t[i])){i++;continue}
  const before=qty(t,i)
  const hit=match(t,i+(before?.size||0))
  if(!hit){missing.push(t[i++]);continue}
  const {x,j}=hit
  i+=j+(before?.size||0)
  const after=before?null:qty(t,i)
  const q=after?.bare&&match(t,i+1)?null:after||before
  if(q===after&&after)i+=after.size
  const amount=q?.weight??(q?.bare&&q.count>12?q.count:(q?.count??1)*x.portion)
  if(amount<=0||amount>5000||items.length>=20){missing.push(x.name);continue}
  items.push(portion(x,+amount.toFixed(2),!q?.weight))
 }
 }
 return {...totals(items),items,missing,note:missing.length?'Не учтено · '+missing.join(' ').slice(0,350):''}
}
