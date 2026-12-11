const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let rows=[],page='home',sort='points',ascending=false,player=null,game=null;
const pages={home:'Обзор сезона',rank:'Рейтинги',players:'Игроки',games:'История игр',records:'Зал славы',compare:'Сравнение',seasons:'Сезоны',achievements:'Достижения',wrapped:'Wrapped',form:'Форма',events:'События',seasonawards:'Награды',registration:'Гонка за местом',teams:'Баланс команд',partnerships:'Связки игроков',fitness:'Физическая статистика'};
const sum=(r,k)=>r.reduce((a,b)=>a+(b[k]||0),0), uniq=(r,k)=>new Set(r.map(x=>x[k])).size, fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
function group(r,k){let m=new Map;for(let x of r){if(!m.has(x[k]))m.set(x[k],[]);m.get(x[k]).push(x)}return [...m.values()]}
function stats(r){return group(r,'player_id').map(a=>{let n=a.length,w=a.filter(x=>x.points===3).length,v=a.filter(x=>[0,1,3].includes(x.points)).length;return {...a[0],games:n,goals:sum(a,'goals'),assists:sum(a,'assists'),ga:sum(a,'goals')+sum(a,'assists'),points:sum(a,'points'),pts:sum(a,'pts'),wins:w,second:a.filter(x=>x.points===1).length,loss:a.filter(x=>x.points===0).length,unknown:n-v,rate:v?100*w/v:null,eff:(sum(a,'goals')+sum(a,'assists'))/n,autogoals:sum(a,'autogoals'),hat:a.filter(x=>x.goals>=3).length}})}
const card=(label,value,sub='')=>`<div class="card"><p>${label}</p><strong>${esc(value)}</strong><p>${sub}</p></div>`;

const avatarColors = [
    ['#344e38','#c5f76b'],
    ['#254b63','#91d5ff'],
    ['#493b66','#d4b5ff'],
    ['#63482c','#ffcf8b'],
    ['#603b48','#ffb1ca'],
    ['#285653','#91e5d8'],
    ['#514b2c','#f5e28b'],
    ['#384560','#b3c5ff'],
    ['#563d2e','#ffc29b'],
    ['#3e5055','#c0e2e9']
];

function playerInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    return parts.length > 1
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : parts[0].slice(0,2).toUpperCase();
}

let availableAvatars = {};

function avatarUrl(id) {
    const version = availableAvatars[id];
    return version
        ? `/avatars/${Number(id)}.jpg?v=${version}`
        : null;
}

function playerAvatar(p, size=36) {
    const id = Number(p.player_id);
    const [bg,fg] = avatarColors[
        Math.abs(id || 0) % avatarColors.length
    ];

    return `
        <span class="player-avatar"
              style="--avatar-size:${size}px;--avatar-bg:${bg};--avatar-fg:${fg}"
              aria-hidden="true">
            <span class="player-avatar-initials">
                ${esc(playerInitials(p.name))}
            </span>
            ${Number.isInteger(id) && id > 0 && avatarUrl(id) ? `
                <img
                    src="${avatarUrl(id)}"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onerror="this.remove()"
                >
            ` : ''}
        </span>
    `;
}

const link=p=>`
    <a class="player-link" href="#player/${p.player_id}">
        ${playerAvatar(p,32)}
        <span>${esc(p.name)}</span>
    </a>
`;

function bars(a,label,key){let max=Math.max(1,...a.map(x=>x[key]));return a.map(x=>`<div class="barrow"><span>${esc(x[label])}</span><div class="track"><div class="fill" style="width:${100*x[key]/max}%"></div></div><b>${fmt(x[key])}</b></div>`).join('')||'Нет данных'}
let rankMin=1,rankSearch='';
const cols={games:'Игры',points:'Очки',goals:'Голы',assists:'Ассисты',ga:'Г+А',wins:'1-е',second:'2-е',loss:'3-е',unknown:'Неопр.',rate:'Победы %',eff:'Г+А / игра',pts:'PTS',autogoals:'Автоголы'};
function table(p){let keys=Object.keys(cols);p=[...p].sort((a,b)=>((a[sort]??-1)-(b[sort]??-1))*(ascending?1:-1)||a.name.localeCompare(b.name));return `<div class="tablewrap"><table><thead><tr><th>Игрок</th>${keys.map(k=>`<th data-sort="${k}">${cols[k]} ${sort===k?(ascending?'↑':'↓'):''}</th>`).join('')}</tr></thead><tbody>${p.map(x=>`<tr><td>${link(x)}</td>${keys.map(k=>`<td>${x[k]===null?'—':fmt(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function rankingTable(p){
 const eligible=p.filter(x=>x.games>=rankMin&&(x[sort]!==null&&x[sort]!==undefined));
 eligible.sort((a,b)=>(a[sort]-b[sort])*(ascending?1:-1)||b.wins-a.wins||b.ga-a.ga||b.goals-a.goals||b.assists-a.assists||a.name.localeCompare(b.name)||a.player_id-b.player_id);
 const ranked=eligible.map((x,i)=>({...x,place:i+1}));
 const q=rankSearch.trim().toLowerCase();const visible=ranked.filter(x=>!q||x.name.toLowerCase().includes(q)||String(x.username||'').toLowerCase().includes(q));
 const keys=Object.keys(cols);
 return `<p class="muted">Показано ${visible.length} из ${eligible.length} игроков · Рейтинг: ${cols[sort]}</p><div class="tablewrap"><table><thead><tr><th>Место</th><th>Игрок</th>${keys.map(k=>`<th data-sort="${k}">${cols[k]} ${sort===k?(ascending?'↑':'↓'):''}</th>`).join('')}</tr></thead><tbody>${visible.map(x=>`<tr><td>${x.place<=3?['','🥇','🥈','🥉'][x.place]+' ':''}${x.place}</td><td>${link(x)}</td>${keys.map(k=>`<td style="${k===sort?'color:#c5f76b;font-weight:bold':''}">${x[k]==null?'—':fmt(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${visible.length?'':'<p>Нет игроков по выбранным условиям.</p>'}`;
}
function rankingPage(p){return `<section><h2>Таблица игроков</h2><div class="controls"><label>Минимум игр <select id="rankMin">${[1,3,5,10,20,50].map(n=>`<option value="${n}" ${n===rankMin?'selected':''}>${n}</option>`).join('')}</select></label><label>Показатель <select id="rankMetric">${Object.entries(cols).map(([k,v])=>`<option value="${k}" ${k===sort?'selected':''}>${v}</option>`).join('')}</select></label><input id="rankSearch" placeholder="Имя или Telegram" value="${esc(rankSearch)}"></div><div id="rankResults">${rankingTable(p)}</div><p class="muted">При равных значениях учитываются победы, Г+А, голы и ассисты; затем имя и ID игрока. Поиск не меняет позиции. Нестандартные очки включены в сумму, но исключены из расчета мест и процента побед.</p></section>`}
function leader(p,k){return [...p].filter(x=>x[k]!=null).sort((a,b)=>b[k]-a[k])[0]}
const awards=[
['🚀','Удачный дебют','Обычное','Забить в первой игре',a=>a[0].goals>0],
['🎩','Дебют мечты','Редкое','Хет-трик в первой игре',a=>a[0].goals>=3],
['⚡','С места в карьер','Эпическое','10 голов за первые три игры',a=>a.length>=3&&sum(a.slice(0,3),'goals')>=10],
['🎩','Фокусник','Обычное','3 гола за игру',a=>a.some(y=>y.goals>=3)],
['🖐️','Дай пять','Редкое','5 голов за игру',a=>a.some(y=>y.goals>=5)],
['☄️','Читер','Легендарное','10 голов за игру',a=>a.some(y=>y.goals>=10)],
['🎯','Диспетчер','Редкое','5 ассистов за игру',a=>a.some(y=>y.assists>=5)],
['💎','Двойная угроза','Эпическое','Минимум 3 гола и 3 ассиста за игру',a=>a.some(y=>y.goals>=3&&y.assists>=3)],
['🔥','На огне','Редкое','Забить в пяти своих играх подряд',a=>streak(a,y=>y.goals>0)>=5],
['👑','Непобедимый','Эпическое','Пять побед подряд в своих играх',a=>streak(a,y=>y.points===3)>=5],
['🧱','Не на дне','Редкое','Десять своих игр подряд без третьего места',a=>streak(a,y=>[1,3].includes(y.points))>=10],
['🦾','Железный человек','Эпическое','Посетить десять игр лиги подряд',(a,x,g)=>{let ids=new Set(a.map(y=>y.game_id));return streak(g,y=>ids.has(y.game_id))>=10}],
['👻','Возвращение легенды','Редкое','Вернуться после перерыва не менее 90 дней',a=>a.some((y,i)=>i>0&&(Date.parse(y.played_at)-Date.parse(a[i-1].played_at))/86400000>=90)],
['💯','Клуб 100','Эпическое','100 голов за карьеру',(a,x)=>x.goals>=100],
['🪄','Маэстро','Эпическое','100 ассистов за карьеру',(a,x)=>x.assists>=100],
['🏆','Коллекционер побед','Эпическое','25 побед за карьеру',(a,x)=>x.wins>=25],
['🐐','Легенда','Легендарное','100 сыгранных игр',(a,x)=>x.games>=100],
['🏛️','Старожил','Редкое','50 сыгранных игр',(a,x)=>x.games>=50],
['🙃','Не в те ворота','Обычное','Хотя бы один автогол',(a,x)=>x.autogoals>=1],
['🎭','Свой среди чужих','Редкое','Гол и автогол в одной игре',a=>a.some(y=>y.goals>0&&y.autogoals>0)],
['🛡️','Без осечек','Эпическое','20 своих игр подряд без автоголов',a=>streak(a,y=>y.autogoals===0)>=20],
['🤯','Один в поле воин','Редкое','Минимум 5 голов при третьем месте',a=>a.some(y=>y.goals>=5&&y.points===0)],
['🤝','Щедрая душа','Редкое','Минимум 4 ассиста без голов за игру',a=>a.some(y=>y.assists>=4&&y.goals===0)]
];
function streak(a,test){let best=0,n=0;for(const y of a){n=test(y)?n+1:0;best=Math.max(best,n)}return best}

const awardColors={
 'Обычное':'#aab5c4',
 'Редкое':'#60a5fa',
 'Эпическое':'#c084fc',
 'Легендарное':'#fbbf24'
};

const awardWeights={
 'Обычное':1,
 'Редкое':3,
 'Эпическое':5,
 'Легендарное':10
};

let awardCache=null;

function awardMvpScore(x){
 return (x.goals||0)+(x.assists||0)-(x.autogoals||0)+
 ([0,1,3].includes(x.points)?x.points:0);
}

function awardMvpSort(a,b){
 return awardMvpScore(b)-awardMvpScore(a)||
 b.goals-a.goals||b.assists-a.assists;
}

function awardMvpCount(a,g){
 const ids=new Set(a.map(x=>x.game_id));
 const id=a[0]?.player_id;
 return g.filter(x=>ids.has(x.game_id)&&x.mvpIds.includes(id)).length;
}

awards.push(
 ['⚽','Снайпер','Редкое','50 голов за карьеру',(a,x)=>x.goals>=50],
 ['🔫','Машина','Легендарное','200 голов за карьеру',(a,x)=>x.goals>=200],
 ['🎯','Плеймейкер','Редкое','50 ассистов за карьеру',(a,x)=>x.assists>=50],
 ['🧠','Архитектор','Легендарное','150 ассистов за карьеру',(a,x)=>x.assists>=150],
 ['💥','Тотальный футбол','Эпическое','200 Г+А за карьеру',(a,x)=>x.ga>=200],
 ['👑','Король поля','Эпическое','10 наград MVP',(a,x,g)=>awardMvpCount(a,g)>=10],
 ['🥇','Чемпион','Легендарное','50 побед за карьеру',(a,x)=>x.wins>=50],
 ['🔥','Не остановить','Эпическое','10 игр подряд с голами',a=>streak(a,y=>y.goals>0)>=10],
 ['🎩','Магия','Эпическое','10 игр с хет-триком',(a,x)=>x.hat>=10],
 ['⚡','Турборежим','Легендарное','10 Г+А за одну игру',a=>a.some(y=>y.goals+y.assists>=10)],
 ['🤝','Командный игрок','Обычное','3 игры подряд с ассистами',a=>streak(a,y=>y.assists>0)>=3],
 ['🏅','Первый трофей','Обычное','Первая победа',(a,x)=>x.wins>=1]
);

function awardProgress(name,a,x,g){
 const max=f=>Math.max(0,...a.map(f));
 const result=(value,target,unit)=>({value,target,unit});

 switch(name){
  case 'Удачный дебют':
   return result(a[0].goals,1,'голов в дебюте');
  case 'Дебют мечты':
   return result(a[0].goals,3,'голов в дебюте');
  case 'С места в карьер':
   return result(sum(a.slice(0,3),'goals'),10,'голов за первые три игры');
  case 'Фокусник':
   return result(max(y=>y.goals),3,'голов за игру');
  case 'Дай пять':
   return result(max(y=>y.goals),5,'голов за игру');
  case 'Читер':
   return result(max(y=>y.goals),10,'голов за игру');
  case 'Диспетчер':
   return result(max(y=>y.assists),5,'ассистов за игру');
  case 'Двойная угроза':
   return result(max(y=>Math.min(y.goals,y.assists)),3,'голов и ассистов одновременно');
  case 'На огне':
   return result(streak(a,y=>y.goals>0),5,'игр подряд');
  case 'Непобедимый':
   return result(streak(a,y=>y.points===3),5,'побед подряд');
  case 'Не на дне':
   return result(streak(a,y=>[1,3].includes(y.points)),10,'игр подряд');
  case 'Железный человек':{
   const ids=new Set(a.map(y=>y.game_id));
   return result(streak(g,y=>ids.has(y.game_id)),10,'игр лиги подряд');
  }
  case 'Возвращение легенды':
   return result(Math.max(0,...a.slice(1).map((y,i)=>
    (Date.parse(y.played_at)-Date.parse(a[i].played_at))/86400000
   )),90,'дней между играми');
  case 'Клуб 100':
   return result(x.goals,100,'голов');
  case 'Маэстро':
   return result(x.assists,100,'ассистов');
  case 'Коллекционер побед':
   return result(x.wins,25,'побед');
  case 'Легенда':
   return result(x.games,100,'игр');
  case 'Старожил':
   return result(x.games,50,'игр');
  case 'Не в те ворота':
   return result(x.autogoals,1,'автоголов');
  case 'Свой среди чужих':
   return result(max(y=>Number(y.goals>0)+Number(y.autogoals>0)),2,'условий в одной игре');
  case 'Без осечек':
   return result(streak(a,y=>y.autogoals===0),20,'игр подряд');
  case 'Один в поле воин':
   return result(max(y=>y.points===0?y.goals:0),5,'голов при третьем месте');
  case 'Щедрая душа':
   return result(max(y=>y.goals===0?y.assists:0),4,'ассистов без голов');
  case 'Снайпер':
   return result(x.goals,50,'голов');
  case 'Машина':
   return result(x.goals,200,'голов');
  case 'Плеймейкер':
   return result(x.assists,50,'ассистов');
  case 'Архитектор':
   return result(x.assists,150,'ассистов');
  case 'Тотальный футбол':
   return result(x.ga,200,'Г+А');
  case 'Король поля':
   return result(awardMvpCount(a,g),10,'наград MVP');
  case 'Чемпион':
   return result(x.wins,50,'побед');
  case 'Не остановить':
   return result(streak(a,y=>y.goals>0),10,'игр подряд');
  case 'Магия':
   return result(x.hat,10,'хет-триков');
  case 'Турборежим':
   return result(max(y=>y.goals+y.assists),10,'Г+А за игру');
  case 'Командный игрок':
   return result(streak(a,y=>y.assists>0),3,'игр подряд');
  case 'Первый трофей':
   return result(x.wins,1,'побед');
  default:
   return result(0,1,'');
 }
}

function buildAwardData(){
 if(awardCache&&awardCache.source===rows)return awardCache;

 const ordered=[...rows].sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||a.game_id-b.game_id
 );

 const games=group(ordered,'game_id').map(a=>{
  const sorted=[...a].sort(awardMvpSort);
  return {
   ...a[0],
   mvpIds:sorted.filter(x=>awardMvpSort(x,sorted[0])===0)
    .map(x=>x.player_id)
  };
 });

 const gameIndex=new Map(games.map((x,i)=>[x.game_id,i]));

 const players=group(ordered,'player_id').map(a=>{
  const x=stats(a)[0];

  const results=awards.map(([icon,name,tier,description,test])=>{
   const unlocked=test(a,x,games);
   const progress=awardProgress(name,a,x,games);
   let earnedAt=null;

   if(unlocked){
    for(let i=1;i<=a.length;i++){
     const prefix=a.slice(0,i);
     const current=stats(prefix)[0];
     const currentGames=games.slice(
      0,gameIndex.get(prefix[i-1].game_id)+1
     );

     if(test(prefix,current,currentGames)){
      earnedAt=prefix[i-1];
      break;
     }
    }
   }

   const impossible=!unlocked&&(
    ['Удачный дебют','Дебют мечты'].includes(name)||
    (name==='С места в карьер'&&a.length>=3)
   );

   return {
    icon,name,tier,description,unlocked,earnedAt,impossible,
    ...progress,
    percent:unlocked?100:Math.min(99,Math.max(0,
     100*progress.value/progress.target))
   };
  });

  const earned=results.filter(y=>y.unlocked);
  const score=earned.reduce((s,y)=>s+awardWeights[y.tier],0);

  return {...x,results,earned,score};
 });

 const owners=new Map(awards.map(([icon,name])=>[
  name,players.filter(x=>x.earned.some(y=>y.name===name))
 ]));

 awardCache={source:rows,players,owners};
 return awardCache;
}

function filterAwardCards(root){
 const scope=root.closest('.award-browser');
 const status=scope.querySelector('.award-status').value;
 const tier=scope.querySelector('.award-tier').value;

 scope.querySelectorAll('[data-award-status]').forEach(card=>{
  card.style.display=
   (status==='all'||card.dataset.awardStatus===status||
    (status==='locked'&&card.dataset.awardStatus==='impossible'))&&
   (tier==='all'||card.dataset.awardTier===tier)
   ?'':'none';
 });
}

function awardCatalog(id=null){
 const {players,owners}=buildAwardData();
 const player=players.find(x=>x.player_id===id);
 const personal=id!==null;

 if(personal&&!player)return '<p>Нет данных о достижениях.</p>';

 const results=personal?player.results:awards.map(
  ([icon,name,tier,description])=>({icon,name,tier,description})
 );

 const rarity=y=>owners.get(y.name).length;

 const rarest=personal?[...player.earned].sort((a,b)=>
  rarity(a)-rarity(b)||awardWeights[b.tier]-awardWeights[a.tier]
 )[0]:null;

 const latest=personal?player.earned.filter(x=>x.earnedAt).sort((a,b)=>
  b.earnedAt.played_at.localeCompare(a.earnedAt.played_at)||
  b.earnedAt.game_id-a.earnedAt.game_id
 )[0]:null;

 const nearest=personal?player.results.filter(
  x=>!x.unlocked&&!x.impossible
 ).sort((a,b)=>b.percent-a.percent).slice(0,3):[];

 const dateLink=x=>x?
  `<a href="#game/${x.game_id}" onclick="document.getElementById('season').value='all'">${esc(x.played_at)}</a>`:'—';

 const summary=personal?`
 <div class="grid">
  ${card('Получено',player.earned.length+' / '+awards.length)}
  ${card('Выполнено',fmt(100*player.earned.length/awards.length)+'%')}
  ${card('Баллы коллекционера',player.score)}
  ${card('Самая редкая награда',rarest?rarest.icon+' '+rarest.name:'—',
   rarest?fmt(100*rarity(rarest)/players.length)+'% игроков':'')}
  ${card('Последняя награда',latest?latest.icon+' '+latest.name:'—',
   latest?dateLink(latest.earnedAt):'')}
 </div>

 <section>
  <h2>🎯 Ближайшие достижения</h2>
  <div class="grid">
   ${nearest.map(x=>card(
    x.icon+' '+x.name,
    fmt(x.percent)+'%',
    fmt(x.value)+' / '+x.target+' '+x.unit
   )).join('')||'<p>Нет доступных наград.</p>'}
  </div>
 </section>
 `:'';

 const ranking=!personal?`
 <section>
  <h2>🏆 Рейтинг коллекционеров</h2>
  <div class="tablewrap">
   <table>
    <thead><tr>
     <th>Место</th><th>Игрок</th><th>Всего наград</th>
     <th>Обычные</th><th>Редкие</th><th>Эпические</th>
     <th>Легендарные</th><th>Баллы</th>
    </tr></thead>
    <tbody>
     ${[...players].sort((a,b)=>
      b.score-a.score||b.earned.length-a.earned.length||
      a.name.localeCompare(b.name)||a.player_id-b.player_id
     ).map((x,i)=>`
      <tr>
       <td>${['🥇','🥈','🥉'][i]||''} ${i+1}</td>
       <td>${link(x)}</td>
       <td>${x.earned.length}</td>
       ${Object.keys(awardWeights).map(tier=>
        `<td style="color:${awardColors[tier]}">${x.earned.filter(y=>y.tier===tier).length}</td>`
       ).join('')}
       <td><b>${x.score}</b></td>
      </tr>
     `).join('')}
    </tbody>
   </table>
  </div>
  <p class="muted">Обычное — 1 балл, редкое — 3, эпическое — 5, легендарное — 10.</p>
 </section>
 `:'';

 return `
 <p class="muted">${awards.length} достижений · За всю карьеру, независимо от сезона.</p>
 ${summary}

 <div class="award-browser">
  <section>
   <h2>🏅 Каталог достижений</h2>

   <div class="controls">
    ${personal?`
     <select class="award-status" onchange="filterAwardCards(this)">
      <option value="all">Все достижения</option>
      <option value="earned">Полученные</option>
      <option value="locked">Не полученные</option>
      <option value="impossible">Недоступные</option>
     </select>
    `:'<input type="hidden" class="award-status" value="all">'}

    <select class="award-tier" onchange="filterAwardCards(this)">
     <option value="all">Все уровни редкости</option>
     ${Object.keys(awardWeights).map(t=>`<option>${t}</option>`).join('')}
    </select>
   </div>

   <div class="award-grid">
    ${results.map(x=>{
     const color=awardColors[x.tier];
     const count=rarity(x);
     const percent=players.length?100*count/players.length:0;

     return `
     <div class="card"
      data-award-status="${!personal?'all':x.unlocked?'earned':x.impossible?'impossible':'locked'}"
      data-award-tier="${x.tier}"
      style="padding:20px;min-width:0;overflow-wrap:anywhere;border-top:3px solid ${color};${personal&&!x.unlocked?'opacity:.7':''}">

      <div style="font-size:32px;margin-bottom:12px">${x.icon}</div>
      <h3>${esc(x.name)}</h3>
      <p style="color:${color}">${x.tier} · ${awardWeights[x.tier]} балл.</p>
      <p>${esc(x.description)}</p>

      ${personal?`
       <p style="margin-top:14px;color:${x.unlocked?'#a3e635':'inherit'}">
        ${x.unlocked?'✓ Получено':x.impossible?'Недоступно':'Не получено'}
       </p>

       ${x.unlocked?`
        <p>Получено: ${dateLink(x.earnedAt)}</p>
       `:x.impossible?`
        <p>Условие не выполнено в начале карьеры.</p>
       `:`
        <div style="height:8px;background:#ffffff15;border-radius:5px;margin:12px 0">
         <div style="height:100%;width:${x.percent}%;background:${color};border-radius:5px"></div>
        </div>
        <p>${fmt(x.value)} / ${x.target} ${x.unit}</p>
        <p>${fmt(x.percent)}%</p>
       `}
      `:''}

      <p style="margin-top:14px">${count} из ${players.length} игроков · ${fmt(percent)}%</p>

      ${!personal?`
       <details>
        <summary>Обладатели</summary>
        <p>${owners.get(x.name).map(link).join(', ')||'Пока никто'}</p>
       </details>
      `:''}
     </div>`;
    }).join('')}
   </div>
  </section>
 </div>
 ${ranking}`;
}


function profileDetails(a,x){
 const ordered=[...a].sort((a,b)=>a.played_at.localeCompare(b.played_at)||a.game_id-b.game_id);
 const best=(k)=>[...ordered].map(y=>({...y,ga:(y.goals||0)+(y.assists||0)})).sort((a,b)=>b[k]-a[k])[0];
 const record=(label,k)=>{const y=best(k);return card(label,y[k],`<a href="#game/${y.game_id}">${esc(y.played_at)}</a>`)};
 const months=group(ordered.map(y=>({...y,month:y.played_at.slice(0,7)})),'month').map(b=>({name:b[0].month,goals:sum(b,'goals'),assists:sum(b,'assists')}));
 return `<section><h2>Личные рекорды · выбранный период</h2><div class="grid">${record('Максимум голов','goals')}${record('Максимум ассистов','assists')}${record('Максимум Г+А','ga')}${card('Максимальная серия побед',streak(ordered,y=>y.points===3))}</div></section>
 <section><h2>Средние показатели · выбранный период</h2><div class="grid">${card('Голов за игру',fmt(x.goals/x.games))}${card('Ассистов за игру',fmt(x.assists/x.games))}${card('Г+А за игру',fmt(x.eff))}${card('Очков за игру',fmt(x.points/x.games))}</div></section>
 <section><h2>Лучшие серии · выбранный период</h2><div class="grid">${card('Игры с голами подряд',streak(ordered,y=>y.goals>0))}${card('Игры с ассистами подряд',streak(ordered,y=>y.assists>0))}${card('Победы подряд',streak(ordered,y=>y.points===3))}${card('Без третьего места',streak(ordered,y=>[1,3].includes(y.points)))}</div><p class="muted">Серии считаются по сыгранным игроком матчам; нестандартные очки прерывают серии по местам.</p></section>
 <div class="split"><section><h2>Голы по месяцам</h2>${bars(months,'name','goals')}</section><section><h2>Ассисты по месяцам</h2>${bars(months,'name','assists')}</section></div>
 <section><h2>История игр</h2><div class="tablewrap"><table><thead><tr><th>Дата</th><th>Голы</th><th>Ассисты</th><th>Г+А</th><th>Автоголы</th><th>Очки</th><th>Место</th></tr></thead><tbody>${[...ordered].reverse().map(y=>`<tr><td><a href="#game/${y.game_id}">${esc(y.played_at)}</a></td><td>${fmt(y.goals)}</td><td>${fmt(y.assists)}</td><td>${fmt(y.goals+y.assists)}</td><td>${fmt(y.autogoals)}</td><td>${fmt(y.points)}</td><td>${({3:'🥇 1-е',1:'🥈 2-е',0:'🥉 3-е'})[y.points]||'—'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function hallOfFame(data,period){
 const isAll=period==='all';
 const isYear=/^\d{4}$/.test(period);
 const minGames=isAll||isYear?10:5;
 const ordered=[...data].sort((a,b)=>a.played_at.localeCompare(b.played_at)||a.game_id-b.game_id);
 const histories=group(ordered,'player_id');
 const league=group(ordered,'game_id').map(a=>a[0]);
 const all=stats(ordered).map(x=>{const a=histories.find(h=>h[0].player_id===x.player_id);const ids=new Set(a.map(y=>y.game_id));return {...x,goalRun:streak(a,y=>y.goals>0),assistRun:streak(a,y=>y.assists>0),winRun:streak(a,y=>y.points===3),lossRun:streak(a,y=>y.points===0),attendanceRun:streak(league,y=>ids.has(y.game_id)),dryRun:streak(a,y=>y.goals===0),goalAvg:x.goals/x.games,assistAvg:x.assists/x.games}});
 const matches=ordered.map(x=>({...x,ga:x.goals+x.assists}));
 function record(label,data,key,match=false){const valid=data.filter(x=>Number.isFinite(x[key]));if(!valid.length)return card(label,'—','Недостаточно данных');const max=Math.max(...valid.map(x=>x[key]));if(max<=0)return card(label,'—','Рекорд пока не установлен');const holders=valid.filter(x=>x[key]===max);return card(label,fmt(max),holders.map(x=>link(x)+(match?` · <a href="#game/${x.game_id}">${esc(x.played_at)}</a>`:'')).join('<br>'));}
 function section(title,items,note=''){return `<section><h2>${title}</h2>${note?`<p class="muted">${note}</p>`:''}<div class="grid">${items.join('')}</div></section>`;}
 const career=[['⚽ Голы','goals'],['🎯 Ассисты','assists'],['🔥 Голы + ассисты','ga'],['🏆 Очки','points'],['👑 Победы','wins'],['🦾 Игры','games'],['🎩 Хет-трики','hat']];
 const single=[['⚽ Максимум голов','goals'],['🎯 Максимум ассистов','assists'],['💥 Максимум Г+А','ga']];
 const runs=[['🔥 Игры с голами подряд','goalRun'],['🎯 Игры с ассистами подряд','assistRun'],['👑 Победы подряд','winRun'],['🦾 Игры лиги без пропусков','attendanceRun']];
 const eligible=all.filter(x=>x.games>=minGames);
 return `<p class="muted">Рекорды за период: ${isAll?'Все время':esc(period)}. При равенстве показателей отображаются все обладатели.</p>`+
 section(isAll?'🏆 Рекорды за карьеру':'🏆 Рекорды за выбранный период',career.map(([l,k])=>record(l,all,k)))+
 section('⚡ Рекорды за одну игру',single.map(([l,k])=>record(l,matches,k,true)))+
 section('🔥 Лучшие серии',runs.map(([l,k])=>record(l,all,k)),'Серии считаются по личным играм, кроме посещения игр лиги без пропусков.')+
 section('📈 Эффективность',[['Голов за игру','goalAvg'],['Ассистов за игру','assistAvg'],['Г+А за игру','eff'],['Процент побед','rate']].map(([l,k])=>record(l,eligible,k)),`Минимум ${minGames} сыгранных игр за выбранный период.`)+
 section('🙃 Антирекорды',[record(isAll?'Автоголы за карьеру':'Автоголы за период',all,'autogoals'),record('Автоголы за одну игру',matches,'autogoals',true),record('Третьи места подряд',all,'lossRun'),record('Игры без голов подряд',all,'dryRun')]);
}

let duelA=null,duelB=null;
function duelPage(p){
 if(p.length<2)return '<section>Для сравнения нужны два игрока в выбранном периоде.</section>';
 const list=[...p].sort((a,b)=>a.name.localeCompare(b.name));
 if(!list.some(x=>x.player_id===duelA))duelA=list[0].player_id;
 if(!list.some(x=>x.player_id===duelB)||duelA===duelB)duelB=list.find(x=>x.player_id!==duelA).player_id;
 const opts=id=>list.map(x=>`<option value="${x.player_id}" ${x.player_id===id?'selected':''}>${esc(x.name)}</option>`).join('');
 return `<section><h2>Дуэль игроков</h2><div class="controls"><label>Первый игрок <select id="duelA">${opts(duelA)}</select></label><label>Второй игрок <select id="duelB">${opts(duelB)}</select></label></div></section><div id="comparison"></div>`;
}

function duelPlayerCard(p, side) {
    return `
        <div class="duel-player-card duel-player-${side}">
            <div class="duel-player-label">
                Игрок ${side === 'left' ? '1' : '2'}
            </div>

            <a class="duel-player-photo"
               href="#player/${p.player_id}">
                ${playerAvatar(p,144)}
            </a>

            <h2>
                <a href="#player/${p.player_id}">
                    ${esc(p.name)}
                </a>
            </h2>

            <p class="duel-player-username">
                ${esc(p.username ? '@'+p.username.replace(/^@/,'') : '')}
            </p>

            <div class="duel-player-score">
                <strong>${fmt(p.ga)}</strong>
                <span>Голы + ассисты</span>
            </div>

            <div class="duel-player-stats">
                ${[
                    ['Игры',p.games],
                    ['Голы',p.goals],
                    ['Ассисты',p.assists],
                    ['Г+А за игру',fmt(p.eff)],
                    ['Очки',p.points],
                    ['Победы',p.rate===null?'—':fmt(p.rate)+'%']
                ].map(([label,value])=>`
                    <div>
                        <strong>${esc(value)}</strong>
                        <span>${label}</span>
                    </div>
                `).join('')}
            </div>

            <a class="duel-profile-link"
               href="#player/${p.player_id}">
                Профиль игрока →
            </a>
        </div>
    `;
}

function duelHero(a,b) {
    return `
        <div class="duel-hero">
            ${duelPlayerCard(a,'left')}

            <div class="duel-versus">
                <span>VS</span>
            </div>

            ${duelPlayerCard(b,'right')}
        </div>
    `;
}


function duelDetails(r,a,b){
 if(!a||!b||a.player_id===b.player_id)return '<section>Выберите двух разных игроков.</section>';
 const ar=r.filter(x=>x.player_id===a.player_id),br=r.filter(x=>x.player_id===b.player_id);
 const enrich=(x,h)=>({...x,goalAvg:x.goals/x.games,assistAvg:x.assists/x.games,pointAvg:x.points/x.games,maxGoals:Math.max(...h.map(y=>y.goals)),maxAssists:Math.max(...h.map(y=>y.assists)),maxGA:Math.max(...h.map(y=>y.goals+y.assists))});
 const x=enrich(a,ar),y=enrich(b,br);
 const heading=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;text-align:center"><h3>${link(a)}</h3><h3>${link(b)}</h3></div>`;
 function metric(label,v,w,lower=false,suffix=''){
 const valid=Number.isFinite(v)&&Number.isFinite(w),max=Math.max(1,Number.isFinite(v)?v:0,Number.isFinite(w)?w:0);
 const left=valid&&(lower?v<w:v>w),right=valid&&(lower?w<v:w>v);
 const value=n=>Number.isFinite(n)?fmt(n)+suffix:'—';
 const bar=(n,c,reverse)=>`<div class="track" style="display:flex;justify-content:${reverse?'flex-end':'flex-start'}"><div class="fill" style="background:${c};width:${Number.isFinite(n)?Math.max(0,100*n/max):0}%"></div></div>`;
 return `<div style="margin:16px 0"><div style="display:grid;grid-template-columns:1fr 2fr 1fr;text-align:center;gap:8px"><b style="color:${left?'#c5f76b':'inherit'}">${value(v)}</b><span class="muted">${label}</span><b style="color:${right?'#60a5fa':'inherit'}">${value(w)}</b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px">${bar(v,'#c5f76b',true)}${bar(w,'#60a5fa',false)}</div></div>`;
 }
 const section=(title,items,note='')=>`<section><h2>${title}</h2>${heading}${items.join('')}${note?`<p class="muted">${note}</p>`:''}</section>`;
 const metrics=(items,u=x,v=y)=>items.map(([label,k,lower,suffix])=>metric(label,u[k],v[k],lower,suffix));
 const bm=new Map(br.map(z=>[z.game_id,z])),shared=ar.filter(z=>bm.has(z.game_id)).sort((u,v)=>v.played_at.localeCompare(u.played_at)||v.game_id-u.game_id),other=shared.map(z=>bm.get(z.game_id));
 const ordered=[...rows].sort((u,v)=>u.played_at.localeCompare(v.played_at)||u.game_id-v.game_id),league=group(ordered,'game_id').map(h=>h[0]);

 function badges(id){
  const player=buildAwardData().players.find(x=>x.player_id===id);
  const earned=player?player.earned:[];
  return {
   total:earned.length,
   ...Object.fromEntries(
    Object.keys(awardWeights).map(t=>[
     t,earned.filter(x=>x.tier===t).length
    ])
   )
  };
 }

 return duelHero(a,b)+section('Общая статистика',metrics([['Игры','games'],['Очки','points'],['Голы','goals'],['Ассисты','assists'],['Г+А','ga'],['Победы','wins'],['Хет-трики','hat'],['Автоголы','autogoals',true]]),'Зеленый — первый игрок, голубой — второй. Для автоголов меньше — лучше.')+
 section('Эффективность',metrics([['Голов за игру','goalAvg'],['Ассистов за игру','assistAvg'],['Г+А за игру','eff'],['Очков за игру','pointAvg'],['Процент побед','rate',false,'%']]))+
 section('Личные рекорды',metrics([['Максимум голов','maxGoals'],['Максимум ассистов','maxAssists'],['Максимум Г+А','maxGA']]))+
 (shared.length?section(`Совместные игровые дни · ${shared.length}`,metrics([['Голы','goals'],['Ассисты','assists'],['Г+А','ga'],['Очки','points'],['Победы','wins']],stats(shared)[0],stats(other)[0]),'Участие в одном игровом дне не означает игру в одной команде или друг против друга.')+`<section><h2>История совместных игр</h2><div class="tablewrap"><table><thead><tr><th>Дата</th><th>${esc(a.name)} · Г+А</th><th>${esc(b.name)} · Г+А</th></tr></thead><tbody>${shared.map(z=>{const t=bm.get(z.game_id);return `<tr><td><a href="#game/${z.game_id}">${esc(z.played_at)}</a></td><td>${fmt(z.goals)} + ${fmt(z.assists)}</td><td>${fmt(t.goals)} + ${fmt(t.assists)}</td></tr>`}).join('')}</tbody></table></div></section>`:'<section><h2>Совместные игровые дни</h2><p>Нет совместных игр в выбранном периоде.</p></section>')+
 section('Достижения за карьеру',metrics([['Всего','total'],['Обычные','Обычное'],['Редкие','Редкое'],['Эпические','Эпическое'],['Легендарные','Легендарное']],badges(a.player_id),badges(b.player_id)),'Достижения не зависят от выбранного сезона.');
}


function gameHistory(r,selectedGame){
 const games=group(r,'game_id').sort((a,b)=>
  a[0].played_at.localeCompare(b[0].played_at)||
  a[0].game_id-b[0].game_id
 );

 const allGames=group(rows,'game_id').sort((a,b)=>
  a[0].played_at.localeCompare(b[0].played_at)||
  a[0].game_id-b[0].game_id
 );

 const numbers=new Map(allGames.map((a,i)=>[a[0].game_id,i+1]));

 const mvpScore=x=>(x.goals||0)+(x.assists||0)-
  (x.autogoals||0)+([0,1,3].includes(x.points)?x.points:0);

 const mvpSort=(a,b)=>mvpScore(b)-mvpScore(a)||
  b.goals-a.goals||b.assists-a.assists;

 const mvps=a=>{
  const sorted=[...a].sort(mvpSort);
  return sorted.filter(x=>mvpSort(x,sorted[0])===0);
 };

 const leaders=(a,k)=>{
  const max=Math.max(0,...a.map(x=>x[k]||0));
  return max>0?a.filter(x=>x[k]===max):[];
 };

 const names=a=>a.map(link).join(', ')||'—';

 const date=x=>new Date(x+'T12:00:00').toLocaleDateString(
  'ru-RU',{day:'numeric',month:'long',year:'numeric'}
 );

 const place=x=>({
  3:'🥇 Первое',
  1:'🥈 Второе',
  0:'🥉 Третье'
 })[x.points]||'Не определено';

 const section=(title,body)=>
  `<section><h2>${title}</h2>${body}</section>`;

 if(!games.length)return '<section>Нет игр за выбранный период.</section>';

 if(selectedGame===null){
  return `
  <div class="grid">
   ${card('Игровых дней',games.length)}
   ${card('Всего голов',sum(r,'goals'))}
   ${card('Всего ассистов',sum(r,'assists'))}
   ${card('Голов за игровой день',fmt(sum(r,'goals')/games.length))}
  </div>

  <section>
   <h2>📅 Архив игр</h2>
   <div class="games-grid">
   ${[...games].reverse().map(a=>{
    const x=a[0];
    const m=mvps(a);
    const scorers=leaders(a,'goals');
    const assistants=leaders(a,'assists');

    return `<div class="card game-card">
     <p>Игра №${numbers.get(x.game_id)}</p>
     <h2><a href="#game/${x.game_id}">${date(x.played_at)}</a></h2>

     <div class="game-card-stats">
      <div><strong>${a.length}</strong><p>Игроков</p></div>
      <div><strong>${sum(a,'goals')}</strong><p>Голов</p></div>
      <div><strong>${sum(a,'assists')}</strong><p>Ассистов</p></div>
     </div>

     <p>👑 MVP: ${names(m)}</p>
     <p>⚽ Бомбардир: ${names(scorers)}
      ${scorers.length?' · '+scorers[0].goals:''}</p>
     <p>🎯 Ассистент: ${names(assistants)}
      ${assistants.length?' · '+assistants[0].assists:''}</p>

     <p class="game-card-footer"><a href="#game/${x.game_id}">Подробнее об игре →</a></p>
    </div>`;
   }).join('')}
   </div>
  </section>`;
 }

 const index=games.findIndex(a=>a[0].game_id===selectedGame);

 if(index<0)return `
  <section>
   <p>Игра не входит в выбранный период.</p>
   <a href="#games">← К списку игр</a>
  </section>`;

 const a=games[index];
 const x=a[0];
 const m=mvps(a);
 const previous=games[index-1];
 const next=games[index+1];

 const top=(k)=>[...a].filter(x=>x[k]>0).sort(
  (a,b)=>b[k]-a[k]||a.name.localeCompare(b.name)
 ).slice(0,3).map((x,i)=>`
  <div style="display:flex;justify-content:space-between;gap:12px;margin:14px 0">
   <span>${['🥇','🥈','🥉'][i]} ${link(x)}</span>
   <b>${fmt(x[k])}</b>
  </div>
 `).join('')||'<p>Нет данных</p>';

 const navigation=`
  <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:20px 0">
   ${previous?`<a href="#game/${previous[0].game_id}">← Предыдущая игра</a>`:'<span></span>'}
   <a href="#games">Все игры</a>
   ${next?`<a href="#game/${next[0].game_id}">Следующая игра →</a>`:'<span></span>'}
  </div>`;

 return `
 ${navigation}

 <section>
  <p class="muted">Игровой день №${numbers.get(x.game_id)}</p>
  <h2>${date(x.played_at)}</h2>
 </section>

 <div class="grid">
  ${card('Участников',a.length)}
  ${card('Голов',sum(a,'goals'))}
  ${card('Ассистов',sum(a,'assists'))}
  ${card('Хет-триков',a.filter(x=>x.goals>=3).length)}
  ${card('Автоголов',sum(a,'autogoals'))}
  ${card('Голов на игрока',fmt(sum(a,'goals')/a.length))}
 </div>

 ${section('👑 MVP игрового дня',`
  <div class="grid">
  ${m.map(x=>`
   <div class="card" style="border:1px solid #a3e635">
    <p style="color:#a3e635">⭐ MVP</p>
    <h2>${link(x)}</h2>
    <strong style="color:#a3e635">${fmt(mvpScore(x))}</strong>
    <p>Баллов MVP</p>
    <p>⚽ ${x.goals} · 🎯 ${x.assists} · 🏆 ${x.points} очков</p>
    <p>${place(x)}</p>
   </div>
  `).join('')}
  </div>
  <p class="muted">Формула MVP: голы + ассисты + очки за место − автоголы.
  При равенстве учитываются голы, затем ассисты.
  Нестандартные очки за место не учитываются.</p>
 `)}

 <div class="split">
  ${section('⚽ Топ бомбардиров',top('goals'))}
  ${section('🎯 Топ ассистентов',top('assists'))}
 </div>

 ${section('🏆 Распределение по местам',`
  <div class="grid">
   ${[3,1,0].map((points,i)=>{
    const members=a.filter(x=>x.points===points);
    return `<div class="card">
     <h3>${['🥇 Первое место','🥈 Второе место','🥉 Третье место'][i]}</h3>
     <strong>${members.length}</strong>
     <p>Игроков</p>
     <p>${names(members)}</p>
     <p>Голы: ${sum(members,'goals')}</p>
     <p>Ассисты: ${sum(members,'assists')}</p>
    </div>`;
   }).join('')}
  </div>
  ${a.some(x=>![0,1,3].includes(x.points))?
   `<p class="muted">Место не определено: ${names(a.filter(x=>![0,1,3].includes(x.points)))}</p>`:''}
 `)}

 ${section('🔥 Особые события',`
  <div class="grid">
   <div class="card">
    <h3>🎩 Хет-трики</h3>
    ${a.filter(x=>x.goals>=3).map(x=>
     `<p>${link(x)} · ${x.goals} голов</p>`
    ).join('')||'<p>Не было</p>'}
   </div>
   <div class="card">
    <h3>🙃 Автоголы</h3>
    ${a.filter(x=>x.autogoals>0).map(x=>
     `<p>${link(x)} · ${x.autogoals}</p>`
    ).join('')||'<p>Не было</p>'}
   </div>
  </div>
 `)}

 ${section('📊 Статистика участников',`
  <div class="tablewrap">
   <table>
    <thead>
     <tr>
      <th>Игрок</th>
      <th>Голы</th>
      <th>Ассисты</th>
      <th>Г+А</th>
      <th>Автоголы</th>
      <th>Очки</th>
      <th>Место</th>
      <th>MVP</th>
     </tr>
    </thead>
    <tbody>
    ${[...a].sort(mvpSort).map(x=>`
     <tr>
      <td>${m.includes(x)?'👑 ':''}${link(x)}</td>
      <td>${x.goals}</td>
      <td>${x.assists}</td>
      <td>${x.goals+x.assists}</td>
      <td>${x.autogoals}</td>
      <td>${x.points}</td>
      <td>${place(x)}</td>
      <td style="font-weight:bold;${m.includes(x)?'color:#a3e635':''}">${mvpScore(x)}</td>
     </tr>
    `).join('')}
    </tbody>
   </table>
  </div>
 `)}

 ${navigation}`;
}



let wrappedPlayer=null;

function wrappedPage(r,p){
 if(!p.length)return '<section>Нет игр за выбранный период.</section>';

 const list=[...p].sort((a,b)=>a.name.localeCompare(b.name));

 if(!list.some(x=>x.player_id===wrappedPlayer)){
  wrappedPlayer=[...p].sort((a,b)=>b.ga-a.ga)[0].player_id;
 }

 return `
 <section>
  <h2>⚡ Football Wrapped</h2>
  <p class="muted">Твоя футбольная история в цифрах.</p>
  <div class="controls">
   <label>Игрок
    <select id="wrappedPlayer">
     ${list.map(x=>`
      <option value="${x.player_id}"
       ${x.player_id===wrappedPlayer?'selected':''}>
       ${esc(x.name)}
      </option>
     `).join('')}
    </select>
   </label>
  </div>
 </section>
 <div id="wrappedContent">
  ${wrappedDetails(r,p,wrappedPlayer)}
 </div>
${wrappedExportButtons()}`;
}

function wrappedDetails(r,p,id){
 const x=p.find(y=>y.player_id===id);
 if(!x)return '';

 const a=r.filter(y=>y.player_id===id).sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||a.game_id-b.game_id
 );

 const games=group(r,'game_id');
 const period=$('season').value==='all'?'За всю карьеру':$('season').value;

 const rank=k=>1+p.filter(y=>y[k]!=null&&y[k]>x[k]).length;

 const topPercent=k=>Math.ceil(100*rank(k)/p.length);

 const share=(value,total)=>total?100*value/total:0;

 const attendance=share(x.games,games.length);

 const goalShare=share(x.goals,sum(r,'goals'));
 const assistShare=share(x.assists,sum(r,'assists'));

 const bestGame=[...a].sort((a,b)=>
  (b.goals+b.assists)-(a.goals+a.assists)||
  b.goals-a.goals||b.assists-a.assists
 )[0];

 const goalRun=streak(a,y=>y.goals>0);
 const assistRun=streak(a,y=>y.assists>0);
 const winRun=streak(a,y=>y.points===3);

 const mvpCount=games.filter(g=>{
  const sorted=[...g].sort(awardMvpSort);
  return sorted.some(y=>
   y.player_id===id&&awardMvpSort(y,sorted[0])===0
  );
 }).length;

 const months=group(a.map(y=>({
  ...y,month:y.played_at.slice(0,7)
 })),'month').map(g=>({
  month:g[0].month,
  games:g.length,
  goals:sum(g,'goals'),
  assists:sum(g,'assists'),
  ga:sum(g,'goals')+sum(g,'assists')
 }));

 const bestMonth=[...months].sort((a,b)=>b.ga-a.ga)[0];

 const periodGames=new Set(a.map(y=>y.game_id));

 const career=buildAwardData().players.find(y=>y.player_id===id);

 const earned=career?career.earned.filter(y=>
  y.earnedAt&&periodGames.has(y.earnedAt.game_id)
 ):[];

 const date=d=>new Date(d+'T12:00:00').toLocaleDateString(
  'ru-RU',{day:'numeric',month:'long',year:'numeric'}
 );

 const monthName=d=>new Date(d+'-01T12:00:00').toLocaleDateString(
  'ru-RU',{month:'long',year:'numeric'}
 );

 let nickname='Универсальный игрок';

 if(x.goals===0&&x.assists===0){
  nickname='Человек команды';
 }else if(x.goals>=x.assists*1.7){
  nickname='Прирожденный бомбардир';
 }else if(x.assists>=x.goals*1.7){
  nickname='Архитектор атак';
 }else{
  nickname='Мастер атакующего футбола';
 }

 if(x.games>=5&&attendance>=85){
  nickname='Железный человек';
 }

 const tile=(icon,label,value,description='',color='#a3e635')=>`
  <div class="card" style="
   min-width:0;
   padding:28px;
   border-top:3px solid ${color};
   overflow-wrap:anywhere;
  ">
   <div style="font-size:32px">${icon}</div>
   <p style="margin-top:16px">${label}</p>
   <div style="font-size:clamp(28px,4vw,52px);
    font-weight:800;color:${color};margin:12px 0">
    ${esc(value)}
   </div>
   <p>${description}</p>
  </div>`;

 const grid=items=>`
  <div style="display:grid;
   grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));
   gap:24px;margin:24px 0">
   ${items.join('')}
  </div>`;

 const section=(title,items)=>`
  <section>
   <h2>${title}</h2>
   ${grid(items)}
  </section>`;

 return `
 <div style="
  padding:48px 30px;
  border-radius:20px;
  background:linear-gradient(135deg,#182b16,#172033,#302044);
  border:1px solid #a3e63555;
  margin:24px 0;
  overflow:hidden;
 ">
  <p style="letter-spacing:5px;color:#a3e635">
   FOOTBALL WEEKLY
  </p>
  <div class="wrapped-player-photo">
   ${playerAvatar(x,160)}
  </div>
  <div style="font-size:clamp(36px,7vw,86px);
   font-weight:900;line-height:1.1;margin:24px 0">
   ${esc(x.name)}
  </div>
  <h2 style="color:#a3e635">${nickname}</h2>
  <p>${esc(period)} · Football Wrapped</p>
  <div style="font-size:clamp(52px,9vw,110px);
   font-weight:900;color:#a3e635;margin-top:30px">
   ${x.ga}
  </div>
  <h2>Голов + ассистов</h2>
  <p>${x.goals} голов · ${x.assists} ассистов</p>
 </div>

 ${section('⚽ Твой сезон',[
  tile('👟','Сыграно игр',x.games,
   `Из ${games.length} игровых дней лиги`),
  tile('⚽','Забито голов',x.goals,
   `${fmt(x.goals/x.games)} за игру`),
  tile('🎯','Голевые передачи',x.assists,
   `${fmt(x.assists/x.games)} за игру`,'#60a5fa'),
  tile('🏆','Заработано очков',x.points,
   `${fmt(x.points/x.games)} за игру`,'#fbbf24'),
  tile('👑','Победы',x.wins,
   x.rate===null?'Нет данных о проценте побед':
   `${fmt(x.rate)}% побед`,'#fbbf24'),
  tile('⭐','Награды MVP',mvpCount,
   'Лучший игрок игрового дня','#c084fc'),
  tile('🎩','Хет-трики',x.hat,
   'Игры с тремя и более голами','#c084fc'),
  tile('🦾','Посещаемость',fmt(attendance)+'%',
   'Доля посещенных игровых дней')
 ])}

 ${section('🏅 Твое место в лиге',[
  tile('⚽','Рейтинг бомбардиров','№'+rank('goals'),
   `Топ ${topPercent('goals')}% игроков`),
  tile('🎯','Рейтинг ассистентов','№'+rank('assists'),
   `Топ ${topPercent('assists')}% игроков`,'#60a5fa'),
  tile('🔥','Рейтинг Г+А','№'+rank('ga'),
   `Топ ${topPercent('ga')}% игроков`,'#c084fc'),
  tile('🏆','Рейтинг по очкам','№'+rank('points'),
   `Топ ${topPercent('points')}% игроков`,'#fbbf24')
 ])}

 ${section('📊 Твой вклад в статистику лиги',[
  tile('⚽','Доля всех голов',fmt(goalShare)+'%',
   `${x.goals} из ${sum(r,'goals')} голов`),
  tile('🎯','Доля всех ассистов',fmt(assistShare)+'%',
   `${x.assists} из ${sum(r,'assists')} ассистов`,'#60a5fa')
 ])}

 ${section('🔥 Лучшие серии',[
  tile('⚽','Игры с голами подряд',goalRun),
  tile('🎯','Игры с ассистами подряд',assistRun,'','#60a5fa'),
  tile('👑','Победы подряд',winRun,'','#fbbf24')
 ])}

 ${section('💎 Твои лучшие моменты',[
  tile('⚡','Самая результативная игра',
   bestGame.goals+bestGame.assists+' Г+А',
   `<a href="#game/${bestGame.game_id}">
    ${date(bestGame.played_at)}
   </a><br>${bestGame.goals} голов · ${bestGame.assists} ассистов`,
   '#c084fc'),
  tile('📅','Лучший месяц',
   monthName(bestMonth.month),
   `${bestMonth.ga} Г+А за ${bestMonth.games} игр`,
   '#60a5fa')
 ])}

 <section>
  <h2>📈 Результативность по месяцам</h2>
  ${bars(months.map(y=>({
   ...y,name:monthName(y.month)
  })),'name','ga')}
 </section>

 <section>
  <h2>🏅 Новые достижения · ${earned.length}</h2>
  ${earned.length?grid(earned.map(y=>
   tile(y.icon,y.tier,y.name,
    `<a href="#game/${y.earnedAt.game_id}">
     ${date(y.earnedAt.played_at)}
    </a>`,
    awardColors[y.tier])
  )):'<p>За выбранный период новых достижений нет.</p>'}
 </section>

 <div style="
  text-align:center;
  padding:48px 24px;
  border-radius:20px;
  background:linear-gradient(135deg,#263b16,#172033);
  margin:30px 0;
 ">
  <p style="letter-spacing:4px;color:#a3e635">
   FOOTBALL WEEKLY WRAPPED
  </p>
  <h2 style="font-size:40px">${esc(x.name)}</h2>
  <p style="font-size:24px">
   ${x.games} игр · ${x.goals} голов · ${x.assists} ассистов
  </p>
  <p style="font-size:24px">
   ${x.wins} побед · ${mvpCount} MVP · ${earned.length} новых наград
  </p>
  <h2 style="color:#a3e635">Увидимся на поле!</h2>
  <p>${esc(period)}</p>
  <button onclick="window.print()">Распечатать итоги / PDF</button>
 </div>

 <p class="muted">
  Рейтинги учитывают всех игроков выбранного периода.
  При равных показателях игроки делят место.
  Серии рассчитаны в пределах выбранного периода.
  Игровой титул определяется автоматически.
 </p>`;
}



const careerSelections=new Map();

function careerSeasonStats(id){
 const history=rows.filter(x=>x.player_id===id).sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||a.game_id-b.game_id
 );

 return group(history,'season').map(a=>{
  const x=stats(a)[0];
  const league=rows.filter(y=>y.season===a[0].season);
  const leagueGames=uniq(league,'game_id');

  const mvp=group(league,'game_id').filter(g=>{
   const sorted=[...g].sort(awardMvpSort);
   return sorted.some(y=>
    y.player_id===id&&awardMvpSort(y,sorted[0])===0
   );
  }).length;

  return {
   ...x,
   season:a[0].season,
   goalAvg:x.goals/x.games,
   assistAvg:x.assists/x.games,
   pointAvg:x.points/x.games,
   attendance:leagueGames?100*x.games/leagueGames:0,
   leagueGames,
   mvp
  };
 });
}

function careerDynamics(id){
 const seasons=careerSeasonStats(id);

 if(!seasons.length)return '';

 let selected=careerSelections.get(id);

 if(!selected||
  !seasons.some(x=>x.season===selected[0])||
  !seasons.some(x=>x.season===selected[1])){
  selected=[
   seasons[Math.max(0,seasons.length-2)].season,
   seasons[seasons.length-1].season
  ];
  careerSelections.set(id,selected);
 }

 const options=value=>seasons.map(x=>`
  <option value="${esc(x.season)}"
   ${x.season===value?'selected':''}>
   ${esc(x.season)}
  </option>
 `).join('');

 const best=(key,label,suffix='',minGames=1)=>{
  const eligible=seasons.filter(x=>
   x.games>=minGames&&Number.isFinite(x[key])
  );

  if(!eligible.length){
   return card(label,'—',`Минимум ${minGames} игр`);
  }

  const value=Math.max(...eligible.map(x=>x[key]));
  const holders=eligible.filter(x=>x[key]===value);

  return card(
   label,
   fmt(value)+suffix,
   holders.map(x=>esc(x.season)).join('<br>')
  );
 };

 const columns=[
  ['Игры','games'],
  ['Голы','goals'],
  ['Ассисты','assists'],
  ['Г+А','ga'],
  ['Очки','points'],
  ['Победы','wins'],
  ['Победы %','rate','%'],
  ['Г+А / игра','eff'],
  ['MVP','mvp'],
  ['Хет-трики','hat'],
  ['Посещаемость','attendance','%']
 ];

 const table=`
  <div class="tablewrap">
   <table>
    <thead>
     <tr>
      <th>Сезон</th>
      ${columns.map(([label])=>`<th>${label}</th>`).join('')}
     </tr>
    </thead>
    <tbody>
     ${[...seasons].reverse().map(x=>`
      <tr>
       <td><b>${esc(x.season)}</b></td>
       ${columns.map(([label,key,suffix=''])=>`
        <td>${x[key]==null?'—':fmt(x[key])+suffix}</td>
       `).join('')}
      </tr>
     `).join('')}
    </tbody>
   </table>
  </div>`;

 const chart=(title,key,color,suffix='')=>{
  const max=Math.max(1,...seasons.map(x=>x[key]||0));

  return `
   <section>
    <h2>${title}</h2>
    ${seasons.map(x=>`
     <div style="margin:18px 0">
      <div style="display:flex;justify-content:space-between;
       gap:12px;margin-bottom:8px">
       <span>${esc(x.season)}</span>
       <b>${x[key]==null?'—':fmt(x[key])+suffix}</b>
      </div>
      <div class="track">
       <div class="fill" style="
        width:${100*(x[key]||0)/max}%;
        background:${color};
       "></div>
      </div>
     </div>
    `).join('')}
   </section>`;
 };

 return `
 <section>
  <h2>📈 Динамика карьеры</h2>
  <p class="muted">
   ${seasons.length} сезонов · Статистика за всю карьеру,
   независимо от глобального фильтра.
  </p>

  <div class="grid">
   ${best('goals','⚽ Лучший сезон по голам')}
   ${best('assists','🎯 Лучший сезон по ассистам')}
   ${best('eff','🔥 Лучший сезон по Г+А за игру','',5)}
   ${best('wins','🏆 Лучший сезон по победам')}
   ${best('mvp','👑 Лучший сезон по MVP')}
   ${best('attendance','🦾 Лучшая посещаемость','%',5)}
  </div>
 </section>

 <section>
  <h2>📊 История сезонов</h2>
  ${table}
 </section>

 <section>
  <h2>⚖️ Сравнение двух сезонов</h2>

  ${seasons.length<2?
   '<p>Для сравнения необходимо сыграть хотя бы в двух сезонах.</p>':
   `
   <div class="controls">
    <label>Базовый сезон
     <select id="careerSeasonA"
      onchange="updateCareerComparison(${id})">
      ${options(selected[0])}
     </select>
    </label>

    <label>Сравниваемый сезон
     <select id="careerSeasonB"
      onchange="updateCareerComparison(${id})">
      ${options(selected[1])}
     </select>
    </label>
   </div>

   <div id="careerComparison">
    ${careerComparison(seasons,selected[0],selected[1])}
   </div>
   `}
 </section>

 <div class="split">
  ${chart('⚽ Голов за игру','goalAvg','#a3e635')}
  ${chart('🎯 Ассистов за игру','assistAvg','#60a5fa')}
 </div>

 <div class="split">
  ${chart('🔥 Г+А за игру','eff','#c084fc')}
  ${chart('🏆 Процент побед','rate','#fbbf24','%')}
 </div>

 <div class="split">
  ${chart('👑 Награды MVP','mvp','#fbbf24')}
  ${chart('🦾 Посещаемость','attendance','#a3e635','%')}
 </div>

 <p class="muted">
  Для рекордов средней результативности и посещаемости
  учитываются сезоны с минимум пятью сыгранными играми.
  Текущий сезон может быть незавершенным.
 </p>`;
}

function careerComparison(seasons,first,second){
 const a=seasons.find(x=>x.season===first);
 const b=seasons.find(x=>x.season===second);

 if(!a||!b)return '';
 if(first===second)return '<p>Выбери два разных сезона.</p>';

 const metrics=[
  ['Игры','games'],
  ['Голы','goals'],
  ['Ассисты','assists'],
  ['Г+А','ga'],
  ['Очки','points'],
  ['Победы','wins'],
  ['Вторые места','second'],
  ['Третьи места','loss',true],
  ['Хет-трики','hat'],
  ['MVP','mvp'],
  ['Автоголы','autogoals',true],
  ['Голов за игру','goalAvg'],
  ['Ассистов за игру','assistAvg'],
  ['Г+А за игру','eff'],
  ['Очков за игру','pointAvg'],
  ['Процент побед','rate',false,'%'],
  ['Посещаемость','attendance',false,'%']
 ];

 const change=(v,w,lower,suffix)=>{
  if(!Number.isFinite(v)||!Number.isFinite(w)){
   return {text:'—',color:'inherit'};
  }

  const diff=w-v;

  if(Math.abs(diff)<0.000001){
   return {
    text:suffix==='%'?'0 п. п.':'0%',
    color:'inherit'
   };
  }

  const positive=lower?diff<0:diff>0;
  const color=positive?'#a3e635':'#f87171';

  if(suffix==='%'){
   return {
    text:(diff>0?'+':'')+fmt(diff)+' п. п.',
    color
   };
  }

  if(v===0){
   return {text:'+'+fmt(w)+' (с нуля)',color};
  }

  const percent=100*diff/v;

  return {
   text:(percent>0?'+':'')+fmt(percent)+'%',
   color
  };
 };

 return `
 <div class="tablewrap" style="margin-top:20px">
  <table>
   <thead>
    <tr>
     <th>Показатель</th>
     <th>${esc(first)}</th>
     <th>${esc(second)}</th>
     <th>Динамика</th>
    </tr>
   </thead>
   <tbody>
    ${metrics.map(([label,key,lower=false,suffix=''])=>{
     const v=a[key],w=b[key];
     const delta=change(v,w,lower,suffix);
     const value=n=>Number.isFinite(n)?fmt(n)+suffix:'—';

     return `
      <tr>
       <td>${label}</td>
       <td>${value(v)}</td>
       <td>${value(w)}</td>
       <td style="color:${delta.color};font-weight:bold">
        ${delta.text}
       </td>
      </tr>`;
    }).join('')}
   </tbody>
  </table>
 </div>

 <p class="muted">
  Зеленый — улучшение, красный — ухудшение.
  Для автоголов и третьих мест снижение считается улучшением.
  Изменения долей показаны в процентных пунктах.
  При сравнении сезонов разной продолжительности
  ориентируйся прежде всего на средние показатели.
 </p>`;
}

function updateCareerComparison(id){
 const first=$('careerSeasonA').value;
 const second=$('careerSeasonB').value;

 careerSelections.set(id,[first,second]);

 $('careerComparison').innerHTML=careerComparison(
  careerSeasonStats(id),first,second
 );
}



let formWindow=5;
let formMetric='eff';
let formActive=true;
let formSearch='';

const formMetrics={
 eff:'Г+А за игру',
 goalAvg:'Голов за игру',
 assistAvg:'Ассистов за игру',
 pointAvg:'Очков за игру',
 rate:'Процент побед',
 mvp:'Награды MVP',
 growth:'Динамика результативности'
};

function currentStreak(a,test){
 let n=0;
 for(let i=a.length-1;i>=0;i--){
  if(!test(a[i]))break;
  n++;
 }
 return n;
}

function playerFormData(){
 const ordered=[...rows].sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||
  a.game_id-b.game_id
 );

 const league=group(ordered,'game_id');

 const recentLeague=new Set(
  league.slice(-5).map(a=>a[0].game_id)
 );

 const mvpMap=new Map(league.map(a=>{
  const sorted=[...a].sort(awardMvpSort);
  return [
   a[0].game_id,
   new Set(sorted.filter(x=>
    awardMvpSort(x,sorted[0])===0
   ).map(x=>x.player_id))
  ];
 }));

 return group(ordered,'player_id').map(history=>{
  const recent=history.slice(-formWindow);
  const x=stats(recent)[0];
  const career=stats(history)[0];

  const growth=career.eff>0?
   100*(x.eff-career.eff)/career.eff:null;

  const mvp=recent.filter(y=>
   mvpMap.get(y.game_id)?.has(y.player_id)
  ).length;

  return {
   ...x,
   recent,
   career,
   growth,
   mvp,
   active:history.some(y=>recentLeague.has(y.game_id)),
   goalAvg:x.goals/x.games,
   assistAvg:x.assists/x.games,
   pointAvg:x.points/x.games,
   goalRun:currentStreak(history,y=>y.goals>0),
   assistRun:currentStreak(history,y=>y.assists>0),
   winRun:currentStreak(history,y=>y.points===3),
   lastGame:history[history.length-1].played_at
  };
 });
}

function formBadges(a){
 return `<div style="
  display:flex;
  gap:5px;
  flex-wrap:wrap;
 ">
 ${a.map(y=>{
  const result=({
   3:['В','#a3e635','Победа'],
   1:['2','#fbbf24','Второе место'],
   0:['П','#f87171','Третье место']
  })[y.points]||['?','#94a3b8','Место не определено'];

  const title=esc(
   y.played_at+' · '+result[2]+' · '+
   y.goals+' голов, '+y.assists+' ассистов'
  );

  return `<a href="#game/${y.game_id}"
   onclick="document.getElementById('season').value='all'"
   title="${title}"
   style="
    display:inline-flex;
    align-items:center;
    justify-content:center;
    width:28px;
    height:28px;
    border-radius:7px;
    background:${result[1]}22;
    border:1px solid ${result[1]}66;
    color:${result[1]};
    font-weight:bold;
    text-decoration:none;
   ">${result[0]}</a>`;
 }).join('')}
 </div>`;
}

function formGrowth(x){
 if(x.growth===null)return '—';

 const color=x.growth>0?'#a3e635':
  x.growth<0?'#f87171':'inherit';

 return `<span style="color:${color};font-weight:bold">
  ${x.growth>0?'+':''}${fmt(x.growth)}%
 </span>`;
}

function rankedForm(){
 return playerFormData().filter(x=>
  x.games>=formWindow&&
  (!formActive||x.active)&&
  Number.isFinite(x[formMetric])
 ).sort((a,b)=>
  b[formMetric]-a[formMetric]||
  b.eff-a.eff||
  b.wins-a.wins||
  a.name.localeCompare(b.name)||
  a.player_id-b.player_id
 );
}

function playerFormTable(){
 const ranked=rankedForm().map((x,i)=>({
  ...x,place:i+1
 }));

 const q=formSearch.trim().toLowerCase();

 const visible=ranked.filter(x=>
  !q||
  x.name.toLowerCase().includes(q)||
  String(x.username||'').toLowerCase().includes(q)
 );

 return `
 <p class="muted">
  Показано ${visible.length} из ${ranked.length} игроков
 </p>

 <div class="tablewrap">
  <table>
   <thead>
    <tr>
     <th>Место</th>
     <th>Игрок</th>
     <th>Последние игры</th>
     <th>Голы</th>
     <th>Ассисты</th>
     <th>Г+А</th>
     <th>Г+А / игра</th>
     <th>Очки</th>
     <th>Победы %</th>
     <th>MVP</th>
     <th>Динамика</th>
     <th>Последняя игра</th>
    </tr>
   </thead>
   <tbody>
    ${visible.map(x=>`
     <tr>
      <td>${['🥇','🥈','🥉'][x.place-1]||''} ${x.place}</td>
      <td>
       ${link(x)}
       ${!x.active?'<p class="muted">Неактивен</p>':''}
      </td>
      <td>${formBadges(x.recent)}</td>
      <td>${x.goals}</td>
      <td>${x.assists}</td>
      <td>${x.ga}</td>
      <td style="color:#a3e635;font-weight:bold">
       ${fmt(x.eff)}
      </td>
      <td>${x.points}</td>
      <td>${x.rate===null?'—':fmt(x.rate)+'%'}</td>
      <td>${x.mvp}</td>
      <td>${formGrowth(x)}</td>
      <td>${esc(x.lastGame)}</td>
     </tr>
    `).join('')}
   </tbody>
  </table>
 </div>

 ${visible.length?'':'<p>Нет игроков по выбранным условиям.</p>'}
 `;
}

function playerFormPage(){
 const ranked=rankedForm();

 return `
 <section>
  <h2>🔥 Рейтинг текущей формы</h2>

  <p class="muted">
   Последние ${formWindow} личных игр каждого футболиста.
   Глобальный фильтр сезона не влияет на рейтинг.
  </p>

  <div class="controls">
   <label>Последние игры
    <select id="formWindow"
     onchange="formWindow=+this.value;render()">
     ${[3,5,10].map(n=>`
      <option value="${n}"
       ${n===formWindow?'selected':''}>${n}</option>
     `).join('')}
    </select>
   </label>

   <label>Показатель
    <select id="formMetric"
     onchange="formMetric=this.value;render()">
     ${Object.entries(formMetrics).map(([k,v])=>`
      <option value="${k}"
       ${k===formMetric?'selected':''}>${v}</option>
     `).join('')}
    </select>
   </label>

   <label>
    <input type="checkbox"
     ${formActive?'checked':''}
     onchange="formActive=this.checked;render()">
    Только активные игроки
   </label>

   <input
    placeholder="Имя или Telegram"
    value="${esc(formSearch)}"
    oninput="formSearch=this.value;document.getElementById('formResults').innerHTML=playerFormTable()">
  </div>
 </section>

 <section>
  <h2>🏆 Лидеры текущей формы</h2>

  <div class="grid">
   ${ranked.slice(0,3).map((x,i)=>`
    <div class="card" style="
     padding:24px;
     border-top:3px solid ${['#fbbf24','#94a3b8','#cd7f32'][i]};
    ">
     <p>${['🥇','🥈','🥉'][i]} ${i+1}-е место</p>
     <h2>${link(x)}</h2>
     <strong style="color:#a3e635">
      ${fmt(x[formMetric])}${['rate','growth'].includes(formMetric)?'%':''}
     </strong>
     <p>${formMetrics[formMetric]}</p>
     <p>⚽ ${x.goals} · 🎯 ${x.assists} · 👑 ${x.mvp} MVP</p>
     <p>Динамика: ${formGrowth(x)}</p>
     ${formBadges(x.recent)}
    </div>
   `).join('')||'<p>Недостаточно данных.</p>'}
  </div>
 </section>

 <section>
  <h2>📊 Все игроки</h2>
  <div id="formResults">${playerFormTable()}</div>

  <p class="muted">
   В — победа, 2 — второе место, П — третье место.
   Результаты расположены от старых к новым.
   Нажатие открывает страницу игры.
  </p>

  <p class="muted">
   Активным считается игрок, участвовавший хотя бы
   в одном из пяти последних игровых дней лиги.
   Динамика — изменение среднего Г+А за игру
   относительно всей карьеры.
   Для участия в рейтинге необходимо сыграть
   не менее ${formWindow} игр.
  </p>
 </section>`;
}

function profileCurrentForm(id){
 const x=playerFormData().find(y=>y.player_id===id);
 if(!x)return '';

 return `
 <section>
  <h2>🔥 Текущая форма</h2>
  <p class="muted">
   Последние ${x.games} личных игр ·
   Независимо от выбранного сезона
  </p>

  ${formBadges(x.recent)}

  <div class="grid" style="margin-top:20px">
   ${card('Голы',x.goals)}
   ${card('Ассисты',x.assists)}
   ${card('Г+А за игру',fmt(x.eff))}
   ${card('Г+А за игру за карьеру',fmt(x.career.eff))}
   ${card('Награды MVP',x.mvp)}
   ${card('Процент побед',x.rate===null?'—':fmt(x.rate)+'%')}

   <div class="card">
    <p>Динамика результативности</p>
    <strong>${formGrowth(x)}</strong>
    <p>Относительно всей карьеры</p>
   </div>

   ${card('Статус',x.active?'Активен':'Неактивен',
    'Последняя игра: '+esc(x.lastGame))}
  </div>

  <h3 style="margin-top:24px">Текущие серии</h3>

  <div class="grid">
   ${card('⚽ Игры с голами подряд',x.goalRun)}
   ${card('🎯 Игры с ассистами подряд',x.assistRun)}
   ${card('🏆 Победы подряд',x.winRun)}
  </div>

  <p><a href="#form">Перейти к рейтингу формы →</a></p>
 </section>`;
}

function homeFormLeaders(){
 const top=playerFormData().filter(x=>
  x.active&&x.games>=formWindow
 ).sort((a,b)=>
  b.eff-a.eff||b.wins-a.wins||
  a.name.localeCompare(b.name)
 ).slice(0,3);

 if(!top.length)return '';

 return `
 <section>
  <h2>🔥 Игроки в лучшей форме</h2>
  <p class="muted">
   По Г+А за последние ${formWindow} личных игр
  </p>

  <div class="grid">
   ${top.map((x,i)=>`
    <div class="card" style="
     padding:24px;
     border-top:3px solid #a3e635;
    ">
     <p>${['🥇','🥈','🥉'][i]}</p>
     <h3>${link(x)}</h3>
     <strong>${fmt(x.eff)}</strong>
     <p>Г+А за игру</p>
     <p>⚽ ${x.goals} · 🎯 ${x.assists}</p>
     <p>Динамика: ${formGrowth(x)}</p>
     ${formBadges(x.recent)}
    </div>
   `).join('')}
  </div>

  <p><a href="#form">Полный рейтинг формы →</a></p>
 </section>`;
}



let eventCategory='all';
let eventLimit=30;
let eventSearch='';
let eventCache=null;

const eventCategories={
 all:'Все события',
 mvp:'MVP',
 records:'Рекорды',
 milestones:'Юбилеи',
 streaks:'Серии',
 achievements:'Достижения',
 debut:'Дебюты и возвращения',
 matches:'Игровые события'
};

const eventColors={
 mvp:'#fbbf24',
 records:'#c084fc',
 milestones:'#60a5fa',
 streaks:'#a3e635',
 achievements:'#c084fc',
 debut:'#60a5fa',
 matches:'#a3e635'
};

function buildLeagueEvents(){
 if(eventCache&&eventCache.source===rows){
  return eventCache.events;
 }

 const ordered=[...rows].sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||
  a.game_id-b.game_id
 );

 const games=group(ordered,'game_id');
 const events=[];
 const history=new Map();

 const leagueRecords={
  goals:0,
  assists:0,
  ga:0,
  totalGoals:0
 };

 function add(x,category,icon,title,description,priority=1){
  events.push({
   game_id:x.game_id,
   played_at:x.played_at,
   season:x.season,
   player_id:x.player_id??null,
   playerName:x.name||'',
   username:x.username||'',
   category,
   icon,
   title,
   description,
   priority
  });
 }

 function crossed(before,after,thresholds){
  return thresholds.filter(n=>before<n&&after>=n);
 }

 const milestones=[
  25,50,75,100,150,200,250,300,350,
  400,450,500,600,700,800,900,1000
 ];

 for(const game of games){
  const sorted=[...game].sort(awardMvpSort);

  const mvps=sorted.filter(x=>
   awardMvpSort(x,sorted[0])===0
  );

  for(const x of mvps){
   add(
    x,'mvp','👑',
    'MVP игрового дня',
    `${link(x)} — ${awardMvpScore(x)} баллов MVP. `+
    `${x.goals} голов, ${x.assists} ассистов.`,
    8
   );
  }

  const gameGoals=sum(game,'goals');

  if(leagueRecords.totalGoals>0&&
   gameGoals>leagueRecords.totalGoals){
   add(
    {...game[0],player_id:null,name:'',username:''},
    'records','🌍',
    'Новый рекорд результативности лиги',
    `${gameGoals} голов за игровой день. `+
    `Предыдущий рекорд — ${leagueRecords.totalGoals}.`,
    10
   );
  }

  leagueRecords.totalGoals=Math.max(
   leagueRecords.totalGoals,gameGoals
  );

  const leagueMetrics=[
   ['goals','голов',x=>x.goals],
   ['assists','ассистов',x=>x.assists],
   ['ga','Г+А',x=>x.goals+x.assists]
  ];

  for(const [key,label,get] of leagueMetrics){
   const best=Math.max(...game.map(get));

   if(leagueRecords[key]>0&&best>leagueRecords[key]){
    for(const x of game.filter(y=>get(y)===best)){
     add(
      x,'records','🌍',
      'Новый рекорд лиги',
      `${link(x)} — ${best} ${label} за игру. `+
      `Предыдущий рекорд — ${leagueRecords[key]}.`,
      10
     );
    }
   }

   leagueRecords[key]=Math.max(leagueRecords[key],best);
  }

  for(const x of game){
   let h=history.get(x.player_id);

   if(!h){
    h={
     games:0,goals:0,assists:0,wins:0,
     maxGoals:0,maxAssists:0,maxGA:0,
     goalRun:0,assistRun:0,winRun:0,
     lastDate:null
    };

    history.set(x.player_id,h);

    add(
     x,'debut','🚀',
     'Дебют в Football Weekly',
     `${link(x)} сыграл свой первый игровой день.`,
     6
    );
   }

   const old={...h};

   h.games++;
   h.goals+=x.goals||0;
   h.assists+=x.assists||0;
   h.wins+=Number(x.points===3);

   h.goalRun=x.goals>0?h.goalRun+1:0;
   h.assistRun=x.assists>0?h.assistRun+1:0;
   h.winRun=x.points===3?h.winRun+1:0;

   if(old.lastDate){
    const days=Math.round(
     (Date.parse(x.played_at)-
      Date.parse(old.lastDate))/86400000
    );

    if(days>=90){
     add(
      x,'debut','👻',
      'Возвращение на поле',
      `${link(x)} вернулся после перерыва в ${days} дней.`,
      7
     );
    }
   }

   h.lastDate=x.played_at;

   for(const n of crossed(old.goals,h.goals,milestones)){
    add(
     x,'milestones','⚽',
     `${n} голов за карьеру`,
     `${link(x)} преодолел отметку в ${n} голов. `+
     `Всего — ${h.goals}.`,
     n%100===0?9:6
    );
   }

   for(const n of crossed(old.assists,h.assists,milestones)){
    add(
     x,'milestones','🎯',
     `${n} ассистов за карьеру`,
     `${link(x)} преодолел отметку в ${n} ассистов. `+
     `Всего — ${h.assists}.`,
     n%100===0?9:6
    );
   }

   if(h.games%10===0){
    add(
     x,'milestones','🦾',
     `${h.games} игр за карьеру`,
     `${link(x)} провел свой ${h.games}-й игровой день.`,
     h.games%50===0?9:5
    );
   }

   if(h.wins>old.wins&&h.wins%10===0){
    add(
     x,'milestones','🏆',
     `${h.wins} побед за карьеру`,
     `${link(x)} одержал юбилейную победу.`,
     h.wins%50===0?9:6
    );
   }

   const runs=[
    ['goalRun','⚽','игр подряд с голами'],
    ['assistRun','🎯','игр подряд с ассистами'],
    ['winRun','🏆','побед подряд']
   ];

   for(const [key,icon,label] of runs){
    if(h[key]>=5&&h[key]%5===0){
     add(
      x,'streaks',icon,
      `${h[key]} ${label}`,
      `${link(x)} продолжает серию.`,
      h[key]>=10?8:6
     );
    }
   }

   const personalRecords=[
    ['maxGoals',x.goals,'голов','⚽'],
    ['maxAssists',x.assists,'ассистов','🎯'],
    ['maxGA',x.goals+x.assists,'Г+А','💎']
   ];

   for(const [key,value,label,icon] of personalRecords){
    if(old.games>=5&&old[key]>0&&value>old[key]){
     add(
      x,'records',icon,
      'Новый личный рекорд',
      `${link(x)} — ${value} ${label} за игру. `+
      `Предыдущий максимум — ${old[key]}.`,
      5
     );
    }

    h[key]=Math.max(h[key],value);
   }

   if(x.goals>=3){
    add(
     x,'matches','🎩',
     x.goals===3?'Хет-трик':
      x.goals===4?'Покер':
      x.goals===5?'Пента-трик':
      `${x.goals} голов за игру`,
     `${link(x)} забил ${x.goals} голов.`,
     x.goals>=5?7:2
    );
   }
  }
 }

 const awardsData=buildAwardData();

 for(const p of awardsData.players){
  for(const award of p.earned){
   if(!award.earnedAt)continue;

   const x=award.earnedAt;

   add(
    x,'achievements',award.icon,
    `Достижение: ${award.name}`,
    `${link(p)} · ${award.tier}. `+
    esc(award.description),
    award.tier==='Легендарное'?10:
    award.tier==='Эпическое'?8:
    award.tier==='Редкое'?5:3
   );
  }
 }

 events.sort((a,b)=>
  b.played_at.localeCompare(a.played_at)||
  b.game_id-a.game_id||
  b.priority-a.priority||
  a.title.localeCompare(b.title)
 );

 eventCache={source:rows,events};

 return events;
}

function periodEvents(){
 const period=$('season').value;

 return buildLeagueEvents().filter(x=>
  period==='all'||
  x.season===period||
  x.played_at.slice(0,4)===period
 );
}

function eventDate(date){
 return new Date(date+'T12:00:00').toLocaleDateString(
  'ru-RU',{
   day:'numeric',
   month:'long',
   year:'numeric'
  }
 );
}

function eventCard(x){
 const color=eventColors[x.category]||'#a3e635';

 return `
 <div class="card" style="
  display:flex;
  align-items:flex-start;
  gap:18px;
  padding:20px;
  margin-bottom:12px;
  border-left:3px solid ${color};
 ">
  <div style="
   flex-shrink:0;
   width:48px;
   height:48px;
   display:flex;
   align-items:center;
   justify-content:center;
   border-radius:12px;
   background:${color}18;
   font-size:25px;
  ">${x.icon}</div>

  <div style="flex:1;min-width:0;overflow-wrap:anywhere">
   <div style="
    display:flex;
    justify-content:space-between;
    flex-wrap:wrap;
    gap:8px;
   ">
    <span style="color:${color};font-size:12px">
     ${eventCategories[x.category]}
    </span>

    <a href="#game/${x.game_id}"
     style="font-size:12px"
     onclick="document.getElementById('season').value='all'">
     ${eventDate(x.played_at)}
    </a>
   </div>

   <h3 style="margin:8px 0">
    ${esc(x.title)}
   </h3>

   <p>${x.description}</p>
  </div>
 </div>`;
}

function eventResults(){
 const q=eventSearch.trim().toLowerCase();

 const events=periodEvents().filter(x=>
  (eventCategory==='all'||x.category===eventCategory)&&
  (!q||
   x.playerName.toLowerCase().includes(q)||
   x.username.toLowerCase().includes(q)||
   x.title.toLowerCase().includes(q))
 );

 const visible=events.slice(0,eventLimit);

 let previousDate=null;

 return `
 <p class="muted">
  Показано ${visible.length} из ${events.length} событий
 </p>

 ${visible.map(x=>{
  const heading=previousDate!==x.played_at?
   `<h3 style="margin:28px 0 16px">
    ${eventDate(x.played_at)}
   </h3>`:'';

  previousDate=x.played_at;

  return heading+eventCard(x);
 }).join('')||'<p>Нет событий по выбранным условиям.</p>'}

 ${events.length>eventLimit?`
  <div style="text-align:center;margin:24px 0">
   <button onclick="
    eventLimit+=30;
    document.getElementById('eventResults').innerHTML=eventResults()
   ">Показать еще 30 событий ↓</button>
  </div>
 `:''}
 `;
}

function leagueEventsPage(){
 const events=periodEvents();

 return `
 <section>
  <h2>📰 События Football Weekly</h2>

  <p class="muted">
   Хроника лиги. Все события формируются автоматически
   на основе игровой статистики.
  </p>

  <div class="grid">
   ${card('Всего событий',events.length)}
   ${card('Новые достижения',
    events.filter(x=>x.category==='achievements').length)}
   ${card('Рекорды',
    events.filter(x=>x.category==='records').length)}
   ${card('Юбилеи',
    events.filter(x=>x.category==='milestones').length)}
  </div>
 </section>

 <section>
  <div class="controls">
   <label>Категория
    <select onchange="
     eventCategory=this.value;
     eventLimit=30;
     document.getElementById('eventResults').innerHTML=eventResults()
    ">
     ${Object.entries(eventCategories).map(([k,v])=>`
      <option value="${k}"
       ${eventCategory===k?'selected':''}>
       ${v}
      </option>
     `).join('')}
    </select>
   </label>

   <input
    placeholder="Игрок или событие"
    value="${esc(eventSearch)}"
    oninput="
     eventSearch=this.value;
     eventLimit=30;
     document.getElementById('eventResults').innerHTML=eventResults()
    ">
  </div>

  <div id="eventResults">${eventResults()}</div>
 </section>`;
}

function homeLeagueEvents(){
 const events=periodEvents().filter(x=>x.priority>=5);

 const latest=events.slice(0,8);

 if(!latest.length)return '';

 return `
 <section>
  <div style="
   display:flex;
   align-items:center;
   justify-content:space-between;
   flex-wrap:wrap;
   gap:12px;
   margin-bottom:20px;
  ">
   <h2>📰 Последние события</h2>
   <a href="#events">Все события →</a>
  </div>

  ${latest.map(eventCard).join('')}
 </section>`;
}



let selectedAwardSeason=null;
let selectedNomination='all';
let seasonAwardsCache=null;

const seasonNominations=[
 ['goals','⚽','Золотая бутса','Больше всего голов'],
 ['assists','🎯','Золотой пас','Больше всего ассистов'],
 ['mvp','👑','Золотой мяч','Больше всего наград MVP'],
 ['ga','💎','Король атаки','Больше всего Г+А'],
 ['wins','🏆','Машина побед','Больше всего побед'],
 ['points','🥇','Король таблицы','Больше всего очков'],
 ['games','🦾','Железный человек','Больше всего игр'],
 ['hat','🎩','Маг сезона','Больше всего хет-триков'],
 ['goalAvg','⚡','Снайпер сезона','Голов за игру',5],
 ['assistAvg','🧠','Архитектор атак','Ассистов за игру',5],
 ['eff','🔥','Самый эффективный','Г+А за игру',5],
 ['rate','🛡️','Победитель','Процент побед',5],
 ['rookie','🚀','Открытие сезона','Лучший дебютант',5],
 ['growth','📈','Прорыв сезона','Рост Г+А за игру',5],
 ['performance','☄️','Перформанс сезона','Г+А за один игровой день']
];

function calendarSeason(){
 const parts=new Intl.DateTimeFormat('en-CA',{
  timeZone:'Europe/Budapest',
  year:'numeric',
  month:'numeric'
 }).formatToParts(new Date());

 const year=+parts.find(x=>x.type==='year').value;
 const month=+parts.find(x=>x.type==='month').value;

 return {
  year:month===12?year+1:year,
  index:month===12||month<=2?0:
   month<=5?1:month<=8?2:3
 };
}

function seasonFinished(a){
 const date=new Date(
  a[0].played_at+'T12:00:00Z'
 );

 const month=date.getUTCMonth()+1;
 const year=date.getUTCFullYear();

 const index=month===12||month<=2?0:
  month<=5?1:month<=8?2:3;

 const seasonYear=month===12?year+1:year;
 const current=calendarSeason();

 return seasonYear*4+index<
  current.year*4+current.index;
}

function buildSeasonAwards(){
 if(seasonAwardsCache&&seasonAwardsCache.source===rows){
  return seasonAwardsCache.seasons;
 }

 const ordered=[...rows].sort((a,b)=>
  a.played_at.localeCompare(b.played_at)||
  a.game_id-b.game_id
 );

 const firstSeason=new Map();

 for(const x of ordered){
  if(!firstSeason.has(x.player_id)){
   firstSeason.set(x.player_id,x.season);
  }
 }

 const groups=group(ordered,'season');
 const previousStats=new Map();
 const result=[];

 for(const seasonRows of groups){
  const season=seasonRows[0].season;
  const games=group(seasonRows,'game_id');
  const finished=seasonFinished(seasonRows);

  const mvpCounts=new Map();

  for(const g of games){
   const sorted=[...g].sort(awardMvpSort);

   for(const x of sorted.filter(y=>
    awardMvpSort(y,sorted[0])===0
   )){
    mvpCounts.set(
     x.player_id,
     (mvpCounts.get(x.player_id)||0)+1
    );
   }
  }

  const players=stats(seasonRows).map(x=>{
   const history=seasonRows.filter(y=>
    y.player_id===x.player_id
   );

   const bestGame=[...history].sort((a,b)=>
    (b.goals+b.assists)-(a.goals+a.assists)||
    b.goals-a.goals||
    b.assists-a.assists
   )[0];

   const prev=previousStats.get(x.player_id);

   const growth=prev&&prev.games>=5&&prev.eff>0?
    100*(x.eff-prev.eff)/prev.eff:null;

   return {
    ...x,
    goalAvg:x.goals/x.games,
    assistAvg:x.assists/x.games,
    mvp:mvpCounts.get(x.player_id)||0,
    rookie:firstSeason.get(x.player_id)===season?
     x.eff:null,
    growth,
    previousEff:prev?prev.eff:null,
    performance:bestGame.goals+bestGame.assists,
    performanceGame:bestGame.game_id,
    performanceDate:bestGame.played_at
   };
  });

  const nominations=seasonNominations.map(def=>{
   const [key,icon,name,description,minGames=1]=def;

   const eligible=players.filter(x=>
    x.games>=minGames&&
    Number.isFinite(x[key])&&
    x[key]>0&&
    (key!=='rate'||x.games-x.unknown>=minGames)
   ).sort((a,b)=>
    b[key]-a[key]||
    a.name.localeCompare(b.name)||
    a.player_id-b.player_id
   );

   let lastValue=null;
   let place=0;

   const ranked=eligible.map((x,i)=>{
    if(lastValue===null||
     Math.abs(x[key]-lastValue)>0.00000001){
     place=i+1;
     lastValue=x[key];
    }

    return {...x,place,value:x[key]};
   });

   return {
    key,icon,name,description,minGames,
    winners:ranked.filter(x=>x.place===1),
    podium:ranked.filter(x=>x.place<=3)
   };
  });

  result.push({
   season,
   finished,
   games:games.length,
   players:players.length,
   nominations
  });

  // Сравниваем только с непосредственно
  // предыдущим сезоном лиги.
  previousStats.clear();

  for(const x of players){
   previousStats.set(x.player_id,x);
  }
 }

 seasonAwardsCache={source:rows,seasons:result};

 return result;
}

function seasonAwardValue(key,value){
 return fmt(value)+(
  ['rate','growth'].includes(key)?'%':''
 );
}

function seasonAwardLink(x){
 return `<a href="#player/${x.player_id}"
  onclick="document.getElementById('season').value='all'">
  ${esc(x.name)}
 </a>`;
}

function seasonAwardCard(n,finished){
 const colors=['#fbbf24','#94a3b8','#cd7f32'];

 return `
 <div class="card" style="
  padding:26px;
  min-width:0;
  border-top:3px solid #fbbf24;
  overflow-wrap:anywhere;
 ">
  <div style="font-size:38px">${n.icon}</div>

  <h3 style="margin:16px 0 8px">
   ${n.name}
  </h3>

  <p>${n.description}</p>

  ${n.minGames>1?`
   <p class="muted">
    Минимум ${n.minGames} игр
   </p>
  `:''}

  ${n.winners.length?`
   <div style="
    background:#fbbf2410;
    border:1px solid #fbbf2433;
    border-radius:12px;
    padding:20px;
    margin:20px 0;
   ">
    <p style="color:#fbbf24">
     ${finished?'🏆 Победитель':'👑 Текущий лидер'}
    </p>

    <h2>
     ${n.winners.map(seasonAwardLink).join('<br>')}
    </h2>

    <div style="
     font-size:38px;
     font-weight:800;
     color:#fbbf24;
     margin:12px 0;
    ">
     ${seasonAwardValue(n.key,n.winners[0].value)}
    </div>

    ${n.key==='performance'?
     n.winners.map(x=>`
      <p>
       ${esc(x.name)}:
       <a href="#game/${x.performanceGame}"
        onclick="document.getElementById('season').value='all'">
        ${esc(x.performanceDate)}
       </a>
      </p>
     `).join(''):''}

    ${n.key==='growth'?
     n.winners.map(x=>`
      <p>
       ${esc(x.name)}:
       ${fmt(x.previousEff)} → ${fmt(x.eff)} Г+А / игра
      </p>
     `).join(''):''}
   </div>

   ${n.podium.filter(x=>x.place>1).map(x=>`
    <div style="
     display:flex;
     justify-content:space-between;
     align-items:center;
     gap:12px;
     padding:12px 0;
     border-bottom:1px solid #ffffff12;
    ">
     <span>
      ${x.place===2?'🥈':'🥉'}
      ${seasonAwardLink(x)}
     </span>

     <b style="color:${colors[x.place-1]}">
      ${seasonAwardValue(n.key,x.value)}
     </b>
    </div>
   `).join('')}
  `:`
   <p style="padding:20px 0">
    Пока нет подходящих кандидатов.
   </p>
  `}
 </div>`;
}

function seasonAwardRanking(){
 const ranking=new Map();

 for(const season of buildSeasonAwards()){
  if(!season.finished)continue;

  for(const n of season.nominations){
   for(const x of n.winners){
    if(!ranking.has(x.player_id)){
     ranking.set(x.player_id,{
      ...x,
      total:0,
      trophies:{},
      seasons:new Set()
     });
    }

    const p=ranking.get(x.player_id);

    p.total++;
    p.trophies[n.key]=(p.trophies[n.key]||0)+1;
    p.seasons.add(season.season);
   }
  }
 }

 return [...ranking.values()].sort((a,b)=>
  b.total-a.total||
  b.seasons.size-a.seasons.size||
  a.name.localeCompare(b.name)
 );
}

function seasonAwardsHistory(){
 const seasons=buildSeasonAwards();

 const nominations=seasonNominations.filter(n=>
  selectedNomination==='all'||
  n[0]===selectedNomination
 );

 return `
 <div class="tablewrap">
  <table>
   <thead>
    <tr>
     <th>Сезон</th>
     <th>Награда</th>
     <th>Обладатель</th>
     <th>Результат</th>
    </tr>
   </thead>

   <tbody>
    ${[...seasons].reverse().filter(s=>
     s.finished
    ).map(s=>
     nominations.map(def=>{
      const n=s.nominations.find(x=>x.key===def[0]);

      if(!n||!n.winners.length)return '';

      return `
       <tr>
        <td>${esc(s.season)}</td>
        <td>${n.icon} ${n.name}</td>
        <td>
         ${n.winners.map(seasonAwardLink).join('<br>')}
        </td>
        <td>
         ${seasonAwardValue(n.key,n.winners[0].value)}
        </td>
       </tr>`;
     }).join('')
    ).join('')}
   </tbody>
  </table>
 </div>`;
}

function seasonAwardsPage(){
 const seasons=buildSeasonAwards();

 if(!seasons.length)return '<p>Нет данных.</p>';

 if(!seasons.some(x=>x.season===selectedAwardSeason)){
  selectedAwardSeason=seasons[seasons.length-1].season;
 }

 const s=seasons.find(x=>
  x.season===selectedAwardSeason
 );

 const ranking=seasonAwardRanking();

 return `
 <section>
  <div style="
   padding:36px;
   border-radius:20px;
   background:linear-gradient(135deg,#392d14,#171c24);
   border:1px solid #fbbf2444;
   margin-bottom:24px;
  ">
   <p style="color:#fbbf24;letter-spacing:4px">
    FOOTBALL WEEKLY AWARDS
   </p>

   <h2 style="font-size:clamp(30px,5vw,56px)">
    🏆 Награды сезона
   </h2>

   <p>
    Лучшие футболисты в 15 номинациях.
   </p>
  </div>

  <div class="controls">
   <label>Сезон
    <select onchange="
     selectedAwardSeason=this.value;
     render()
    ">
     ${[...seasons].reverse().map(x=>`
      <option value="${esc(x.season)}"
       ${x.season===selectedAwardSeason?'selected':''}>
       ${esc(x.season)}
       ${x.finished?'':' · Предварительно'}
      </option>
     `).join('')}
    </select>
   </label>
  </div>

  <div class="grid" style="margin-top:20px">
   ${card('Сезон',s.season)}
   ${card('Игровые дни',s.games)}
   ${card('Игроки',s.players)}
   ${card('Статус',s.finished?'Завершен':'Текущий')}
  </div>

  ${!s.finished?`
   <p style="color:#fbbf24;margin-top:20px">
    ⚠️ Это предварительные результаты.
    Награды будут присуждены после завершения сезона.
   </p>
  `:''}
 </section>

 <section>
  <h2>🏅 Номинации</h2>

  <div style="
   display:grid;
   grid-template-columns:
    repeat(auto-fit,minmax(min(100%,290px),1fr));
   gap:24px;
   margin:24px 0;
  ">
   ${s.nominations.map(n=>
    seasonAwardCard(n,s.finished)
   ).join('')}
  </div>
 </section>

 <section>
  <h2>👑 Самые титулованные игроки</h2>

  <p class="muted">
   Учитываются только награды завершенных сезонов.
  </p>

  <div class="tablewrap">
   <table>
    <thead>
     <tr>
      <th>Место</th>
      <th>Игрок</th>
      <th>Награды</th>
      <th>Титульные сезоны</th>
      <th>Коллекция</th>
     </tr>
    </thead>

    <tbody>
     ${ranking.map((x,i)=>`
      <tr>
       <td>${['🥇','🥈','🥉'][i]||''} ${i+1}</td>
       <td>${seasonAwardLink(x)}</td>
       <td style="color:#fbbf24;font-weight:bold">
        ${x.total}
       </td>
       <td>${x.seasons.size}</td>
       <td>
        ${seasonNominations.filter(n=>
         x.trophies[n[0]]
        ).map(n=>`
         <span title="${esc(n[2])}"
          style="white-space:nowrap;margin-right:8px">
          ${n[1]} ×${x.trophies[n[0]]}
         </span>
        `).join('')}
       </td>
      </tr>
     `).join('')}
    </tbody>
   </table>
  </div>
 </section>

 <section>
  <h2>📜 История наград</h2>

  <div class="controls">
   <label>Номинация
    <select onchange="
     selectedNomination=this.value;
     document.getElementById('awardHistory').innerHTML=
      seasonAwardsHistory()
    ">
     <option value="all">Все номинации</option>
     ${seasonNominations.map(n=>`
      <option value="${n[0]}"
       ${selectedNomination===n[0]?'selected':''}>
       ${n[1]} ${n[2]}
      </option>
     `).join('')}
    </select>
   </label>
  </div>

  <div id="awardHistory" style="margin-top:20px">
   ${seasonAwardsHistory()}
  </div>
 </section>

 <p class="muted">
  При равенстве показателей награда присуждается
  всем лидерам. Нулевые результаты не награждаются.
  Дебютантом считается игрок в своем первом сезоне.
  Для прорыва сезона необходимо сыграть минимум
  пять игр в каждом из двух соседних сезонов.
 </p>`;
}

function profileSeasonAwards(id){
 const trophies=[];
 const provisional=[];

 for(const s of buildSeasonAwards()){
  for(const n of s.nominations){
   const winner=n.winners.find(x=>x.player_id===id);

   if(!winner)continue;

   const item={
    ...n,
    season:s.season,
    value:winner.value
   };

   if(s.finished){
    trophies.push(item);
   }else{
    provisional.push(item);
   }
  }
 }

 const tile=x=>`
  <div class="card" style="
   padding:22px;
   border-top:3px solid #fbbf24;
  ">
   <div style="font-size:32px">${x.icon}</div>
   <h3>${x.name}</h3>
   <p>${esc(x.season)}</p>
   <strong style="color:#fbbf24">
    ${seasonAwardValue(x.key,x.value)}
   </strong>
  </div>`;

 return `
 <section>
  <h2>🏆 Сезонные награды · ${trophies.length}</h2>

  <p class="muted">
   Коллекция наград за всю карьеру.
  </p>

  ${trophies.length?`
   <div style="
    display:grid;
    grid-template-columns:
     repeat(auto-fit,minmax(min(100%,210px),1fr));
    gap:20px;
    margin:20px 0;
   ">
    ${[...trophies].reverse().map(tile).join('')}
   </div>
  `:'<p>Пока нет сезонных наград.</p>'}

  ${provisional.length?`
   <h3 style="margin-top:24px">
    👑 Лидер текущего сезона
   </h3>

   <p class="muted">
    Предварительные результаты.
   </p>

   <div class="grid">
    ${provisional.map(tile).join('')}
   </div>
  `:''}

  <p>
   <a href="#seasonawards">Все награды сезона →</a>
  </p>
 </section>`;
}



function wrappedExportButtons(){
 return `
 <section style="
  border:1px solid #c5f76b44;
  background:linear-gradient(135deg,#c5f76b10,#171d1a);
 ">
  <h2>📸 Поделись своей статистикой</h2>

  <p class="muted">
   Персональный футбольный постер в формате 1080 × 1440.
   Сохрани его или отправь друзьям.
  </p>

  <div class="controls">
   <button onclick="exportWrapped(false)"
    style="background:#c5f76b;color:#152016;font-weight:700">
    ↓ Скачать PNG
   </button>

   <button onclick="exportWrapped(true)">
    ↗ Поделиться
   </button>
  </div>

  <p id="wrappedExportStatus"
   role="status"
   class="muted"></p>
 </section>`;
}


async function loadWrappedAvatar(id) {
    const url = avatarUrl(id);
    if (!url) return null;

    return new Promise(resolve => {
        const img = new Image();

        const timeout = setTimeout(
            () => resolve(null), 5000
        );

        img.onload = () => {
            clearTimeout(timeout);
            resolve(img);
        };

        img.onerror = () => {
            clearTimeout(timeout);
            resolve(null);
        };

        img.src = url;
    });
}

function drawWrappedAvatar(ctx,img,x,y,radius) {
    const size = Math.min(
        img.naturalWidth,
        img.naturalHeight
    );

    if (!size) return;

    const sx = (img.naturalWidth-size)/2;
    const sy = (img.naturalHeight-size)/2;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.clip();

    ctx.drawImage(
        img,
        sx,sy,size,size,
        x-radius,y-radius,
        radius*2,radius*2
    );

    ctx.restore();
}


async function createWrappedImage(){
 const period=$('season').value;

 const r=rows.filter(x=>
  period==='all'||
  x.season===period||
  x.played_at.slice(0,4)===period
 );

 const players=stats(r);
 const x=players.find(y=>y.player_id===wrappedPlayer);

 if(!x)throw new Error('Игрок не найден');

 const a=r.filter(y=>y.player_id===x.player_id)
  .sort((a,b)=>
   a.played_at.localeCompare(b.played_at)||
   a.game_id-b.game_id
  );

 const rank=1+players.filter(y=>y.ga>x.ga).length;

 const mvp=group(r,'game_id').filter(g=>{
  const sorted=[...g].sort(awardMvpSort);

  return sorted.some(y=>
   y.player_id===x.player_id&&
   awardMvpSort(y,sorted[0])===0
  );
 }).length;

 const best=[...a].sort((a,b)=>
  (b.goals+b.assists)-(a.goals+a.assists)||
  b.goals-a.goals||
  b.assists-a.assists
 )[0];

 const goalRun=streak(a,y=>y.goals>0);

 const canvas=document.createElement('canvas');

 canvas.width=1080;
 canvas.height=1440;

 const ctx=canvas.getContext('2d');

 if(!ctx)throw new Error('Canvas недоступен');

 const W=1080,H=1440;
 const accent='#c5f76b';
 const white='#f4f7f4';
 const muted='#9baaa1';

 function rounded(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
 }

 function box(x,y,w,h,r,fill,stroke=null){
  rounded(x,y,w,h,r);
  ctx.fillStyle=fill;
  ctx.fill();

  if(stroke){
   ctx.strokeStyle=stroke;
   ctx.lineWidth=2;
   ctx.stroke();
  }
 }

 function text(value,x,y,size,color=white,
  weight=600,align='left',maxWidth=null){

  ctx.font=`${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle=color;
  ctx.textAlign=align;
  ctx.textBaseline='alphabetic';

  if(maxWidth){
   while(ctx.measureText(String(value)).width>maxWidth&&size>14){
    size--;
    ctx.font=`${weight} ${size}px system-ui, sans-serif`;
   }
  }

  ctx.fillText(String(value),x,y);
 }

 // Основной фон

 const bg=ctx.createLinearGradient(0,0,W,H);

 bg.addColorStop(0,'#253b27');
 bg.addColorStop(.45,'#131d18');
 bg.addColorStop(1,'#0b100e');

 ctx.fillStyle=bg;
 ctx.fillRect(0,0,W,H);

 // Декоративная разметка футбольного поля

 ctx.save();
 ctx.strokeStyle='#c5f76b13';
 ctx.lineWidth=3;

 ctx.strokeRect(36,36,W-72,H-72);

 ctx.beginPath();
 ctx.moveTo(36,720);
 ctx.lineTo(W-36,720);
 ctx.stroke();

 ctx.beginPath();
 ctx.arc(540,720,180,0,Math.PI*2);
 ctx.stroke();

 ctx.strokeRect(300,36,480,160);
 ctx.strokeRect(300,H-196,480,160);

 ctx.restore();

 // Декоративное свечение

 const glow=ctx.createRadialGradient(
  900,250,0,900,250,550
 );

 glow.addColorStop(0,'#c5f76b20');
 glow.addColorStop(1,'#c5f76b00');

 ctx.fillStyle=glow;
 ctx.fillRect(0,0,W,H);

 // Логотип

 box(64,64,92,92,22,accent);

 text('FW',110,124,36,'#152016',900,'center');

 text('FOOTBALL WEEKLY',180,104,30,white,800);
 text('BUDAPEST / STATS CENTER',180,139,19,muted,600);

 text('WRAPPED',1016,112,25,accent,800,'right');


 // Аватар

 const avatarImage = await loadWrappedAvatar(x.player_id);

 const [avatarBg,avatarFg] = avatarColors[
    Math.abs(Number(x.player_id)||0) % avatarColors.length
 ];

 ctx.beginPath();
 ctx.arc(540,255,68,0,Math.PI*2);
 ctx.fillStyle=avatarBg;
 ctx.fill();

 if (avatarImage) {
    drawWrappedAvatar(ctx,avatarImage,540,255,68);
 } else {
    text(
        playerInitials(x.name),
        540,274,52,avatarFg,800,'center'
    );
 }

 ctx.beginPath();
 ctx.arc(540,255,68,0,Math.PI*2);
 ctx.strokeStyle=accent;
 ctx.lineWidth=3;
 ctx.stroke();

 // Имя и период

 text(x.name,540,386,58,white,800,'center',940);

 text(
  period==='all'?'ЗА ВСЮ КАРЬЕРУ':period.toUpperCase(),
  540,433,25,muted,700,'center',900
 );

 // Главный показатель

 text(fmt(x.ga),540,612,160,accent,900,'center',920);

 text('ГОЛЫ + АССИСТЫ',540,664,30,white,700,'center');

 box(340,692,400,58,29,'#c5f76b15','#c5f76b44');

 text(
  `№ ${rank} В РЕЙТИНГЕ Г+А`,
  540,729,24,accent,800,'center',360
 );

 // Карточки статистики

 const metrics=[
  ['ИГРЫ',x.games],
  ['ГОЛЫ',x.goals],
  ['АССИСТЫ',x.assists],
  ['ПОБЕДЫ',x.wins],
  ['MVP',mvp],
  ['ХЕТ-ТРИКИ',x.hat]
 ];

 const gap=18;
 const cardW=(952-gap*2)/3;
 const cardH=130;

 metrics.forEach(([label,value],i)=>{
  const col=i%3;
  const row=Math.floor(i/3);

  const bx=64+col*(cardW+gap);
  const by=784+row*(cardH+gap);

  box(bx,by,cardW,cardH,22,'#1c2922','#ffffff16');

  text(label,bx+22,by+37,20,muted,700);
  text(fmt(value),bx+22,by+103,54,white,800);
 });

 // Дополнительная статистика

 const extra=[
  ['Г+А ЗА ИГРУ',fmt(x.eff)],
  ['ПРОЦЕНТ ПОБЕД',
   x.rate===null?'—':fmt(x.rate)+'%'],
  ['ГОЛЕВАЯ СЕРИЯ',goalRun+' игр']
 ];

 extra.forEach(([label,value],i)=>{
  const bx=64+i*(cardW+gap);

  text(label,bx+cardW/2,1109,18,muted,700,
   'center',cardW-10);

  text(value,bx+cardW/2,1159,36,accent,800,
   'center',cardW-10);
 });

 // Лучший игровой день

 box(64,1195,952,125,24,'#c5f76b10','#c5f76b44');

 text('ЛУЧШИЙ ИГРОВОЙ ДЕНЬ',
  90,1232,20,accent,700);

 text(
  new Date(best.played_at+'T12:00:00')
   .toLocaleDateString('ru-RU',{
    day:'numeric',month:'long',year:'numeric'
   }),
  90,1284,30,white,700,'left',560
 );

 text(
  `${best.goals} + ${best.assists}`,
  990,1278,48,accent,900,'right',300
 );

 // Подпись

 text('FOOTBALL WEEKLY',64,1382,24,white,800);
 text('EVERY GAME COUNTS',1016,1382,20,muted,700,'right');

 return {
  canvas,
  filename:(
   'football-wrapped-'+x.name+'-'+period
  ).replace(/[^\p{L}\p{N}._-]+/gu,'-')+'.png'
 };
}

async function exportWrapped(share=false){
 const status=$('wrappedExportStatus');

 if(status)status.textContent='Создаем карточку…';

 try{
  const {canvas,filename}=await createWrappedImage();

  const blob=await new Promise((resolve,reject)=>{
   canvas.toBlob(b=>{
    if(b)resolve(b);
    else reject(new Error('Не удалось создать PNG'));
   },'image/png');
  });

  const file=new File([blob],filename,{
   type:'image/png'
  });

  if(share&&navigator.share&&navigator.canShare&&
   navigator.canShare({files:[file]})){

   await navigator.share({
    files:[file],
    title:'Football Weekly Wrapped'
   });

   if(status)status.textContent='Готово!';
   return;
  }

  const url=URL.createObjectURL(blob);

  const a=document.createElement('a');
  a.href=url;
  a.download=filename;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(()=>URL.revokeObjectURL(url),30000);

  if(status)status.textContent=share?
   'Прямая отправка недоступна. PNG сохранен для отправки вручную.':
   'PNG-карточка готова!';

 }catch(e){
  if(e.name==='AbortError'){
   if(status)status.textContent='';
   return;
  }

  if(status)status.textContent=
   'Не удалось экспортировать карточку: '+e.message;

  console.error(e);
 }
}



let registrationMin = 5;
let registrationMetric = 'avg';
let registrationGame = null;

function registrationData(r) {
    const result = [];

    for (const match of group(r, 'game_id')) {
        // Старые даты содержат восстановленные timestamps.
        if (match[0].played_at < '2025-12-16') continue;

        const queue = match.filter(x => {
            if (!x.joined_at) return false;

            const name = x.name.trim().toLowerCase();
            if (name === 'павел федотов' ||
                name === 'pavel fedotov') return false;

            const t = Date.parse(x.joined_at);
            if (!Number.isFinite(t)) return false;

            const day = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Europe/Budapest',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).formatToParts(new Date(t));

            const part = type =>
                day.find(p => p.type === type).value;

            const localDate =
                `${part('year')}-${part('month')}-${part('day')}`;

            const daysBefore =
                (Date.parse(x.played_at) - Date.parse(localDate))
                / 86400000;

            return daysBefore >= 0 && daysBefore <= 3;
        }).sort((a,b) =>
            Date.parse(a.joined_at) - Date.parse(b.joined_at) ||
            a.player_id - b.player_id
        );

        if (queue.length < 3) continue;

        const times = queue.map(x => Date.parse(x.joined_at));

        // Исключаем игры с одинаковыми массовыми timestamps.
        if (new Set(times).size < times.length / 2) continue;

        const first = times[0];

        queue.forEach((x,i) => {
            const position = times.indexOf(times[i]) + 1;

            result.push({
                ...x,
                position,
                delay: (times[i] - first) / 1000,
                queueSize: queue.length
            });
        });
    }

    return result;
}


function registrationMedian(values) {
    const a = [...values].sort((a,b)=>a-b);
    if (!a.length) return null;
    const mid = Math.floor(a.length/2);
    return a.length%2
        ? a[mid]
        : (a[mid-1]+a[mid])/2;
}

function registrationStats(data) {
    return group(data,'player_id').map(a => {
        const n = a.length;
        const positions = a.map(x=>x.position);
        const delays = a.map(x=>x.delay);
        const positiveDelays = a
            .filter(x=>x.position>1)
            .map(x=>x.delay);

        const top3 = a.filter(x=>x.position<=3).length;
        const top5 = a.filter(x=>x.position<=5).length;

        return {
            ...a[0],
            count:n,
            avg:sum(a,'position')/n,
            median:registrationMedian(positions),
            first:a.filter(x=>x.position===1).length,
            top3,
            top5,
            top3Rate:100*top3/n,
            top5Rate:100*top5/n,
            delayAvg:sum(a,'delay')/n,
            delayMedian:registrationMedian(delays),
            delayBest:positiveDelays.length
                ? Math.min(...positiveDelays)
                : null
        };
    });
}

function registrationValue(key,value) {
    if (value===null || value===undefined) return '—';
    if (key.startsWith('delay')) return registrationTime(value);
    if (key.endsWith('Rate')) return fmt(value)+'%';
    return fmt(value);
}

function registrationTime(seconds) {
    if (seconds < 60) return fmt(seconds)+' с';
    if (seconds < 3600) return fmt(seconds/60)+' мин';
    return fmt(seconds/3600)+' ч';
}


// LATEST REGISTRATION

let latestRegistrationData = null;
let latestRegistrationLoading = false;

const registrationClock = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Budapest',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
    hourCycle: 'h23'
});

const registrationDate = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Budapest',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
});

function latestRegistrationDelay(seconds) {
    if (seconds == null) return '—';

    if (seconds === 0) return 'Первый';

    if (seconds < 60) {
        return '+' + seconds.toFixed(3).replace('.', ',') + ' сек.';
    }

    if (seconds < 3600) {
        return '+' + (seconds / 60).toFixed(2).replace('.', ',') + ' мин.';
    }

    return '+' + (seconds / 3600).toFixed(2).replace('.', ',') + ' ч.';
}

function latestRegistrationBlock() {
    const data = latestRegistrationData;

    if (!data) {
        return '<p class="muted">Загрузка очереди…</p>';
    }

    if (!data.game) {
        return '<p class="muted">Нет данных об играх.</p>';
    }

    const players = data.players || [];
    const main = data.counts?.main ?? players.filter(x => !x.is_reserve).length;
    const reserve = data.counts?.reserve ?? players.filter(x => x.is_reserve).length;
    const date = data.game.played_at.split('-').reverse().join('.');

    let position = 0;

    return `
        <div class="latest-registration-heading">
            <div>
                <h3>Игра ${esc(date)}</h3>
                <p class="muted">
                    Время Будапешта · Точность до миллисекунд
                </p>
            </div>

            <span class="registration-live">
                <span></span> LIVE
            </span>
        </div>

        <div class="grid">
            ${card('Основной состав', main + ' / 18')}
            ${card('Резерв', reserve)}
            ${card('Всего записались', data.counts?.total ?? players.length)}
        </div>

        <div class="tablewrap">
            <table class="latest-registration-table">
                <thead>
                    <tr>
                        <th>Место</th>
                        <th>Игрок</th>
                        <th>Дата записи</th>
                        <th>Время записи</th>
                        <th>Отставание</th>
                        <th>Статус</th>
                    </tr>
                </thead>

                <tbody>
                    ${players.map(x => {
                        const place = x.preliminary ? null : ++position;
                        const t = new Date(x.joined_at);
                        const medal = ['🥇','🥈','🥉'][place - 1] || '';

                        return `
                            <tr class="${x.preliminary
                                ? 'registration-preliminary'
                                : place <= 3 ? 'registration-top' : ''}">
                                <td>${place === null ? '—' : medal + ' ' + place}</td>
                                <td>${link(x)}</td>
                                <td>${registrationDate.format(t)}</td>
                                <td class="registration-exact-time">
                                    ${registrationClock.format(t)}
                                </td>
                                <td>${x.preliminary
                                    ? '—'
                                    : latestRegistrationDelay(x.delay)}</td>
                                <td>
                                    <span class="registration-status ${
                                        x.preliminary ? 'preliminary'
                                        : x.is_reserve ? 'reserve' : 'main'
                                    }">
                                        ${x.preliminary
                                            ? 'Предварительная запись'
                                            : x.is_reserve
                                                ? 'Резерв'
                                                : 'Основной состав'}
                                    </span>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>

        ${players.length ? '' : '<p>Пока никто не записался.</p>'}

        <p class="muted">
            Данные обновляются каждые 10 секунд.
            Отображается время сохранения записи в базе данных.
            Игроки с предварительной записью не включены в рейтинг.
        </p>
    `;
}

async function refreshLatestRegistration() {
    if (page !== 'registration' ||
        document.hidden ||
        latestRegistrationLoading) return;

    latestRegistrationLoading = true;

    try {
        const response = await fetch('/api/registration/latest', {
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }

        latestRegistrationData = await response.json();

        const root = $('latestRegistrationContent');

        if (page === 'registration' && root) {
            root.innerHTML = latestRegistrationBlock();
        }

    } catch (error) {
        const root = $('latestRegistrationContent');

        if (page === 'registration' && root) {
            root.innerHTML = latestRegistrationBlock() +
                '<p class="muted">Не удалось обновить данные. Повторим через 10 секунд.</p>';
        }

        console.error(error);

    } finally {
        latestRegistrationLoading = false;
    }
}

setInterval(refreshLatestRegistration, 10000);

function registrationPage(r) {
    const data = registrationData(r);
    const descending = ['first','top3','top5','top3Rate','top5Rate'].includes(registrationMetric);

    const ranked = registrationStats(data)
        .filter(x=>x.count>=registrationMin && x[registrationMetric]!==null)
        .sort((a,b)=>
            (descending ? -1 : 1) *
            (a[registrationMetric]-b[registrationMetric]) ||
            a.avg-b.avg ||
            b.count-a.count ||
            a.name.localeCompare(b.name)
        );

    const matches = group(data,'game_id')
        .sort((a,b)=>
            b[0].played_at.localeCompare(a[0].played_at)
        );

    if (!matches.some(a=>a[0].game_id===registrationGame)) {
        registrationGame = matches[0]?.[0].game_id ?? null;
    }

    const selected = matches.find(
        a=>a[0].game_id===registrationGame
    ) || [];

    const metrics = {
        avg:'Средняя позиция',
        median:'Медианная позиция',
        first:'Первые места',
        top3:'Попадания в топ-3',
        top5:'Попадания в топ-5',
        top3Rate:'Доля попаданий в топ-3',
        top5Rate:'Доля попаданий в топ-5',
        delayAvg:'Среднее отставание',
        delayMedian:'Медианное отставание',
        delayBest:'Минимальное отставание'
    };

    return `
    <section>
        <h2>🏁 Гонка за местом</h2>
        <p>Историческая статистика по сохранившимся записям
        в основном составе.</p>
        <div class="grid">
            ${card('Игровые дни',matches.length)}
            ${card('Регистрации',data.length)}
            ${card('Игроки',uniq(data,'player_id'))}
        </div>
    </section>

    <section>
        <h2>Рейтинг регистрации</h2>

        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px">
            <label>Минимум регистраций
                <select onchange="registrationMin=+this.value;render()">
                    ${[1,3,5,10,20].map(n=>
                        `<option value="${n}" ${n===registrationMin?'selected':''}>${n}</option>`
                    ).join('')}
                </select>
            </label>

            <label>Показатель
                <select onchange="registrationMetric=this.value;render()">
                    ${Object.entries(metrics).map(([k,v])=>
                        `<option value="${k}" ${k===registrationMetric?'selected':''}>${v}</option>`
                    ).join('')}
                </select>
            </label>
        </div>

        <div class="grid" style="margin-bottom:24px">
            ${ranked.slice(0,3).map((x,i)=>`
                <div class="card">
                    <p>${['🥇','🥈','🥉'][i]} ${i+1} место</p>
                    <h3>${link(x)}</h3>
                    <strong>${
                        registrationValue(registrationMetric,x[registrationMetric])
                    }</strong>
                    <p>${metrics[registrationMetric]}</p>
                    <p>${x.count} регистраций</p>
                </div>
            `).join('')}
        </div>

        <div style="overflow-x:auto">
        <table>
            <thead><tr>
                
                <th>Место</th>
                <th>Игрок</th>
                <th>Записей</th>
                ${[
                    ['avg','Средняя позиция','Среднее место в очереди'],
                    ['median','Медианная позиция','Центральное значение всех позиций'],
                    ['first','Первые места','Количество первых мест'],
                    ['top3','Топ-3','Количество попаданий в первую тройку'],
                    ['top3Rate','Топ-3, %','Доля попаданий в первую тройку'],
                    ['top5','Топ-5','Количество попаданий в первую пятерку'],
                    ['top5Rate','Топ-5, %','Доля попаданий в первую пятерку'],
                    ['delayAvg','Среднее отставание','Среднее время после первого игрока'],
                    ['delayMedian','Медианное отставание','Типичное отставание, менее чувствительное к поздним записям'],
                    ['delayBest','Мин. отставание','Минимальное отставание без первых мест']
                ].map(([k,label,tip])=>`
                    <th title="${tip}"
                        onclick="registrationMetric='${k}';render()"
                        style="cursor:pointer;${registrationMetric===k?'color:#c4f56b;background:#34442d':''}">
                        ${label}${registrationMetric===k?' ↓':''}
                    </th>
                `).join('')}
            </tr></thead>
            <tbody>
                ${ranked.map((x,i)=>`
                    <tr>
                        <td>${i+1}</td>
                        <td>${link(x)}</td>
                        <td>${x.count}</td>
                        
                        ${[
                            'avg','median','first','top3','top3Rate',
                            'top5','top5Rate','delayAvg','delayMedian','delayBest'
                        ].map(k=>`
                            <td style="${registrationMetric===k?'color:#c4f56b;font-weight:700;background:rgba(196,245,107,.05)':''}">
                                ${registrationValue(k,x[k])}
                            </td>
                        `).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
        ${ranked.length?'':'<p>Недостаточно данных для рейтинга.</p>'}
        </div>
    </section>

    <section>
        <h2>Очередь записи на игру</h2>

        <select onchange="registrationGame=+this.value;render()">
            ${matches.map(a=>`
                <option value="${a[0].game_id}"
                    ${a[0].game_id===registrationGame?'selected':''}>
                    ${esc(a[0].played_at)} · ${a.length} игроков
                </option>
            `).join('')}
        </select>

        <div style="overflow-x:auto;margin-top:18px">
            <table>
                <thead><tr>
                    <th>Позиция</th>
                    <th>Игрок</th>
                    <th>Время записи</th>
                    <th>Отставание</th>
                </tr></thead>
                <tbody>
                    ${selected.map(x=>`
                        <tr>
                            <td>${x.position}</td>
                            <td>${link(x)}</td>
                            <td>${new Date(x.joined_at).toLocaleTimeString('ru-RU',{
                                timeZone:'Europe/Budapest',
                                hour:'2-digit',
                                minute:'2-digit',
                                second:'2-digit',
                                fractionalSecondDigits:3
                            })}</td>
                            <td>${x.delay===0?'Первый':registrationTime(x.delay)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    </section>

    <section>
        <h2>О методике</h2>
        <p>Статистика доступна с 16 декабря 2025 года.
        Учитываются сохранившиеся записи игроков основного состава.
        Предварительная запись Павла Федотова исключена.
        Отставание рассчитывается относительно первого
        сохранившегося участника очереди, а не открытия регистрации.</p>
        <p>Отмены, переходы из резерва и ручное добавление
        могут влиять на исторические результаты.
        Время отображается по Будапешту.</p>
    </section>`;
}

function profileRegistration(r,id) {
    const data = registrationData(r)
        .filter(x=>x.player_id===id);

    const x = registrationStats(data)[0];
    if (!x) return '';

    return `
    <section>
        <h2>🏁 Статистика регистрации</h2>
        <div class="grid">
            ${card('Регистрации',x.count)}
            ${card('Средняя позиция',fmt(x.avg))}
            ${card('Медианная позиция',fmt(x.median))}
            ${card('Первые места',x.first)}
            ${card('Попадания в топ-3',x.top3)}
            ${card('Доля попаданий в топ-3',fmt(x.top3Rate)+'%')}
            ${card('Попадания в топ-5',x.top5)}
            ${card('Доля попаданий в топ-5',fmt(x.top5Rate)+'%')}
            ${card('Медианное отставание',registrationValue('delayMedian',x.delayMedian))}
            ${card('Минимальное отставание',registrationValue('delayBest',x.delayBest))}
            ${card('Среднее отставание',registrationTime(x.delayAvg))}
        </div>
        <p>По сохранившимся записям за выбранный период.</p>
        <a href="#registration">Общий рейтинг регистрации →</a>
    </section>`;
}



function enhanceLeaderCards() {
    const pagesWithLeaders = [
        'home',
        'rank',
        'records',
        'form',
        'registration',
        'seasonawards'
    ];

    if (!pagesWithLeaders.includes(page)) return;

    const root = document.getElementById('content');
    if (!root) return;

    root.querySelectorAll('.card').forEach(card => {
        const heading = card.querySelector('h2,h3,h4');
        if (!heading) return;

        const playerLink = heading.querySelector('.player-link');
        if (!playerLink) return;

        const avatar = playerLink.querySelector('.player-avatar');
        if (!avatar) return;

        card.classList.add('leader-player-card');
        heading.classList.add('leader-player-heading');

        const text = card.textContent.trim();

        if (text.includes('🥇')) {
            card.classList.add('leader-gold');
        } else if (text.includes('🥈')) {
            card.classList.add('leader-silver');
        } else if (text.includes('🥉')) {
            card.classList.add('leader-bronze');
        }
    });
}



/* INTERACTIVE CAREER CHARTS */

let careerCharts = [];
let careerChartWindow = 5;
let careerChartScope = 'all';

function destroyCareerCharts() {
    careerCharts.forEach(chart => chart.destroy());
    careerCharts = [];
}

function careerChartsBlock(id) {
    const games = rows.filter(x=>x.player_id===id);

    if (!games.length) return '';

    const chartCard = (id,title,note='') => `
        <div class="card career-chart-card">
            <h3>${title}</h3>
            ${note ? `<p class="muted">${note}</p>` : ''}
            <div class="career-chart-canvas">
                <canvas id="${id}" role="img"
                    aria-label="${title}"></canvas>
            </div>
        </div>
    `;

    return `
        <section id="careerChartsBlock">
            <h2>📊 Графики карьеры</h2>

            <div class="controls">
                <label>Период
                    <select id="careerChartScope">
                        <option value="all"
                            ${careerChartScope==='all'?'selected':''}>
                            Вся карьера
                        </option>
                        <option value="period"
                            ${careerChartScope==='period'?'selected':''}>
                            Выбранный период
                        </option>
                    </select>
                </label>

                <label>Окно текущей формы
                    <select id="careerChartWindow">
                        ${[3,5,10].map(n=>`
                            <option value="${n}"
                                ${n===careerChartWindow?'selected':''}>
                                ${n} игр
                            </option>
                        `).join('')}
                    </select>
                </label>
            </div>

            <div id="careerChartsEmpty" hidden>
                Нет игр за выбранный период.
            </div>

            <div class="career-charts-grid" id="careerChartsGrid">

                ${chartCard(
                    'chartPerformance',
                    '⚽ Результативность по играм',
                    'Голы и ассисты за каждый игровой день'
                )}

                ${chartCard(
                    'chartCumulative',
                    '📈 Накопительная статистика',
                    'Общее количество результативных действий'
                )}

                ${chartCard(
                    'chartForm',
                    '🔥 Динамика формы',
                    'Средняя результативность за последние игры'
                )}

                ${chartCard(
                    'chartWins',
                    '🏆 Процент побед',
                    'Накопительный процент побед'
                )}

                ${chartCard(
                    'chartAttendance',
                    '📅 Активность по месяцам',
                    'Количество сыгранных игровых дней'
                )}

                ${chartCard(
                    'chartPlaces',
                    '🥇 Распределение мест',
                    'Результаты всех сыгранных игр за период'
                )}

            </div>

            <p class="muted">
                Нажми на название показателя в легенде,
                чтобы скрыть или вернуть его на график.
            </p>
        </section>
    `;
}


let chartLibraryPromise = null;

function loadChartLibrary() {
    if (typeof Chart !== 'undefined') {
        return Promise.resolve();
    }

    if (chartLibraryPromise) {
        return chartLibraryPromise;
    }

    chartLibraryPromise = new Promise((resolve,reject)=>{
        const script = document.createElement('script');

        script.src='/vendor/chart.umd.js';
        script.async=true;

        script.onload=()=>{
            if (typeof Chart !== 'undefined') {
                resolve();
            } else {
                script.remove();
                reject(new Error('Chart.js unavailable'));
            }
        };

        script.onerror=()=>{
            script.remove();
            reject(new Error('Chart.js loading failed'));
        };

        document.head.appendChild(script);
    }).catch(error=>{
        chartLibraryPromise=null;
        throw error;
    });

    return chartLibraryPromise;
}


async function initCareerCharts(id) {
    destroyCareerCharts();

    if (!$('careerChartsBlock')) return;

    const block = $('careerChartsBlock');

    if (typeof Chart === 'undefined') {
        $('careerChartsGrid').hidden = true;
        $('careerChartsEmpty').hidden = false;
        $('careerChartsEmpty').textContent =
            'Загрузка графиков…';

        try {
            await loadChartLibrary();
        } catch(error) {
            if ($('careerChartsBlock') === block) {
                $('careerChartsEmpty').textContent =
                    'Не удалось загрузить библиотеку графиков.';
            }
            return;
        }
    }

    if (page !== 'profile' ||
        player !== id ||
        $('careerChartsBlock') !== block) return;

    $('careerChartsEmpty').textContent =
        'Нет игр за выбранный период.';

    const period = $('season').value;

    const a = rows.filter(x=>
        x.player_id===id &&
        (
            careerChartScope==='all' ||
            period==='all' ||
            x.season===period ||
            x.played_at.slice(0,4)===period
        )
    ).sort((a,b)=>
        a.played_at.localeCompare(b.played_at) ||
        a.game_id-b.game_id
    );

    $('careerChartScope').onchange = e=>{
        careerChartScope=e.target.value;
        initCareerCharts(id);
    };

    $('careerChartWindow').onchange = e=>{
        careerChartWindow=+e.target.value;
        initCareerCharts(id);
    };

    $('careerChartsGrid').hidden = !a.length;
    $('careerChartsEmpty').hidden = !!a.length;

    if (!a.length) return;

    const green='#c5f76b';
    const blue='#60a5fa';
    const purple='#c084fc';
    const gold='#fbbf24';
    const silver='#cbd5e1';
    const bronze='#dba477';

    const labels=a.map(x=>
        x.played_at.split('-').reverse().join('.')
    );

    const goals=a.map(x=>x.goals||0);
    const assists=a.map(x=>x.assists||0);
    const ga=a.map((x,i)=>goals[i]+assists[i]);

    const cumulative = values=>{
        let total=0;
        return values.map(value=>total+=value);
    };

    const rolling = values=>values.map((value,i)=>{
        if(i+1<careerChartWindow)return null;

        const window=values.slice(
            i+1-careerChartWindow,i+1
        );

        return window.reduce((s,n)=>s+n,0)/window.length;
    });

    let wins=0;
    let validGames=0;

    const winRate=a.map(x=>{
        if([0,1,3].includes(x.points)){
            validGames++;
            if(x.points===3)wins++;
        }

        return validGames ? 100*wins/validGames : null;
    });

    // Месяцы, включая месяцы без игр

    const monthCounts=new Map();

    a.forEach(x=>{
        const month=x.played_at.slice(0,7);
        monthCounts.set(month,(monthCounts.get(month)||0)+1);
    });

    const months=[];
    const first=a[0].played_at.slice(0,7);
    const last=a[a.length-1].played_at.slice(0,7);

    let cursor=new Date(first+'-01T12:00:00');

    while(true){
        const month=cursor.getFullYear()+'-'+
            String(cursor.getMonth()+1).padStart(2,'0');

        if(month>last)break;

        months.push(month);
        cursor.setMonth(cursor.getMonth()+1);
    }

    const line=(label,data,color,fill=false)=>({
        label,
        data,
        borderColor:color,
        backgroundColor:color+'18',
        borderWidth:2.5,
        pointRadius:a.length>40?0:3,
        pointHoverRadius:6,
        tension:0.25,
        fill,
        spanGaps:false
    });

    const bar=(label,data,color)=>({
        label,
        data,
        backgroundColor:color+'bb',
        borderColor:color,
        borderWidth:1,
        borderRadius:4,
        maxBarThickness:32
    });

    function makeChart(id,type,labels,datasets,extra={}){
        const canvas=$(id);
        if(!canvas)return;

        const options={
            responsive:true,
            maintainAspectRatio:false,
            animation:{
                duration:window.matchMedia(
                    '(prefers-reduced-motion: reduce)'
                ).matches?0:350
            },
            color:'#b7c4ba',
            interaction:{
                mode:'index',
                intersect:false
            },
            plugins:{
                legend:{
                    position:'bottom',
                    labels:{
                        color:'#b7c4ba',
                        usePointStyle:true,
                        padding:18
                    }
                },
                tooltip:{
                    backgroundColor:'#101a14',
                    titleColor:'#f2f5f0',
                    bodyColor:'#dce5dd',
                    borderColor:'#435648',
                    borderWidth:1,
                    padding:12,
                    callbacks:{
                        label:ctx=>{
                            const value=ctx.parsed.y ??
                                ctx.parsed;

                            return ctx.dataset.label+
                                ': '+fmt(value)+
                                (extra.percent?'%':'');
                        }
                    }
                }
            },
            scales:{
                x:{
                    grid:{display:false},
                    ticks:{
                        color:'#92a096',
                        maxTicksLimit:8,
                        maxRotation:0
                    }
                },
                y:{
                    beginAtZero:true,
                    grid:{color:'#ffffff0c'},
                    ticks:{
                        color:'#92a096',
                        ...(extra.percent?{
                            callback:value=>value+'%'
                        }:extra.decimal?{}:{precision:0})
                    },
                    ...(extra.percent?{max:100}:{})
                }
            }
        };

        if(extra.stacked){
            options.scales.x.stacked=true;
            options.scales.y.stacked=true;
        }

        if(type==='doughnut'){
            delete options.scales;
            options.cutout='68%';
            options.interaction={
                mode:'nearest',
                intersect:true
            };

            options.plugins.tooltip.callbacks.label=ctx=>{
                const total=ctx.dataset.data.reduce(
                    (s,n)=>s+n,0
                );

                return ctx.label+': '+ctx.raw+
                    ' ('+fmt(total?100*ctx.raw/total:0)+'%)';
            };
        }

        careerCharts.push(new Chart(canvas,{
            type,
            data:{labels,datasets},
            options
        }));
    }

    makeChart('chartPerformance','bar',labels,[
        bar('Голы',goals,green),
        bar('Ассисты',assists,blue)
    ],{stacked:true});

    makeChart('chartCumulative','line',labels,[
        line('Голы',cumulative(goals),green),
        line('Ассисты',cumulative(assists),blue),
        line('Г+А',cumulative(ga),purple)
    ]);

    makeChart('chartForm','line',labels,[
        line('Г+А за игру',rolling(ga),green,true),
        line('Голов за игру',rolling(goals),gold),
        line('Ассистов за игру',rolling(assists),blue)
    ],{decimal:true});

    makeChart('chartWins','line',labels,[
        line('Процент побед',winRate,green,true)
    ],{percent:true});

    makeChart('chartAttendance','bar',months,[
        bar('Игры',months.map(m=>monthCounts.get(m)||0),blue)
    ]);

    makeChart('chartPlaces','doughnut',[
        'Первое место',
        'Второе место',
        'Третье место',
        'Не определено'
    ],[{
        label:'Игры',
        data:[
            a.filter(x=>x.points===3).length,
            a.filter(x=>x.points===1).length,
            a.filter(x=>x.points===0).length,
            a.filter(x=>![0,1,3].includes(x.points)).length
        ],
        backgroundColor:[gold,silver,bronze,'#64748b'],
        borderColor:'#1c2521',
        borderWidth:4,
        hoverOffset:8
    }]);

    if(a.length<careerChartWindow){
        const canvas=$('chartForm');
        const note=canvas.closest('.career-chart-card')
            .querySelector('.muted');

        note.textContent=
            `Для расчета нужно минимум ${careerChartWindow} игр.`;
    }else{
        $('chartForm').closest('.career-chart-card')
            .querySelector('.muted').textContent=
            `Скользящая средняя за ${careerChartWindow} игр`;
    }
}



/* TEAM BALANCER */

const tbColors = ['#f87171','#60a5fa','#4ade80'];
const tbNames = ['Красные','Синие','Зеленые'];
const tbIcons = ['🔴','🔵','🟢'];

let tbGames = [];
let tbGame = null;
let tbPlayers = [];
let tbTeams = [];
let tbSelected = null;
let tbShowRatings = false;
let tbRequest = 0;

const tbClamp = (v,min,max) => Math.max(min,Math.min(max,v));
const tbMean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : 0;

async function tbFetch(url) {
    const response = await fetch(url,{cache:'no-store'});
    if (!response.ok) throw new Error('API: '+response.status);
    return response.json();
}

function tbRatingPlayers(roster,match) {
    const history = rows.filter(x=>
        x.played_at < match.played_at ||
        (x.played_at === match.played_at &&
         x.game_id < match.game_id)
    ).sort((a,b)=>
        a.played_at.localeCompare(b.played_at) ||
        a.game_id-b.game_id
    );

    const mvp = new Map();

    for (const g of group(history,'game_id')) {
        const sorted = [...g].sort(awardMvpSort);

        for (const x of sorted) {
            if (awardMvpSort(x,sorted[0]) !== 0) break;

            mvp.set(x.player_id,
                (mvp.get(x.player_id)||0)+1);
        }
    }

    function metrics(a) {
        const n = a.length;
        const valid = a.filter(x=>[0,1,3].includes(x.points));
        const recent = a.slice(-5);

        return {
            games:n,
            valid:valid.length,
            recent:recent.length,
            goals:n ? sum(a,'goals')/n : 0,
            assists:n ? sum(a,'assists')/n : 0,
            points:valid.length ?
                sum(valid,'points')/valid.length : 0,
            wins:valid.length ?
                valid.filter(x=>x.points===3).length/valid.length : 0,
            form:recent.length ?
                (sum(recent,'goals')+sum(recent,'assists'))/
                recent.length : 0,
            mvp:n ? (mvp.get(a[0].player_id)||0)/n : 0
        };
    }

    const histories = new Map(
        group(history,'player_id').map(a=>[a[0].player_id,a])
    );

    const league = [...histories.values()]
        .map(metrics)
        .filter(x=>x.games>=5);

    const keys = ['goals','assists','points','wins','form','mvp'];
    const weights = [.25,.20,.20,.10,.15,.10];

    const averages = Object.fromEntries(
        keys.map(k=>[k,tbMean(league.map(x=>x[k]))])
    );

    const deviations = Object.fromEntries(
        keys.map(k=>[
            k,
            Math.sqrt(tbMean(league.map(x=>
                (x[k]-averages[k])**2
            ))) || 1
        ])
    );

    return roster.map(p=>{
        const a = histories.get(p.player_id)||[];
        const raw = metrics(a);

        const normalized = keys.map(k=>{
            const n = k==='points'||k==='wins'
                ? raw.valid
                : k==='form' ? raw.recent : raw.games;

            const prior = k==='form' ? 3 : 8;

            const adjusted =
                (raw[k]*n+averages[k]*prior)/(n+prior);

            return tbClamp(
                50+20*(adjusted-averages[k])/deviations[k],
                0,100
            );
        });

        const rating = normalized.reduce(
            (s,x,i)=>s+x*weights[i],0
        );

        return {
            ...p,
            ...raw,
            normalized,
            rating,
            adjustment:0,
            goalkeeper:false
        };
    });
}

function tbStrength(p) {
    return tbClamp(p.rating+p.adjustment,0,100);
}

function tbTeamMetrics(team) {
    return [
        tbMean(team.map(tbStrength)),
        tbMean(team.map(p=>p.normalized[0])),
        tbMean(team.map(p=>p.normalized[1])),
        tbMean(team.map(p=>
            (p.normalized[2]+p.normalized[3])/2
        )),
        tbMean(team.map(p=>p.normalized[4]))
    ];
}

function tbCost(teams) {
    const values = teams.map(tbTeamMetrics);
    const weights = [.40,.20,.15,.15,.10];

    let cost = 0;

    for (let i=0;i<weights.length;i++) {
        const a = values.map(x=>x[i]);
        const mean = tbMean(a);

        cost += weights[i]*
            tbMean(a.map(x=>(x-mean)**2));
    }

    const keepers = teams.map(t=>
        t.filter(p=>p.goalkeeper).length
    );

    // Штраф за неравномерное распределение вратарей.
    cost += 10000*tbMean(
        keepers.map(x=>(x-tbMean(keepers))**2)
    );

    return cost;
}

function tbShuffle(a) {
    a = [...a];

    for (let i=a.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [a[i],a[j]] = [a[j],a[i]];
    }

    return a;
}

function tbOptimize(players) {
    if (players.length !== 18 ||
        new Set(players.map(p=>p.player_id)).size !== 18) {
        throw new Error('Необходимо ровно 18 разных игроков');
    }

    let best = null;
    let bestCost = Infinity;

    // Несколько независимых стартов и локальный поиск.
    for (let attempt=0;attempt<60;attempt++) {
        const shuffled = tbShuffle(players);

        const teams = [
            shuffled.slice(0,6),
            shuffled.slice(6,12),
            shuffled.slice(12,18)
        ];

        let cost = tbCost(teams);

        for (let step=0;step<250;step++) {
            const a = Math.floor(Math.random()*3);
            const b = (a+1+Math.floor(Math.random()*2))%3;

            const i = Math.floor(Math.random()*6);
            const j = Math.floor(Math.random()*6);

            [teams[a][i],teams[b][j]] =
                [teams[b][j],teams[a][i]];

            const next = tbCost(teams);

            if (next < cost) {
                cost = next;
            } else {
                [teams[a][i],teams[b][j]] =
                    [teams[b][j],teams[a][i]];
            }
        }

        if (cost < bestCost) {
            bestCost = cost;
            best = teams.map(t=>[...t]);
        }
    }

    return best.map(t=>t.sort((a,b)=>
        tbStrength(b)-tbStrength(a)
    ));
}

function tbBalance() {
    if (tbTeams.length!==3) return null;

    const values = tbTeams.map(t=>
        t.reduce((s,p)=>s+tbStrength(p),0)
    );

    const mean = tbMean(values);

    return mean
        ? 100*(Math.max(...values)-Math.min(...values))/mean
        : 0;
}

function teamBalancerPage() {
    return `
    <section class="tb-intro">
        <small>FOOTBALL WEEKLY / TEAM BUILDER</small>
        <h2>Три команды. Один баланс.</h2>
        <p>Распределение 18 участников на три команды
        по шесть человек с учетом игровой статистики.</p>

        <div class="controls">
            <label>Игровой день
                <select id="tbGameSelect" disabled>
                    <option>Загрузка...</option>
                </select>
            </label>

            <button id="tbRefresh">↻ Обновить участников</button>
        </div>

        <div id="tbStatus" class="muted">
            Загрузка списка игр…
        </div>
    </section>

    <div id="tbBody"></div>
    `;
}

async function initTeamBalancer() {
    const root = $('tbBody');
    const request = ++tbRequest;

    try {
        const games = await tbFetch('/api/team-games');

        if (request!==tbRequest ||
            page!=='teams' || $('tbBody')!==root) return;

        tbGames = games;

        const upcoming = games.filter(g=>g.upcoming)
            .sort((a,b)=>
                a.played_at.localeCompare(b.played_at)
            );

        const preferred =
            upcoming[0] ||
            games.find(g=>g.player_count===18);

        const visible = games.filter(g=>
            g.upcoming || g.player_count===18
        );

        if (!preferred) {
            $('tbStatus').textContent =
                'Нет подходящих игр.';
            return;
        }

        $('tbGameSelect').innerHTML = visible.map(g=>`
            <option value="${g.game_id}">
                ${esc(g.played_at.split('-').reverse().join('.'))}
                · ${g.player_count}/18
                ${g.upcoming?' · Предстоящая':''}
            </option>
        `).join('');

        $('tbGameSelect').disabled = false;

        $('tbGameSelect').value =
            visible.some(g=>g.game_id===tbGame?.game_id)
                ? tbGame.game_id
                : preferred.game_id;

        $('tbGameSelect').onchange = e=>
            tbLoadGame(+e.target.value);

        $('tbRefresh').onclick = initTeamBalancer;

        await tbLoadGame(+$('tbGameSelect').value);

    } catch(error) {
        if (request===tbRequest &&
            page==='teams' && $('tbStatus')) {
            $('tbStatus').textContent =
                'Не удалось загрузить игры. '+error.message;
        }
    }
}

async function tbLoadGame(id) {
    const request = ++tbRequest;
    const root = $('tbBody');

    tbTeams = [];
    tbSelected = null;
    tbPlayers = [];

    root.innerHTML = '<p>Загрузка участников…</p>';

    try {
        const data = await tbFetch('/api/team-games/'+id);

        if (request!==tbRequest ||
            page!=='teams' || $('tbBody')!==root) return;

        tbGame = data.game;
        tbPlayers = tbRatingPlayers(data.players,data.game);

        $('tbStatus').textContent =
            'Игра №'+tbGame.game_id+
            ' · '+tbGame.played_at.split('-').reverse().join('.');

        tbRender();

    } catch(error) {
        if (request===tbRequest &&
            page==='teams' && $('tbBody')===root) {
            root.textContent =
                'Не удалось загрузить участников.';
        }
    }
}

function tbRender() {
    const root = $('tbBody');
    if (!root) return;

    const n = tbPlayers.length;
    const ready = n===18 &&
        new Set(tbPlayers.map(p=>p.player_id)).size===18;

    root.innerHTML = `
    <section>
        <div class="tb-roster-header">
            <div>
                <small>ОСНОВНОЙ СОСТАВ</small>
                <div class="tb-count">${n}<span>/18</span></div>
            </div>

            <div class="tb-ready ${ready?'ready':''}">
                ${ready?'✓ Состав собран':'Ожидаем полный состав'}
            </div>
        </div>

        <div class="track">
            <div class="fill"
                style="width:${Math.min(100,n/18*100)}%">
            </div>
        </div>

        <div class="controls" style="margin-top:20px">
            <label>
                <input type="checkbox" id="tbRatings"
                    ${tbShowRatings?'checked':''}>
                Показать расчетные рейтинги
            </label>
        </div>

        <div class="tb-roster">
            ${tbPlayers.map(p=>`
                <div class="tb-person">
                    ${playerAvatar(p,42)}

                    <div class="tb-person-name">
                        <b>${esc(p.name)}</b>
                        <small>${p.games} игр до этой даты</small>
                    </div>

                    ${tbShowRatings?`
                        <div class="tb-rating">
                            <b>${fmt(tbStrength(p))}</b>
                            <input type="number"
                                min="-30" max="30" step="1"
                                value="${p.adjustment}"
                                aria-label="Поправка рейтинга"
                                data-tb-adjust="${p.player_id}">
                        </div>
                    `:''}

                    <label class="tb-keeper"
                        title="Вратарь">
                        <input type="checkbox"
                            data-tb-keeper="${p.player_id}"
                            ${p.goalkeeper?'checked':''}>
                        🧤
                    </label>
                </div>
            `).join('')}
        </div>

        <p class="muted">
            🧤 — отметить вратаря.
            ${tbShowRatings?'Поправка силы: от −30 до +30.':''}
        </p>

        <button id="tbGenerate" class="tb-primary"
            ${ready?'':'disabled'}>
            ${tbTeams.length?'↻ Перегенерировать':'⚽ Составить команды'}
        </button>

        ${!ready?`
            <p class="muted">
                Генерация доступна только при наличии
                ровно 18 участников.
            </p>
        `:''}
    </section>

    <div id="tbResults"></div>

    <section>
        <h2>Как рассчитывается баланс</h2>
        <p class="muted">
            Учитываются голы, ассисты, результаты игровых дней,
            текущая форма и MVP. Статистика выбранной игры
            не используется. Рейтинг новичков сглаживается
            к среднему уровню лиги.
        </p>
        <p class="muted">
            Расчетный баланс не является прогнозом вероятности
            победы. Защитные действия и сейвы в базе отсутствуют.
            Составы не сохраняются в PostgreSQL.
        </p>
    </section>`;

    $('tbRatings').onchange = e=>{
        tbShowRatings = e.target.checked;
        tbRender();
    };

    root.querySelectorAll('[data-tb-adjust]').forEach(el=>{
        el.onchange = ()=>{
            const p = tbPlayers.find(x=>
                x.player_id===+el.dataset.tbAdjust
            );

            p.adjustment = tbClamp(
                Number(el.value)||0,-30,30
            );

            tbRender();
        };
    });

    root.querySelectorAll('[data-tb-keeper]').forEach(el=>{
        el.onchange = ()=>{
            const p = tbPlayers.find(x=>
                x.player_id===+el.dataset.tbKeeper
            );

            p.goalkeeper = el.checked;
            tbRenderResults();
        };
    });

    $('tbGenerate').onclick = ()=>{
        if (!ready) return;

        tbTeams = tbOptimize(tbPlayers);
        tbSelected = null;
        tbRender();
    };

    tbRenderResults();
}

function tbRenderResults() {
    const root = $('tbResults');
    if (!root) return;

    if (!tbTeams.length) {
        root.innerHTML = '';
        return;
    }

    const gap = tbBalance();

    const quality = gap<=1?'Отличный':
        gap<=3?'Хороший':
        gap<=5?'Приемлемый':'Неравномерный';

    const keepers = tbTeams.map(t=>
        t.filter(p=>p.goalkeeper).length
    );

    root.innerHTML = `
    <section>
        <div class="tb-balance">
            <small>РАЗНИЦА СУММАРНОЙ СИЛЫ</small>
            <strong>${fmt(gap)}%</strong>
            <h2>${quality} баланс рейтингов</h2>
            <p class="muted">
                Вратари по командам: ${keepers.join(' / ')}
            </p>
        </div>

        <div class="tb-teams">
            ${tbTeams.map((team,i)=>`
                <div class="tb-team"
                    style="--team-color:${tbColors[i]}">

                    <h2>${tbIcons[i]} ${tbNames[i]}</h2>

                    <div class="tb-team-total">
                        ${fmt(team.reduce(
                            (s,p)=>s+tbStrength(p),0
                        ))}
                        <small>суммарный рейтинг</small>
                    </div>

                    ${team.map((p,j)=>`
                        <button
                            class="tb-team-player ${
                                tbSelected?.team===i &&
                                tbSelected?.index===j
                                ?'selected':''
                            }"
                            data-tb-swap="${i}:${j}">

                            ${playerAvatar(p,38)}

                            <span>${esc(p.name)}
                                ${p.goalkeeper?' 🧤':''}
                            </span>

                            ${tbShowRatings?`
                                <b>${fmt(tbStrength(p))}</b>
                            `:''}
                        </button>
                    `).join('')}

                    <p class="muted">
                        Голы/игру: ${fmt(tbMean(
                            team.map(p=>p.goals)
                        ))}
                        · Ассисты/игру: ${fmt(tbMean(
                            team.map(p=>p.assists)
                        ))}
                    </p>
                </div>
            `).join('')}
        </div>

        <p class="muted">
            Нажми на двух игроков из разных команд,
            чтобы поменять их местами.
        </p>

        <div class="controls">
            <button id="tbCopy">📋 Скопировать для Telegram</button>
            <span id="tbCopyStatus" aria-live="polite"></span>
        </div>
    </section>`;

    root.querySelectorAll('[data-tb-swap]').forEach(el=>{
        el.onclick = ()=>{
            const [team,index] =
                el.dataset.tbSwap.split(':').map(Number);

            if (!tbSelected) {
                tbSelected = {team,index};
            } else if (tbSelected.team===team) {
                tbSelected = tbSelected.index===index
                    ? null : {team,index};
            } else {
                const a = tbSelected;

                [tbTeams[a.team][a.index],tbTeams[team][index]] =
                    [tbTeams[team][index],tbTeams[a.team][a.index]];

                tbSelected = null;
            }

            tbRenderResults();
        };
    });

    $('tbCopy').onclick = async ()=>{
        const text = [
            '⚽ FOOTBALL WEEKLY',
            tbGame.played_at.split('-').reverse().join('.'),
            ...tbTeams.map((team,i)=>
                '\n'+tbIcons[i]+' '+tbNames[i]+'\n'+
                team.map((p,j)=>
                    (j+1)+'. '+p.name+
                    (p.username && p.username.trim().replace(/^@+/,'')
                        ? ' (@'+p.username.trim().replace(/^@+/,'')+')'
                        : '')+
                    (p.goalkeeper?' 🧤':'')
                ).join('\n')
            )
        ].join('\n');

        try {
            await navigator.clipboard.writeText(text);
            $('tbCopyStatus').textContent = 'Скопировано ✓';
        } catch(error) {
            const field = document.createElement('textarea');
            field.value = text;
            field.rows = 24;
            field.style.width = '100%';
            root.appendChild(field);
            field.select();
            $('tbCopyStatus').textContent =
                'Скопируйте выделенный текст вручную.';
        }
    };
}



/* PLAYER PARTNERSHIPS */

function buildPartnerships(r) {
    const pairs = new Map();
    let included = 0;
    let excluded = 0;

    for (const match of group(r,'game_id')) {
        const teams = [0,1,3].map(points =>
            match.filter(p=>p.points===points)
        );

        const valid =
            teams.every(t=>t.length>=4 && t.length<=8) &&
            teams.reduce((n,t)=>n+t.length,0)===match.length &&
            new Set(match.map(p=>p.player_id)).size===match.length;

        if (!valid) {
            excluded++;
            continue;
        }

        included++;

        for (const team of teams) {
            const players = [...team].sort(
                (a,b)=>a.player_id-b.player_id
            );

            for (let i=0;i<players.length;i++) {
                for (let j=i+1;j<players.length;j++) {
                    const a=players[i];
                    const b=players[j];
                    const key=`${a.player_id}:${b.player_id}`;

                    if (!pairs.has(key)) {
                        pairs.set(key,{
                            a,b,
                            games:0,
                            wins:0,
                            second:0,
                            loss:0,
                            goals:0,
                            assists:0,
                            points:0
                        });
                    }

                    const x=pairs.get(key);

                    x.games++;
                    x.wins+=Number(a.points===3);
                    x.second+=Number(a.points===1);
                    x.loss+=Number(a.points===0);
                    x.goals+=(a.goals||0)+(b.goals||0);
                    x.assists+=(a.assists||0)+(b.assists||0);
                    x.points+=a.points;
                }
            }
        }
    }

    return {
        included,
        excluded,
        pairs:[...pairs.values()].map(x=>({
            ...x,
            ga:x.goals+x.assists,
            rate:100*x.wins/x.games,
            eff:(x.goals+x.assists)/x.games,
            avgPoints:x.points/x.games
        }))
    };
}



/* PARTNERSHIPS INTERFACE */

let pairMin = 5;
let pairMetric = 'games';
let pairSearch = '';
let pairAscending = false;

const pairCols = {
    games:'Игр вместе',
    wins:'Победы',
    second:'2-е места',
    loss:'3-и места',
    rate:'Победы %',
    goals:'Голы',
    assists:'Ассисты',
    ga:'Г+А',
    eff:'Г+А / игра',
    avgPoints:'Очки / игра'
};

function partnershipName(x) {
    return `${x.a.name} + ${x.b.name}`;
}

function partnershipLeaders(pairs) {
    const eligible = pairs.filter(x=>x.games>=pairMin);

    const metrics = [
        ['games','Самая частая связка','игр вместе'],
        ['rate','Самая победная связка','% побед'],
        ['ga','Самая результативная связка','Г+А'],
        ['eff','Самая эффективная связка','Г+А / игра']
    ];

    return `<div class="grid">${metrics.map(([key,label,suffix])=>{
        const x = [...eligible].sort((a,b)=>
            b[key]-a[key] ||
            b.games-a.games ||
            b.wins-a.wins
        )[0];

        return x ? `
            <div class="card">
                <p>${label}</p>
                <div class="pair-card-avatars">
                    ${playerAvatar(x.a,48)}
                    ${playerAvatar(x.b,48)}
                </div>
                <h3>${esc(partnershipName(x))}</h3>
                <strong>${fmt(x[key])}</strong>
                <p>${suffix}</p>
                <p class="muted">${x.games} совместных игр</p>
            </div>
        ` : card(label,'—','Недостаточно данных');
    }).join('')}</div>`;
}

function partnershipTable(pairs) {
    const q = searchNormalize(pairSearch);

    const eligible = pairs
        .filter(x=>x.games>=pairMin)
        .sort((a,b)=>
            (a[pairMetric]-b[pairMetric])*
            (pairAscending?1:-1) ||
            b.games-a.games ||
            b.wins-a.wins ||
            partnershipName(a).localeCompare(partnershipName(b))
        );

    const visible = eligible
        .map((x,i)=>({...x,place:i+1}))
        .filter(x=>{
            const text = searchNormalize(
                `${x.a.name} ${x.b.name} `+
                `${x.a.username||''} ${x.b.username||''}`
            );
            return !q || q.split(/\s+/).every(w=>text.includes(w));
        });

    const keys = Object.keys(pairCols);

    return `
        <p class="muted">
            Показано ${visible.length} из ${eligible.length} связок
        </p>

        <div class="tablewrap">
            <table>
                <thead>
                    <tr>
                        <th>Место</th>
                        <th>Игрок 1</th>
                        <th>Игрок 2</th>
                        ${keys.map(k=>`
                            <th data-pair-sort="${k}">
                                ${pairCols[k]}
                                ${pairMetric===k
                                    ?(pairAscending?'↑':'↓')
                                    :''}
                            </th>
                        `).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${visible.map(x=>`
                        <tr>
                            <td>${x.place}</td>
                            <td>${link(x.a)}</td>
                            <td>${link(x.b)}</td>
                            ${keys.map(k=>`
                                <td style="${k===pairMetric
                                    ?'color:#c5f76b;font-weight:bold'
                                    :''}">
                                    ${fmt(x[k])}${k==='rate'?'%':''}
                                </td>
                            `).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        ${visible.length?'':'<p>Нет связок по выбранным условиям.</p>'}
    `;
}

function partnershipsPage(r) {
    const data = buildPartnerships(r);

    return `
        <section>
            <h2>Командная химия</h2>
            <p class="muted">
                Кто чаще играет вместе, побеждает и набирает
                больше результативных действий.
            </p>

            <div class="grid">
                ${card('Уникальных связок',data.pairs.length)}
                ${card('Учтено игровых дней',data.included)}
                ${card('Исключено игровых дней',data.excluded)}
            </div>
        </section>

        <section>
            <h2>Лучшие связки</h2>
            ${partnershipLeaders(data.pairs)}
        </section>

        <section>
            <h2>Рейтинг связок</h2>

            <div class="controls">
                <label>
                    Минимум игр
                    <select id="pairMin">
                        ${[1,3,5,10,15,20,30].map(n=>`
                            <option value="${n}"
                                ${n===pairMin?'selected':''}>
                                ${n}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Показатель
                    <select id="pairMetric">
                        ${Object.entries(pairCols).map(([k,v])=>`
                            <option value="${k}"
                                ${k===pairMetric?'selected':''}>
                                ${v}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <input id="pairSearch"
                    placeholder="Имя или Telegram"
                    value="${esc(pairSearch)}">
            </div>

            <div id="pairResults">
                ${partnershipTable(data.pairs)}
            </div>

            <p class="muted">
                Составы команд восстановлены по очкам за игровой
                день. Дни с неоднозначным распределением очков
                исключены. Г+А — сумма индивидуальных голов и
                ассистов двух игроков.
            </p>
        </section>
    `;
}

function initPartnerships(r) {
    const data = buildPartnerships(r);

    $('pairMin').onchange=e=>{
        pairMin=+e.target.value;
        render();
    };

    $('pairMetric').onchange=e=>{
        pairMetric=e.target.value;
        pairAscending=false;
        render();
    };

    $('pairSearch').oninput=e=>{
        pairSearch=e.target.value;
        $('pairResults').innerHTML=partnershipTable(data.pairs);
    };

    $('pairResults').onclick=e=>{
        const th=e.target.closest('[data-pair-sort]');
        if (!th) return;

        const key=th.dataset.pairSort;
        pairAscending=pairMetric===key?!pairAscending:false;
        pairMetric=key;
        render();
    };
}



function fitnessAverage(a,k){
    const v=a.map(x=>x[k]).filter(Number.isFinite);
    return v.length
        ? Math.round(v.reduce((s,n)=>s+n,0)/v.length)
        : null;
}

function fitnessValue(v){
    return v==null?'—':fmt(v);
}

function fitnessDuration(v){
    return `${Math.floor(v/3600)} ч ${Math.floor(v%3600/60)} мин`;
}

function fitnessBlock(){
    return '<section id="fitnessPanel"><h2>Физическая статистика</h2><p class="muted">Загрузка…</p></section>';
}

function fitnessTable(a){
    return `<div class="tablewrap"><table>
        <thead><tr>
            <th>Дата</th>
            <th>Игрок</th>
            <th>Время</th>
            <th>Шаги</th>
            <th>Ккал</th>
            <th>Ср. пульс</th>
            <th>Макс. пульс</th>
            <th>Нагрузка</th>
            <th>Г+А</th>
        </tr></thead>
        <tbody>${a.map(x=>`<tr>
            <td><a href="#game/${x.game_id}">${esc(x.played_at)}</a></td>
            <td>${link(x)}</td>
            <td>${fitnessDuration(x.duration_seconds)}</td>
            ${['steps','calories','avg_heart_rate','max_heart_rate','training_load']
                .map(k=>`<td>${fitnessValue(x[k])}</td>`).join('')}
            <td>${fitnessValue((x.goals||0)+(x.assists||0))}</td>
        </tr>`).join('')}</tbody>
    </table></div>`;
}

function fitnessBars(a,k,title){
    const v=a.filter(x=>Number.isFinite(x[k])).slice(0,20).reverse();

    return `<section><h2>${title}</h2>${
        bars(v.map(x=>({
            name:x.played_at+' · '+x.name,
            value:x[k]
        })),'name','value')
    }</section>`;
}

async function initFitness(){
    const panel=$('fitnessPanel');
    if(!panel)return;

    const period=$('season').value;
    const currentPage=page;
    const pid=player;
    const gid=game;

    try{
        const response=await fetch('/api/fitness',{cache:'no-store'});

        if(!response.ok)throw Error('API');

        const data=await response.json();

        if(!panel.isConnected)return;

        const a=data.rows.filter(x=>
            (period==='all'||x.season===period||
                x.played_at.slice(0,4)===period)
            &&(currentPage!=='profile'||x.player_id===pid)
            &&(currentPage!=='games'||x.game_id===gid)
        );

        if(!a.length){
            panel.innerHTML='<h2>Физическая статистика</h2><p class="muted">Нет опубликованных тренировок за выбранный период.</p>';
            return;
        }

        const max=a.map(x=>x.max_heart_rate).filter(Number.isFinite);

        panel.innerHTML=`
            <h2>Физическая статистика</h2>
            <p class="muted">
                Только опубликованные тренировки.
                Время записи не равно точному времени на поле.
            </p>

            <div class="grid">
                ${card('Игровых дней',uniq(a,'game_id'))}
                ${card('Время тренировок',fitnessDuration(sum(a,'duration_seconds')))}
                ${card('Шагов за тренировку',fitnessValue(fitnessAverage(a,'steps')))}
                ${card('Ккал за тренировку',fitnessValue(fitnessAverage(a,'calories')))}
                ${card('Средний пульс',fitnessValue(fitnessAverage(a,'avg_heart_rate')))}
                ${card('Максимальный пульс',fitnessValue(max.length?Math.max(...max):null))}
                ${card('Средняя нагрузка',fitnessValue(fitnessAverage(a,'training_load')))}
            </div>

            ${currentPage==='fitness'?`
                <h2>Игроки</h2>
                <div class="tablewrap"><table>
                    <thead><tr>
                        <th>Игрок</th>
                        <th>Игр</th>
                        <th>Шаги / тренировку</th>
                        <th>Ккал / тренировку</th>
                        <th>Ср. пульс</th>
                    </tr></thead>
                    <tbody>${group(a,'player_id').map(v=>`<tr>
                        <td>${link(v[0])}</td>
                        <td>${uniq(v,'game_id')}</td>
                        ${['steps','calories','avg_heart_rate']
                            .map(k=>`<td>${fitnessValue(fitnessAverage(v,k))}</td>`)
                            .join('')}
                    </tr>`).join('')}</tbody>
                </table></div>
            `:''}

            <h2>Тренировки</h2>
            ${fitnessTable(a)}

            ${currentPage!=='games'?`
                <div class="split">
                    ${fitnessBars(a,'steps','Шаги')}
                    ${fitnessBars(a,'avg_heart_rate','Средний пульс')}
                    ${fitnessBars(a,'calories','Калории')}
                    ${fitnessBars(a,'training_load','Нагрузка')}
                </div>
            `:''}
        `;

    }catch(e){
        console.error('Fitness:',e);

        if(panel.isConnected){
            panel.innerHTML='<h2>Физическая статистика</h2><p class="muted">Не удалось загрузить данные.</p>';
        }
    }
}


function render(){
 destroyCareerCharts();
    const periodControl = document.querySelector('.period-control');
    if (periodControl) {
        periodControl.style.display = ['form','teams'].includes(page) ? 'none' : '';
    }
let r=rows.filter(x=>$('season').value==='all'||x.season===$('season').value||x.played_at.slice(0,4)===$('season').value),p=stats(r),g=group(r,'game_id'),out='';$('title').textContent=pages[page]||'Профиль игрока';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===(page==='profile'?'players':page)));
if(page==='home'){let months=group(r.map(x=>({...x,month:x.played_at.slice(0,7)})),'month').map(a=>({name:a[0].month,goals:sum(a,'goals')}));out=`<div class="grid">${card('Сыграно игр',g.length)}${card('Игроков',p.length)}${card('Голов',sum(r,'goals'))}${card('Ассистов',sum(r,'assists'))}</div><div class="split"><section><h2>Голы по месяцам</h2>${bars(months,'name','goals')}</section><section><h2>Лучшие ассистенты</h2>${bars([...p].sort((a,b)=>b.assists-a.assists).slice(0,7),'name','assists')}</section></div><div class="split"><section><h2>Бомбардиры</h2>${bars([...p].sort((a,b)=>b.goals-a.goals).slice(0,7),'name','goals')}</section><section><h2>Лидеры по очкам</h2>${bars([...p].sort((a,b)=>b.points-a.points).slice(0,7),'name','points')}</section></div><section><h2>Факты сезона</h2>${[['goals','Лучший бомбардир'],['assists','Лучший ассистент'],['hat','Больше всего хет-триков'],['games','Больше всего игр']].map(([k,l])=>{let x=leader(p,k);return x?`<p>${l}: ${link(x)} — <b>${fmt(x[k])}</b></p>`:''}).join('')}</section>`}
if(page==='rank')out=rankingPage(p);
if(page==='partnerships')out=partnershipsPage(r);
if(page==='players')out=`<input id="search" placeholder="Поиск игрока"><div class="grid" style="margin-top:18px" id="playergrid">${[...p].sort((a, b) => {
    const aHasPhoto = Boolean(avatarUrl(a.player_id));
    const bHasPhoto = Boolean(avatarUrl(b.player_id));

    if (aHasPhoto !== bHasPhoto) {
        return Number(bHasPhoto) - Number(aHasPhoto);
    }

    return a.name.localeCompare(b.name, 'ru', {
        sensitivity: 'base',
        numeric: true
    });
}).map(x=>`<div class="card" data-name="${esc(x.name.toLowerCase())}"><div class="player-card-avatar">
    <a href="#player/${x.player_id}">
        ${playerAvatar(x,88)}
    </a>
</div>
<h3 class="player-card-name">
    <a href="#player/${x.player_id}">${esc(x.name)}</a>
</h3><p>${esc(x.username?'@'+x.username.replace(/^@/,''):'')}</p><strong>${x.ga}</strong><p>Г+А · ${x.games} игр</p></div>`).join('')}</div>`;
if(page==='profile'){let x=p.find(x=>x.player_id===player);if(x){$('title').textContent=x.name;let a=r.filter(y=>y.player_id===player);out=`<div class="profile-hero">${playerAvatar(x,128)}<div><small>ПРОФИЛЬ ИГРОКА</small><h2>${esc(x.name)}</h2><p>${esc(x.username?'@'+x.username.replace(/^@/,''):'')}</p></div><div class="hero-stat"><strong>${x.ga}</strong><span>Г+А за период</span></div></div><div class="grid">${card('Игры',x.games)}${card('Очки',x.points)}${card('Голы',x.goals)}${card('Ассисты',x.assists)}${card('Победы',x.rate===null?'—':fmt(x.rate)+'%')}${card('Хет-трики',x.hat)}</div>${profileCurrentForm(player)}${profileRegistration(r,player)}${careerChartsBlock(player)}${profileDetails(a,x)}${profileSeasonAwards(player)}${careerDynamics(player)}<section><h2>Достижения за карьеру</h2>${awardCatalog(player)}</section><section>${table([x])}</section>`}else {let career=stats(rows).find(x=>x.player_id===player);if(career){$('title').textContent=career.name;out='Нет игр в выбранном периоде.'+careerChartsBlock(player)+profileSeasonAwards(player)+careerDynamics(player)+'<section><h2>Достижения за карьеру</h2>'+awardCatalog(player)+'</section>'}else out='Игрок не найден.'}}
if(page==='achievements')out=awardCatalog();
if(page==='wrapped')out=wrappedPage(r,p);
if(page==='form')out=playerFormPage();
if(page==='registration')out=`
        <section class="latest-registration">
            <h2>⚡ Запись на последнюю игру</h2>
            <div id="latestRegistrationContent">
                ${latestRegistrationBlock()}
            </div>
        </section>
    ` + registrationPage(r);
if(page==='teams')out=teamBalancerPage();
if(page==='events')out=leagueEventsPage();
if(page==='seasonawards')out=seasonAwardsPage();
if(page==='games')out=gameHistory(r,game);
if(page==='records')out=hallOfFame(r,$('season').value);
if(page==='seasons')out=`<section><h2>Сравнение сезонов</h2>${bars(group(rows,'season').map(a=>({name:a[0].season,goals:sum(a,'goals')})),'name','goals')}</section><section>${group(rows,'season').map(a=>`<p>${esc(a[0].season)} · ${uniq(a,'game_id')} игр · ${uniq(a,'player_id')} игроков · ${sum(a,'goals')} голов</p>`).join('')}</section>`;
if(page==='compare')out=duelPage(p);
if(page==='home'){
 out+=homeFormLeaders();
 out+=homeLeagueEvents();
}
if(page==='fitness'||page==='profile'||(page==='games'&&game))out+=fitnessBlock();
$('content').innerHTML=out||'Нет данных';
if($('fitnessPanel'))initFitness();
if(page==='profile')initCareerCharts(player);
if(page==='teams')initTeamBalancer();
if(page==='partnerships')initPartnerships(r);
if(page==='registration')refreshLatestRegistration();
enhanceLeaderCards();
if($('wrappedPlayer')){
 $('wrappedPlayer').onchange=e=>{
  wrappedPlayer=+e.target.value;
  $('wrappedContent').innerHTML=wrappedDetails(r,p,wrappedPlayer);
 };
}
if($('rankMin')){$('rankMin').onchange=e=>{rankMin=+e.target.value;render()};$('rankMetric').onchange=e=>{sort=e.target.value;ascending=sort==='autogoals'||sort==='loss';render()};$('rankSearch').oninput=e=>{rankSearch=e.target.value;$('rankResults').innerHTML=rankingTable(p)}}if($('search'))$('search').oninput=e=>document.querySelectorAll('[data-name]').forEach(x=>x.hidden=!x.dataset.name.includes(e.target.value.toLowerCase()));if($('duelA')){const update=()=>{$('comparison').innerHTML=duelDetails(r,p.find(x=>x.player_id===duelA),p.find(x=>x.player_id===duelB))};$('duelA').onchange=e=>{duelA=+e.target.value;update()};$('duelB').onchange=e=>{duelB=+e.target.value;update()};update()}}
function route(){window.scrollTo(0,0);let [a,b]=location.hash.slice(1).split('/');page=a==='player'?'profile':a==='game'?'games':pages[a]?a:'home';player=a==='player'?+b:null;game=a==='game'?+b:null;render()}
const navGroups=[['Лига',[['home','⌂','Обзор'],['events','◷','События'],['games','▦','История игр'],['teams','⚽','Баланс команд']]],['Аналитика',[['rank','▤','Рейтинги'],['form','↗','Текущая форма'],['registration','⚡','Гонка за местом'],['players','♟','Игроки'],['compare','⇄','Сравнение'],['partnerships','🤝','Связки'],['fitness','♥','Физическая статистика'],['seasons','▥','Сезоны']]],['Зал славы',[['records','★','Рекорды'],['achievements','◇','Достижения'],['seasonawards','♜','Награды'],['wrapped','ϟ','Wrapped']]]];
$('nav').innerHTML=navGroups.map(([label,items])=>`<div class="nav-group"><div class="nav-label">${label}</div>${items.map(([k,i,v])=>`<button data-page="${k}"><span class="nav-icon" aria-hidden="true">${i}</span><span>${v}</span></button>`).join('')}</div>`).join('');
$('nav').onclick=e=>{const b=e.target.closest('button[data-page]');if(b)location.hash=b.dataset.page};$('season').onchange=render;document.addEventListener('click',e=>{if(e.target.dataset.sort){let k=e.target.dataset.sort;ascending=sort===k?!ascending:false;sort=k;render()}});
fetch('/api/avatars', {cache:'no-store'})
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}))
    .then(data => {
        availableAvatars = data;
        return fetch('/api/data');
    }).then(async x=>{if(!x.ok)throw Error('API недоступен');return x.json()}).then(d=>{rows=d.rows;let periods=[...new Set(rows.map(x=>x.season))].reverse(),years=[...new Set(rows.map(x=>x.played_at.slice(0,4)))].reverse();$('season').innerHTML=['all',...new Set([d.current_season,...periods,...years])].map(x=>`<option value="${esc(x)}">${x==='all'?'Все время':esc(x)}</option>`).join('');$('season').value=d.current_season;window.onhashchange=route;route()}).catch(e=>$('content').textContent='Не удалось загрузить статистику. Проверьте подключение к базе данных.');


/* GLOBAL SEARCH */

let globalSearchItems = [];
let globalSearchSelected = 0;

function searchNormalize(value) {
    return String(value ?? '')
        .toLowerCase()
        .replace(/ё/g,'е')
        .trim();
}

let globalSearchCache = null;
let globalSearchCacheSource = null;

function buildGlobalSearchIndex() {
    if (
        globalSearchCache !== null &&
        globalSearchCacheSource === rows
    ) {
        return globalSearchCache;
    }

    const items = [];

    for (const p of stats(rows)) {
        items.push({
            type:'Игроки',
            title:p.name,
            subtitle:[
                p.username ? '@'+p.username.replace(/^@/,'') : '',
                `${p.games} игр`,
                `${p.ga} Г+А`
            ].filter(Boolean).join(' · '),
            keywords:`${p.name} ${p.username || ''}`,
            route:`player/${p.player_id}`,
            icon:playerAvatar(p,42),
            all:true
        });
    }

    for (const match of group(rows,'game_id')) {
        const x = match[0];

        const date = x.played_at
            .split('-').reverse().join('.');

        items.push({
            type:'Игровые дни',
            title:date,
            subtitle:`${match.length} игроков · ${sum(match,'goals')} голов`,
            keywords:`${date} ${x.played_at} игра матч футбол ${x.season}`,
            route:`game/${x.game_id}`,
            icon:'⚽',
            all:true
        });
    }

    const aliases = {
        home:'главная обзор статистика',
        rank:'рейтинг таблица лидеры топ',
        players:'игроки участники футболисты',
        games:'игры матчи история календарь',
        records:'рекорды зал славы',
        compare:'сравнение дуэль versus',
        partnerships:'связки партнеры пары команды химия',fitness:'часы гармин пульс шаги нагрузка',
        seasons:'сезоны годы',
        achievements:'ачивки достижения награды',
        wrapped:'wrapped итоги карточка экспорт',
        form:'форма последние игры',
        events:'события новости лента',
        seasonawards:'награды сезона кубки',
        registration:'регистрация скорость очередь запись гонка'
    };

    for (const [route,title] of Object.entries(pages)) {
        items.push({
            type:'Разделы сайта',
            title,
            subtitle:'Перейти в раздел',
            keywords:`${title} ${aliases[route] || ''}`,
            route,
            icon:'↗'
        });
    }

    try {
        const data = buildAwardData();
        const seen = new Set();

        for (const player of data.players || []) {
            for (const award of player.earned || []) {
                const name = award.name || award.title;

                if (!name || seen.has(name)) continue;
                seen.add(name);

                items.push({
                    type:'Достижения',
                    title:name,
                    subtitle:'Каталог достижений',
                    keywords:`${name} ${award.description || ''} ${award.tier || ''}`,
                    route:'achievements',
                    icon:esc(award.icon || '🏆')
                });
            }
        }
    } catch(error) {
        console.warn('Search awards:',error);
    }

    globalSearchCache = items;
    globalSearchCacheSource = rows;

    return items;
}

function globalSearchOpen() {
    if (!document.getElementById('globalSearchModal')) {
        initGlobalSearch();
    }

    globalSearchItems = buildGlobalSearchIndex();

    $('globalSearchModal').hidden = false;
    $('globalSearchInput').value = '';

    globalSearchSelected = 0;
    globalSearchRender();

    requestAnimationFrame(()=>$('globalSearchInput').focus());
}

function globalSearchClose() {
    const modal = $('globalSearchModal');
    if (modal) modal.hidden = true;
}

function globalSearchResults() {
    const query = searchNormalize(
        $('globalSearchInput').value
    );

    if (!query) {
        return globalSearchItems
            .filter(x=>x.type==='Разделы сайта')
            .slice(0,8);
    }

    const words = query.split(/\s+/);

    return globalSearchItems.map(x=>{
        const title = searchNormalize(x.title);
        const text = searchNormalize(x.keywords);

        if (!words.every(word=>text.includes(word))) {
            return null;
        }

        let score = 10;

        if (title===query) score+=100;
        else if (title.startsWith(query)) score+=60;
        else if (title.includes(query)) score+=30;

        if (x.type==='Игроки') score+=5;

        return {...x,score};

    }).filter(Boolean)
      .sort((a,b)=>b.score-a.score)
      .slice(0,20);
}

function globalSearchRender() {
    const results = globalSearchResults();

    globalSearchSelected = Math.max(
        0,
        Math.min(globalSearchSelected,results.length-1)
    );

    if (!results.length) {
        $('globalSearchResults').innerHTML=`
            <div class="global-search-empty">
                <strong>Ничего не найдено</strong>
                <p>Попробуй другое имя, дату или название раздела.</p>
            </div>`;
        return;
    }

    let previousType = '';

    $('globalSearchResults').innerHTML=results.map((x,i)=>{
        const label = previousType!==x.type
            ? `<div class="global-search-category">${esc(x.type)}</div>`
            : '';

        previousType=x.type;

        return label+`
            <button class="global-search-result
                ${i===globalSearchSelected?'selected':''}"
                data-search-index="${i}"
                type="button">

                <span class="global-search-icon">
                    ${x.icon}
                </span>

                <span class="global-search-text">
                    <strong>${esc(x.title)}</strong>
                    <small>${esc(x.subtitle)}</small>
                </span>

                <span class="global-search-arrow">↗</span>
            </button>`;
    }).join('');

    const selected = document.querySelector(
        '.global-search-result.selected'
    );

    if (selected) {
        selected.scrollIntoView({block:'nearest'});
    }
}

function globalSearchGo(index) {
    const item = globalSearchResults()[index];
    if (!item) return;

    if (item.all && $('season')) {
        $('season').value='all';
    }

    globalSearchClose();

    if (location.hash==='#'+item.route) {
        route();
    } else {
        location.hash=item.route;
    }
}

function initGlobalSearch() {
    if ($('globalSearchModal')) return;

    document.body.insertAdjacentHTML('beforeend',`
        <div id="globalSearchModal"
             class="global-search-modal"
             hidden>

            <div class="global-search-backdrop"></div>

            <div class="global-search-dialog"
                 role="dialog"
                 aria-modal="true"
                 aria-label="Поиск по сайту">

                <div class="global-search-header">
                    <span>⌕</span>

                    <input id="globalSearchInput"
                        placeholder="Игрок, дата, раздел..."
                        autocomplete="off">

                    <button type="button"
                        id="globalSearchClose">Esc</button>
                </div>

                <div id="globalSearchResults"></div>

                <div class="global-search-footer">
                    <span>↑ ↓ Выбор</span>
                    <span>↵ Открыть</span>
                    <span>Esc Закрыть</span>
                </div>
            </div>
        </div>
    `);

    const trigger = document.createElement('button');
    trigger.id='globalSearchTrigger';
    trigger.type='button';
    trigger.innerHTML='<span>⌕</span><span>Поиск</span><kbd>⌘ K</kbd>';
    trigger.setAttribute('aria-label','Поиск по сайту');
    trigger.onclick=globalSearchOpen;

    document.body.appendChild(trigger);

    $('globalSearchInput').oninput=()=>{
        globalSearchSelected=0;
        globalSearchRender();
    };

    $('globalSearchClose').onclick=globalSearchClose;

    document.querySelector('.global-search-backdrop')
        .onclick=globalSearchClose;

    $('globalSearchResults').onclick=e=>{
        const button=e.target.closest('[data-search-index]');
        if (button) globalSearchGo(+button.dataset.searchIndex);
    };

    document.addEventListener('keydown',e=>{
        if ((e.metaKey || e.ctrlKey) &&
            e.key.toLowerCase()==='k') {

            e.preventDefault();

            if ($('globalSearchModal').hidden) {
                globalSearchOpen();
            } else {
                globalSearchClose();
            }
            return;
        }

        if ($('globalSearchModal').hidden) return;

        if (e.key==='Escape') {
            e.preventDefault();
            globalSearchClose();
        }

        if (e.key==='ArrowDown' || e.key==='ArrowUp') {
            e.preventDefault();

            const count=globalSearchResults().length;
            if (!count) return;

            globalSearchSelected=(
                globalSearchSelected +
                (e.key==='ArrowDown'?1:-1) +
                count
            )%count;

            globalSearchRender();
        }

        if (e.key==='Enter') {
            e.preventDefault();
            globalSearchGo(globalSearchSelected);
        }
    });
}

initGlobalSearch();

