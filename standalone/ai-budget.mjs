// Service-wide monthly micro-dollar reservations use the existing usage table.
// The sentinel is not a valid profile ID. No diary/schema changes.
const budgetOwner=':service-ai-budget:'
const scale=1000000
export function aiPolicy(env={}){
 const daily=Number(env.AI_LIMIT??10),monthly=Number(env.AI_MONTHLY_USD??5)
 return Number.isSafeInteger(daily)&&daily>=0&&daily<=100&&Number.isFinite(monthly)&&monthly>=0&&monthly<=100
  ?{daily,monthly:Math.floor(monthly*scale)}:{daily:0,monthly:0}
}
export function reserveAi(db,owner,env,request,now=new Date()){
 const {daily,monthly}=aiPolicy(env),day=now.toISOString().slice(0,10),month=day.slice(0,7)
 const amount=request?.action==='estimate'&&request.photo?500000:200000
 if(!daily||!monthly)return {ok:false,reason:'ИИ пока отключён.'}
 db.exec('BEGIN IMMEDIATE')
 try{
  const count=db.prepare('SELECT count FROM usage WHERE owner=? AND day=?').get(owner,day)?.count||0
  const spent=db.prepare('SELECT count FROM usage WHERE owner=? AND day=?').get(budgetOwner,month)?.count||0
  if(count>=daily||spent+amount>monthly){db.exec('ROLLBACK');return {ok:false,reason:count>=daily?'Дневной лимит ИИ исчерпан.':'Месячный резерв расходов ИИ исчерпан.'}}
  const inc=db.prepare('INSERT INTO usage VALUES(?,?,?) ON CONFLICT(owner,day) DO UPDATE SET count=count+excluded.count')
  inc.run(owner,day,1);inc.run(budgetOwner,month,amount);db.exec('COMMIT')
  return {ok:true,month,amount}
 }catch(error){db.exec('ROLLBACK');throw error}
}
export function settleAi(db,ticket,cost){
 // On failure or unknown cost, retain the conservative reserve.
 if(!ticket?.ok||ticket.settled||typeof cost!=='number'||!Number.isFinite(cost)||cost<0||cost>1000000)return false
 db.prepare('UPDATE usage SET count=max(0,count+?) WHERE owner=? AND day=?').run(Math.ceil(cost*scale)-ticket.amount,budgetOwner,ticket.month)
 ticket.settled=true
 return true
}
export function budgetSummary(db,env,now=new Date()){
 const {daily,monthly}=aiPolicy(env),month=now.toISOString().slice(0,7)
 const reserved=db.prepare('SELECT count FROM usage WHERE owner=? AND day=?').get(budgetOwner,month)?.count||0
 return {daily,monthlyUsd:monthly/scale,accountedUsd:reserved/scale,remainingUsd:Math.max(0,monthly-reserved)/scale}
}
