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
const baseline=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('reference-6996335/saison.json.gz')));
assert.deepEqual(games.map(g=>[g.seed,...g.clubs]),baseline.map(g=>[g.seed,...g.clubs]));
const effects={};
for(const g of games){
 for(const f of g.effects)effects[f.type]=(effects[f.type]||0)+1;
 const events=g.events.filter(e=>e.action!=='tackle');
 let start=0,source='Engagement',score=[0,0];
 for(const [i,e] of events.entries()){
  const prev=events[i-1];
  const k=e.kind||e.action;
  counts[k]=(counts[k]||0)+1;
  if(e.action==='take'&&(!prev||prev.side!==e.side||prev.action==='BUT !')){
   start=i;source=(!prev||prev.action==='BUT !')?'Engagement':'Récupération';
  }
  if(['HORS-JEU','TOUCHE','SIX MÈTRES','CORNER','COUP FRANC','PENALTY'].includes(e.action)){
   start=i-1;source=e.action;
   assert.equal(prev.action,'take');
  }
  if(e.action==='shot'){
   const next=events[i+1];
   const impact=g.effects.find(f=>f.frame>=e.frame&&f.frame<=(next?.frame??Infinity)&&['POTEAU','BARRE','PARADE','DÉVIATION','SAUVETAGE'].includes(f.type));
   const out=next?.action==='take'&&events[i+2]?.frame===next.frame&&['CORNER','SIX MÈTRES','TOUCHE'].includes(events[i+2].action);
   const issue=impact?.type||(out?'Sortie directe':next?.action!=='take'?next?.action||'Fin du match':
    next.side===e.side?'Reprise':next.i?'Adversaire de champ':'Gardien adverse');
   shots.push({technique:e.technique||'',poste:roles[e.i],zone:range(distance(e)),...point(e),goal:next?.action==='BUT !'&&next.side===e.side,issue});
  }
  if(e.action!=='BUT !')continue;
  const now=e.score.split('-').map(Number),team=now[0]!==score[0]?0:1;
  score[team]++;assert.deepEqual(score,now);
  const csc=team!==e.side;
  const deflected=g.effects.some(f=>f.frame>=prev.frame&&f.frame<=e.frame&&f.type==='DÉVIATION');
  const dribble=g.effects.some(f=>f.frame>=events[start].frame&&f.frame<=prev.frame&&f.type==='ÉLIMINATION'&&f.side===team);
  const seq=events.slice(start,i),first=seq[0];
  const passes=seq.filter((x,j)=>x.kind&&seq[j+1]?.action==='take'&&seq[j+1].i!==x.i&&seq[j+1].side===x.side);
  const assist=passes.at(-1),control=seq.at(-2);
  const delay=prev.time-first.time;
  const d=distance(prev);
  const progress=(prev.x-first.x)*(prev.side?-1:1)*105/1440;
  const set=delay<=8&&passes.length<=3;
  const phase=prev.restart==='penalty'?'Penalty':prev.restart==='free'?'Coup franc direct':
   source==='COUP FRANC'&&set?'Suite de coup franc':source==='CORNER'&&set?'Corner':source==='HORS-JEU'&&set?'Coup franc indirect':
   source==='TOUCHE'&&set?'Touche':source==='Récupération'&&delay<=10&&progress>=30?'Contre-attaque':
   source==='Récupération'&&delay<=5?'Récupération rapide':'Attaque placée';
  const delivery=assist?({cutback:'Retrait',cross:'Centre',through:'Profondeur',return:'Retour de une-deux',give:'Appui',overlap:'Dédoublement',pass:'Passe classique'})[assist.kind]:'Sans passe';
  goals.push({match:g.teams.join(' – '),seed:g.seed,frame:e.frame,minute:Math.ceil(e.time/2),score:e.score,club:g.teams[team],
   technique:prev.technique||'',tete:!!prev.header,reprise:!!prev.rebound,deflected,dribble,
   buteur:e.name,poste:csc?'CSC':roles[e.i],distance:+d.toFixed(1),zone:range(d),...point(prev),
   passeur:csc||prev.rebound?'—':assist?.name||'—',derniere:csc?'CSC':prev.rebound?'Second ballon':delivery,phase,origine:source,secondes:+delay.toFixed(2),passes:passes.length,
   construction:passes.length>=2?'Collective':passes.length===1?'Duo':'Solo / récupération',
   echange:oneTwos(seq)?'Avec une-deux':'Sans une-deux',
   finition:csc?'CSC':prev.action!=='shot'?'Sans tir':control.action==='take'&&prev.time-control.time<=.2?'En première intention':'Après contrôle',
   conduite:control.action==='take'?+(Math.hypot(prev.x-control.x,prev.y-control.y)*105/1440).toFixed(1):0,
   trajet:seq.filter(x=>x.action==='take').map(x=>x.name).join(' → ')});
 }
 assert.deepEqual(score,g.score);
}
const totals={effects,headers:goals.filter(g=>g.tete).length,rebounds:goals.filter(g=>g.reprise).length,
 afterDribble:goals.filter(g=>g.dribble).length,deflected:goals.filter(g=>g.deflected).length,matches:games.length,goals:goals.length,shots:shots.length,events:counts,shotsByRole:count(shots,'poste'),shotsByZone:count(shots,'zone')};
totals.issues=count(shots,'issue');
for(const key of ['poste','zone','derniere','phase','origine','construction','echange','finition'])totals[key]=count(goals,key);
console.log(totals);
const {totals:previous,shots:oldShots}=JSON.parse(fs.readFileSync('reference-6996335/buts.json'));
for(const [stats,list] of [[previous,oldShots],[totals,shots]]){
 stats.converted=count(list.filter(s=>s.goal),'zone');
 stats.strikeRate=(100*list.filter(s=>s.goal).length/list.length).toFixed(1).replace('.',',')+' %';
}
function outcomes(fixtures){
 const metrics={};
 const inc=key=>metrics[key]=(metrics[key]||0)+1;
 for(const g of fixtures){
  const ev=g.events.filter(e=>e.action!=='tackle');
  const total=g.score[0]+g.score[1];
  if(!total)inc('nil');
  if(total>=4)inc('festival');
  if(Math.min(...g.score)>0)inc('both');
  const times=[0,...ev.filter(e=>e.action==='shot').map(e=>e.time),180];
  if(times.some((t,i)=>i&&t-times[i-1]>=60))inc('quiet');
  const at75=ev.filter(e=>e.time<=150).at(-1).score.split('-').map(Number);
  if(Math.abs(at75[0]-at75[1])===1){
   inc('behind');
   if(!ev.some(e=>e.time>150&&e.action==='shot'&&at75[e.side]<at75[1-e.side]))inc('silent');
  }
  let first=null,origin='';
  for(let i=0;i<ev.length;i++){
   const e=ev[i],prev=ev[i-1];
   if(prev?.kind==='pass'){
    inc('simple');
    if(e.action==='take'&&e.frame===prev.frame&&e.side!==prev.side)inc('instant');
   }
   if(e.action==='take'&&(!prev||prev.side!==e.side||prev.action==='BUT !')){
    first=e;origin=!prev||prev.action==='BUT !'?'Engagement':'Récupération';
   }
   if(['HORS-JEU','TOUCHE','SIX MÈTRES','CORNER','COUP FRANC','PENALTY'].includes(e.action)){
    first=prev;origin=e.action;
   }
   if(e.action!=='shot')continue;
   if(e.restart==='penalty')inc('penaltyShots');
   if(origin==='Récupération'&&e.time-first.time<=10&&(e.x-first.x)*(e.side?-1:1)*105/1440>=30)inc('counterShots');
   if(origin==='CORNER'&&e.time-first.time<=8)inc('cornerShots');
  }
 }
 return metrics;
}
Object.assign(totals,outcomes(games));Object.assign(previous,outcomes(baseline));
for(const stats of [totals,previous]){
 stats.cornerRate=(100*(stats.phase.Corner||0)/Math.max(stats.events.CORNER,1)).toFixed(1).replace('.',',')+' %';
 stats.goalsPerMatch=(stats.goals/stats.matches).toFixed(2).replace('.',',');
}
const data=JSON.stringify({totals,goals,shots,previous});
fs.writeFileSync('buts.json',data);
const fields=Object.keys(goals[0]);
const csv=[fields,...goals.map(g=>fields.map(k=>g[k]))].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');
fs.writeFileSync('Buteurs.csv','\uFEFF'+csv);
const template=fs.readFileSync('rapport-modele.html','utf8');
fs.writeFileSync('Sensible-Astra-Spectacle.html',template.replace('/*DATA*/null',()=>data.replaceAll('<','\\u003c')));
