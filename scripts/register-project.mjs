import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
if(!process.argv[2])throw Error('Укажи путь к artem-context')
const root=resolve(process.argv[2]),index=join(root,'PROJECT_INDEX.md')
const before=await readFile(index,'utf8')
const card=await readFile(new URL('../projects/forma-27.md',import.meta.url),'utf8')
await mkdir(join(root,'projects'),{recursive:true})
const to=join(root,'projects','forma-27.md')
try{await writeFile(to,card,{flag:'wx'})}catch(e){if(e.code!=='EEXIST'||await readFile(to,'utf8')!==card)throw Error('Уже есть другая карточка. Объедини изменения вручную.')}
if(!before.includes('projects/forma-27.md'))await writeFile(index,'\n- [Форма 27](projects/forma-27.md) · личный спортивный дневник и ИИ-тренер\n',{flag:'a'})
