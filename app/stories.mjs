import {recentStories,recentCatalogChecked} from './recent-stories.mjs'
export const stories = [
  {
    "id": "kipchoge-2019",
    "category": "Выносливость",
    "event": "12.10.2019",
    "stat": "1:59:40",
    "body": "Элиуд Кипчоге в Вене преодолел марафонскую дистанцию за 1:59:40,2. Это был специальный забег с меняющимися пейсмейкерами, а не официальный мировой рекорд.",
    "source": "World Athletics",
    "url": "https://worldathletics.org/news/news/eliud-kipchoge-breaks-two-hours-vienna"
  },
  {
    "id": "cavs-2016",
    "category": "Баскетбол",
    "event": "19.06.2016",
    "stat": "1:3 → 4:3",
    "body": "Кливленд первым в истории NBA отыграл отставание 1:3 в финальной серии и выиграл чемпионат. В седьмом матче команда победила Голден Стэйт 93:89.",
    "source": "NBA",
    "url": "https://pr.nba.com/beautiful-sight-cavaliers-warriors-renew-rivalry-189-days-later-christmas-day/"
  },
  {
    "id": "talakhadze-2021",
    "category": "Сила",
    "event": "2021",
    "stat": "492 кг",
    "body": "На чемпионате мира в Ташкенте Лаша Талахадзе поднял 225 кг в рывке и 267 кг в толчке. Сумма двух упражнений составила 492 кг.",
    "source": "IWF",
    "url": "https://iwf.sport/2025/03/23/iwf120y-41-2016-lasha-talakhadze-ascends-to-stardom/"
  },
  {
    "id": "zorn-2004",
    "category": "Плавание",
    "event": "2004",
    "stat": "55 медалей",
    "body": "Триша Зорн завершила свою паралимпийскую карьеру в Афинах с 55 медалями за семь Игр, включая 41 золотую.",
    "source": "IPC",
    "url": "https://www.paralympic.org/feature/no-21-zorn-s-55th-and-final-medal"
  },
  {
    "id": "duplantis-2024",
    "category": "Прыжки",
    "event": "05.08.2024",
    "stat": "6,25 м",
    "body": "Арман Дюплантис выиграл олимпийский финал в Париже и установил свой девятый мировой рекорд в прыжках с шестом. Это исторический результат, не утверждение о действующем рекорде.",
    "source": "World Athletics",
    "url": "https://worldathletics.org/competitions/olympic-games/the-xxxiii-olympic-games-7153115/news/article/paris-2024-olympics-report-men-pole-vault"
  },
  {
    "id": "argentina-2022",
    "category": "Футбол",
    "event": "18.12.2022",
    "stat": "3:3",
    "body": "Аргентина и Франция сыграли вничью в финале чемпионата мира. Несмотря на хет-трик Мбаппе, Аргентина взяла титул, выиграв серию пенальти 4:2.",
    "source": "FIFA",
    "url": "https://www.fifa.com/en/tournaments/mens/worldcup/qatar2022/articles/france-argentina-lionel-messi-kylian-mbappe-fifa-world-cup-qatar-2022"
  },
  {
    "id": "mcfadden-2016",
    "category": "Параспорт",
    "event": "2016",
    "stat": "6 медалей",
    "body": "Татьяна Макфадден выиграла четыре золота и два серебра на Паралимпийских играх в Рио: от коротких дистанций до марафона.",
    "source": "IPC",
    "url": "https://www.paralympic.org/news/tatyana-mcfadden-medals-six-events-rio-2016"
  },
  {
    "id": "bannister-1954",
    "category": "Бег",
    "event": "06.05.1954",
    "stat": "3:59,4",
    "body": "Роджер Баннистер первым преодолел милю менее чем за четыре минуты. Через несколько недель его результат улучшил Джон Лэнди.",
    "source": "World Athletics",
    "url": "https://worldathletics.org/news/series/fab-five-landmark-moments-in-athletics"
  },
  {
    "id": "chebet-2024",
    "category": "Выносливость",
    "event": "2024",
    "stat": "28:54,14",
    "body": "Беатрис Чебет пробежала 10 000 метров в Юджине за 28:54,14, улучшив прежний мировой рекорд. На Олимпиаде в Париже она затем выиграла два индивидуальных золота.",
    "source": "World Athletics",
    "url": "https://www.worldathletics.org/en/news/ratified-world-records-chebet-duplantis-mclaughlin-levrone-chepngetich-kawano"
  },
  {
    "id": "willis-2022",
    "category": "Долголетие в спорте",
    "event": "29.01.2022",
    "stat": "20 лет",
    "body": "В 38 лет Ник Уиллис вновь пробежал милю быстрее четырёх минут. Так он стал первым мужчиной, которому удавалось делать это двадцать лет подряд.",
    "source": "World Athletics",
    "url": "https://worldathletics.org/news/feature/nick-willis-four-minutes-20-consecutive-years"
  },
  {
    "id": "hines-1968",
    "category": "Спринт",
    "event": "1968",
    "stat": "9,95 с",
    "body": "Джим Хайнс выиграл олимпийский финал на 100 метров в Мехико с результатом 9,95 секунды — первым официальным электронно измеренным результатом быстрее десяти секунд.",
    "source": "World Athletics",
    "url": "https://worldathletics.org/news/series/fab-five-landmark-moments-in-athletics"
  },
  {
    "id": "bikila-1960",
    "category": "Марафон",
    "event": "10.09.1960",
    "stat": "2:15:16,2",
    "body": "Абебе Бикила победил в олимпийском марафоне в Риме, пробежав дистанцию босиком. Это исторический факт, а не совет тренироваться без обуви.",
    "source": "IOC",
    "url": "https://www.olympics.com/ioc/news/who-are-marathon-goats-records-stats-times"
  }
]
export function storyFor(date,stories=catalog){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const ms=Date.parse(date);
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date||!stories.length)return null;
 const day=Math.floor(ms/86400000);
 return stories[((day%stories.length)+stories.length)%stories.length];
}
const catalog=stories


// Calendar-day comparisons use UTC only to turn date-only strings into ordinals,
// avoiding daylight-saving/timezone shifts in the user's local date.
function ordinal(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
 const ms=Date.parse(value)
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/86400000:null
}
export const freshnessDays=14
export {recentCatalogChecked}
export function freshStories(date,items=recentStories,checked=recentCatalogChecked){
 const day=ordinal(date),review=ordinal(checked)
 if(day===null||review===null||day<review)return []
 const ids=new Set()
 return items.filter(item=>{
  const event=ordinal(item.date)
  if(event===null||event>review||day-event<0||day-event>=freshnessDays||ids.has(item.id)||!item.id||!item.category||!item.stat||!item.body||!item.source||!item.url?.startsWith('https://'))return false
  ids.add(item.id);return true
 }).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))
}
export function dailyStory(date,items=recentStories,checked=recentCatalogChecked){
 const day=ordinal(date)
 if(day===null)return null
 const fresh=freshStories(date,items,checked)
 if(fresh.length){
  const item=fresh[((day%fresh.length)+fresh.length)%fresh.length]
  return {...item,event:item.date.split('-').reverse().join('.'),kind:'recent',age:day-ordinal(item.date)}
 }
 const historic=storyFor(date)
 return historic?{...historic,kind:'historic'}:null
}
