import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDB,issue,digest} from '../standalone/db.mjs'
import {activateFromSettings} from '../standalone/ai-activate.mjs'
test('Settings-based startup activation verifies exact existing code, expiration, and disabled global AI', t=>{
 const dir=mkdtempSync(join(tmpdir(),'forma-activation-')),db=openDB(dir)
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
 const a=issue(db,'owner'),b=issue(db,'visitor'),now=1000000
 const settings={AI_LIMIT:'0',AI_ACTIVATE_CODE_DIGEST:digest(a),AI_ACTIVATE_UNTIL:String(now+60000)}
 const count=()=>db.prepare('SELECT count(*) n FROM profiles WHERE ai=1').get().n
 assert.equal(activateFromSettings(db,{},now),null)
 for(const override of [{AI_LIMIT:'10'},{AI_ACTIVATE_UNTIL:String(now)},{AI_ACTIVATE_UNTIL:String(now+3600001)},{AI_ACTIVATE_CODE_DIGEST:digest('unknown')}]){
  assert.equal(activateFromSettings(db,{...settings,...override},now).activated,false);assert.equal(count(),0)
 }
 assert.deepEqual(activateFromSettings(db,settings,now),{activated:true,enabledProfiles:1})
 assert.equal(activateFromSettings(db,settings,now).activated,true)
 assert.equal(activateFromSettings(db,{...settings,AI_ACTIVATE_CODE_DIGEST:digest(b)},now).activated,false)
 assert.equal(count(),1);assert.equal(db.prepare('SELECT ai FROM profiles WHERE id=?').get('visitor').ai,0)
 assert.equal(db.prepare('SELECT count(*) n FROM codes').get().n,2);assert.equal(db.prepare('SELECT count(*) n FROM entries').get().n,0)
})
