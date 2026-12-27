import {createServer} from 'node:http'
import {readFileSync,statSync} from 'node:fs'
import {api} from './api.mjs'
import {openDB} from './db.mjs'
import {activateFromSettings} from './ai-activate.mjs'
const env=process.env
if(env.LOCAL_HTTP==='1'&&env.NODE_ENV==='production')throw Error('Local HTTP is for local development only')
const db=openDB()
const activation=activateFromSettings(db,env)
if(activation)console.log('AI profile activation: '+JSON.stringify(activation))
delete env.AI_ACTIVATE_CODE_DIGEST;delete env.AI_ACTIVATE_UNTIL
const handle=api(db,env)
const version=JSON.parse(readFileSync('out/version.json','utf8'))
const mime={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',ttf:'font/ttf'}
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
 res.setHeader('Cache-Control','no-store')
 const end=status=>{res.writeHead(status);res.end()}
 try{
  const {method,url,headers}=req
  const path=new URL(url,'https://local.invalid').pathname
  if(!['GET','HEAD','POST'].includes(method))return end(405)
  if(path==='/healthz'){
   db.prepare('SELECT 1').get()
   res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,...version}))
  }
  if(path.startsWith('/api/')){
   let body
   if(method==='POST'){
    if(headers['sec-fetch-site']&&headers['sec-fetch-site']!=='same-origin')return end(403)
    if(headers.origin&&new URL(headers.origin).host!==headers.host)return end(403)
    let size=0,chunks=[]
    for await(const buf of req){size+=buf.length;if(size>1700000)return end(413);chunks.push(buf)}
    try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return end(400)}
   }
   const answer=await handle({method,url,headers,body})
   res.writeHead(answer.status,answer.headers)
   return res.end(answer.data instanceof Uint8Array?answer.data:JSON.stringify(answer.data))
  }
  const file=path==='/'?'/index.html':path
  if(method==='POST'||!/^\/(assets\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file))return end(404)
  const type=mime[file.split('.').pop()]
  if(!type||!statSync('out'+file,{throwIfNoEntry:false})?.isFile())return end(404)
  res.writeHead(200,{'content-type':type,'cache-control':file.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'})
  res.end(readFileSync('out'+file))
 }catch{end(500)}
})
server.requestTimeout=30000
server.listen(Number(env.PORT||4174),env.LOCAL_HTTP==='1'?'127.0.0.1':'0.0.0.0')
process.on('SIGTERM',()=>server.close(()=>{db.close();process.exit(0)}))
