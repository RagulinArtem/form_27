import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stories,storyFor} from '../app/stories.mjs'
test('История стабильна в течение дня',()=>assert.equal(storyFor('2026-12-26').id,storyFor('2026-12-26').id))
test('Ротация без повторений в пределах каталога',()=>{const ids=Array.from({length:stories.length},(_,i)=>storyFor(new Date(Date.UTC(2026,11,26+i)).toISOString().slice(0,10)).id);assert.equal(new Set(ids).size,stories.length)})
test('Невалидная дата не отображает историю',()=>{assert.equal(storyFor('2026-12-32'),null);assert.equal(storyFor(''),null)})
test('Все истории содержат дату, уникальный ID и первоисточник',()=>{assert.equal(new Set(stories.map(x=>x.id)).size,stories.length);assert.ok(stories.every(x=>x.event&&x.body&&x.source&&x.url.startsWith('https://')))})

import {dailyStory,freshStories,freshnessDays,recentCatalogChecked} from '../app/stories.mjs'
import {recentStories} from '../app/recent-stories.mjs'
test('Недавние результаты имеют проверяемые даты и отдельную маркировку',()=>{
 const fresh=freshStories('2026-12-26')
 assert.equal(fresh.length,5)
 assert.equal(dailyStory('2026-12-26').kind,'recent')
 assert.equal(new Set(recentStories.map(x=>x.id)).size,recentStories.length)
 assert.ok(fresh.every(x=>x.url.startsWith('https://')&&x.date<=recentCatalogChecked))
})
test('Свежие события истекают по дате результата, не по дате проверки',()=>{
 assert.equal(freshnessDays,14)
 assert.equal(freshStories('2026-12-27').some(x=>x.id==='vakifbank-2026'),false)
 assert.equal(freshStories('2027-01-03').length,0)
 assert.equal(dailyStory('2027-01-03').kind,'historic')
 assert.equal(dailyStory('2026-12-25').kind,'historic')
})
test('Будущие, невалидные и дублированные события отсекаются',()=>{
 const good={id:'fixture',date:'2026-12-20',category:'test',stat:'test',body:'test',source:'test',url:'https://example.com/result'}
 const list=[good,{...good}, {...good,id:'future',date:'2026-12-27'}, {...good,id:'bad',date:'2026-12-32'}, {...good,id:'unsafe',url:'javascript:alert(1)'}, {...good,id:'nobody',body:''}]
 assert.deepEqual(freshStories('2026-12-26',list,'2026-12-26'),[good])
 assert.equal(dailyStory('2026-02-31'),null)
})
test('Смена дня стабильна, свежая ротация не повторяется в неизменном пуле',()=>{
 const items=recentStories.slice(0,2)
 const days=['2026-12-26','2026-12-27']
 assert.equal(new Set(days.map(d=>dailyStory(d,items).id)).size,2)
 assert.equal(dailyStory(days[0],items).id,dailyStory(days[0],items).id)
})
