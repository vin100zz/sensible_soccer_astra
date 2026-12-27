// Run node saison.cjs, then node bilan.cjs. No third-party dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict');
const games=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('saison.json.gz')));
const {oneTwos}=require('./matches.cjs');
const roles=['Gardien','Latéral','Défenseur central','Défenseur central','Latéral','Relayeur / offensif','Milieu défensif','Relayeur / offensif','Ailier','Ailier','Avant-centre'];
const distance=e=>Math.hypot((e.side?80:1520)-e.x,520-e.y)*105/1440;
const goals=[],shots=[],counts={};
const zones=['Moins de 11 m','11 à moins de 18 m','18 m et plus'];
const range=d=>zones[d<11?0:d<18?1:2];
const point=e=>({x:+((e.side?e.x-80:1520-e.x)*105/1440).toFixed(2),y:+((e.y-520)*(e.side?-1:1)*105/1440).toFixed(2)});
function count(rows,k){
 const out={};
 for(const r of rows)out[r[k]]=(out[r[k]]||0)+1;
 return out;
}
assert.equal(new Set(games.map(g=>g.clubs.slice().sort((a,b)=>a-b).join('-'))).size,120);
assert.equal(games.length,120);
for(const g of games){
 const events=g.events.filter(e=>e.action!=='tackle');
 let start=0,source='Engagement',score=[0,0];
 for(const [i,e] of events.entries()){
  const prev=events[i-1];
  const k=e.kind||e.action;
  counts[k]=(counts[k]||0)+1;
  if(e.action==='take'&&(!prev||prev.side!==e.side||prev.action==='BUT !')){
   start=i;source=(!prev||prev.action==='BUT !')?'Engagement':'Récupération';
  }
  if(['HORS-JEU','TOUCHE','SIX MÈTRES','CORNER'].includes(e.action)){
   start=i-1;source=e.action;
   assert.equal(prev.action,'take');
  }
  if(e.action==='shot'){
   const next=events[i+1];
   const issue=next?.action!=='take'?next?.action||'Fin du match':
    next.side===e.side?'Reprise':next.i?'Adversaire de champ':'Gardien adverse';
   shots.push({poste:roles[e.i],zone:range(distance(e)),...point(e),goal:issue==='BUT !',issue});
  }
  if(e.action!=='BUT !')continue;
  const now=e.score.split('-').map(Number),team=now[0]!==score[0]?0:1;
  score[team]++;assert.deepEqual(score,now);
  const csc=team!==prev.side;
  const seq=events.slice(start,i),first=seq[0];
  const passes=seq.filter((x,j)=>x.kind&&seq[j+1]?.action==='take'&&seq[j+1].i!==x.i&&seq[j+1].side===x.side);
  const assist=passes.at(-1),control=seq.at(-2);
  const delay=prev.time-first.time;
  const d=distance(prev);
  const progress=(prev.x-first.x)*(prev.side?-1:1)*105/1440;
  const set=delay<=8&&passes.length<=3;
  const phase=source==='CORNER'&&set?'Corner':source==='HORS-JEU'&&set?'Coup franc indirect':
   source==='TOUCHE'&&set?'Touche':source==='Récupération'&&delay<=10&&progress>=30?'Contre-attaque':
   source==='Récupération'&&delay<=5?'Récupération rapide':'Attaque placée';
  const delivery=assist?({cross:'Centre',through:'Profondeur',return:'Retour de une-deux',give:'Appui',overlap:'Dédoublement',pass:'Passe classique'})[assist.kind]:'Sans passe';
  goals.push({match:g.teams.join(' – '),seed:g.seed,frame:e.frame,minute:Math.ceil(e.time/2),score:e.score,club:g.teams[team],
   buteur:e.name,poste:csc?'CSC':roles[e.i],distance:+d.toFixed(1),zone:range(d),...point(prev),
   passeur:assist?.name||'—',derniere:delivery,phase,origine:source,secondes:+delay.toFixed(2),passes:passes.length,
   construction:passes.length>=2?'Collective':passes.length===1?'Duo':'Solo / récupération',
   echange:oneTwos(seq)?'Avec une-deux':'Sans une-deux',
   finition:csc?'CSC':prev.action!=='shot'?'Sans tir':control.action==='take'&&prev.time-control.time<=.2?'En première intention':'Après contrôle',
   conduite:control.action==='take'?+(Math.hypot(prev.x-control.x,prev.y-control.y)*105/1440).toFixed(1):0,
   trajet:seq.filter(x=>x.action==='take').map(x=>x.name).join(' → ')});
 }
 assert.deepEqual(score,g.score);
}
const totals={matches:games.length,goals:goals.length,shots:shots.length,events:counts,shotsByRole:count(shots,'poste'),shotsByZone:count(shots,'zone')};
totals.issues=count(shots,'issue');
for(const key of ['poste','zone','derniere','phase','origine','construction','echange','finition'])totals[key]=count(goals,key);
console.log(totals);
const data=JSON.stringify({totals,goals,shots});
fs.writeFileSync('buts.json',data);
const fields=Object.keys(goals[0]);
const csv=[fields,...goals.map(g=>fields.map(k=>g[k]))].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');
fs.writeFileSync('Buteurs.csv','\uFEFF'+csv);
const template=fs.readFileSync('rapport-modele.html','utf8');
fs.writeFileSync('Astra-Kick-Bilan.html',template.replace('/*DATA*/null',()=>data.replaceAll('<','\\u003c')));
