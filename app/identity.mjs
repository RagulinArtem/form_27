export function ownerFor(who,config){
 if(!config)return who.userId
 const {accounts,owner}=JSON.parse(config)
 if(!Array.isArray(accounts)||accounts.length!==2||!owner||!accounts.includes(who.email.toLowerCase()))return null
 return owner
}
