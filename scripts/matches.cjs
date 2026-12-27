const path=require('node:path');
const root=path.resolve(__dirname,'..');
// Run with node scripts/matches.cjs from the game directory. Each match has its own seed.
const fs=require('node:fs');
const stub={value:0,style:{},classList:{toggle(){}},prepend(){},createElement(){return {}},addEventListener(){},showModal(){this.open=true}};
const doc={...stub,querySelector:()=>stub};
const source=['teams.js','game.js'].map(f=>fs.readFileSync(path.join(root,'src',f),'utf8')).join('\n');
function simulate(home,away,seed){
 sound=false;spectator=true;clubs=[home,away];
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const startSeed=seed;
 let events=[],effects=[],frame=0;
 incident=(type,p,detail)=>effects.push({frame,type,detail,name:p?.name,side:p?.side,x:Math.round(ball.x),y:Math.round(ball.y)});
 const record=(action,p)=>events.push({action,frame,time:elapsed,side:p.side,i:p.i,name:p.name,x:Math.round(p.x),y:Math.round(p.y),score:score.join('-')});
 const get=take,give=pass,kick=shoot,pause=stoppage,slide=tackle;
 take=p=>{
  record('take',p);
  if(owner&&owner.side!==p.side)events.at(-1).wonFrom=owner.name;
  get(p);
 };
 tackle=p=>{slide(p);if(p.slide>0)record('tackle',p)};
 pass=(high,kind,target)=>{
  record(high?'lob':'pass',owner);
  give(high,kind,target);
  if(offside&&receiver)events.at(-1).beyond=(receiver.x-offside.line)*receiver.dir;
  Object.assign(events.at(-1),{kind:passKind,target:receiver?.name,tx:passTarget?.x,ty:passTarget?.y,rx:receiver?.x,ry:receiver?.y});
 };
 shoot=power=>{
  record('shot',owner);
  const event=events.at(-1);
  if(restart)event.restart=restart;
  if(owner.aerial&&possessionTime<.2)event.header=true;
  if(owner.rebound)event.rebound=true;
  kick(power);event.technique=ball.technique;
 };
 stoppage=(name,side)=>{
  record(name,last);
  if(name==='HORS-JEU')events.at(-1).review=ball.review;
  pause(name,side);
 };
 newMatch();begin();
 while(state!=='end'&&frame<30000){
  frame++;step(1/120);
 }
 if(state!=='end')throw Error('Match bloqué');
 return {clubs,teams:clubs.map(i=>teams[i].code),seed:startSeed,score,events,effects,frame};
}
function chances(match){
 const {events}=match;
 let seq=null,passer=null;
 const list=[];
 events.forEach((e,i)=>{
  if(e.action==='tackle')return;
  if(e.action==='take'){
   if(!e.i)seq={side:e.side,first:i,passes:0};
   else if(seq?.side!==e.side)seq=null;
   else if(passer&&passer.i!==e.i)seq.passes++;
   else seq=null;
   passer=null;
  }else if(['pass','lob'].includes(e.action)){
   passer=e;
  }else if(e.action==='shot'&&seq){
   const start=events[seq.first],end=events.slice(i+1).find(r=>r.action!=='tackle');
   if(end)list.push({...seq,duration:((e.frame-start.frame)/120).toFixed(1),from:start.frame,to:end.frame,shot:e.frame,end:end.action==='take'?end.i?'block':'save':end.action,keeper:start.name,shooter:e.name});
   seq=null;
  }else if(!['pass','lob','SIX MÈTRES'].includes(e.action))seq=null;
 });
 return list;
}
// Count completed exchanges from touches, independently of tactical labels.
// The same measure can also be applied to matches played by the older AI.
function oneTwos(events){
 const play=events.filter(e=>e.action!=='tackle');
 return play.filter((end,i)=>{
  if(i<3||end.action!=='take')return false;
  const [start,control,back]=play.slice(i-3,i);
  return start.action==='pass'&&control.action==='take'&&back.action==='pass'
   &&start.side===end.side&&control.side===end.side&&back.side===end.side
   &&start.i===end.i&&control.i===back.i&&control.i!==start.i
   &&back.frame-control.frame<90&&(end.x-start.x)*(end.side?-1:1)>35;
 }).length;
}
const run=new Function('document','window','localStorage',source+'\nreturn ('+simulate.toString()+')');
function play(a,b,seed){
 stub.open=false;
 return run(doc,stub,{getItem(){},setItem(){}})(a,b,seed);
}
module.exports={play,oneTwos};
if(require.main===module){
fs.mkdirSync(path.join(root,'reports'),{recursive:true});
const games=[];
for(const [a,b] of [[0,1],[4,5],[6,7],[2,3],[13,14],[11,12]]){
 const game=play(a,b,716+a);
 game.chances=chances(game);games.push(game);
 const stats=['shot','overlap','through','give','return','cross','tackle','duel','HORS-JEU'].map(k=>k+' '+game.events.filter(e=>k==='duel'?e.wonFrom:(e.kind||e.action)===k).length);
 console.log(game.teams.join(' '),game.score,stats.join(' / '),' / une-deux',oneTwos(game.events));
}
fs.writeFileSync(path.join(root,'reports','simulations.json'),JSON.stringify(games));
}
