import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stories,storyFor} from '../app/stories.mjs'
test('История стабильна в течение дня',()=>assert.equal(storyFor('2026-12-26').id,storyFor('2026-12-26').id))
test('Ротация без повторений в пределах каталога',()=>{const ids=Array.from({length:stories.length},(_,i)=>storyFor(new Date(Date.UTC(2026,11,26+i)).toISOString().slice(0,10)).id);assert.equal(new Set(ids).size,stories.length)})
test('Невалидная дата не отображает историю',()=>{assert.equal(storyFor('2026-12-32'),null);assert.equal(storyFor(''),null)})
test('Все истории содержат дату, уникальный ID и первоисточник',()=>{assert.equal(new Set(stories.map(x=>x.id)).size,stories.length);assert.ok(stories.every(x=>x.event&&x.body&&x.source&&x.url.startsWith('https://')))})
