// Run with node matches.cjs from the game directory. Each match has its own seed.
const fs=require('node:fs');
const stub={value:0,style:{},classList:{toggle(){}},prepend(){},createElement(){return {}},addEventListener(){},showModal(){this.open=true}};
const doc={...stub,querySelector:()=>stub};
const source=['teams.js','game.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
function simulate(home,away,seed){
 sound=false;spectator=true;clubs=[home,away];
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const startSeed=seed;
 let events=[],frame=0;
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
 shoot=power=>{record('shot',owner);kick(power)};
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
 return {clubs,teams:clubs.map(i=>teams[i].code),seed:startSeed,score,events,frame};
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
const run=new Function('document','window','localStorage',source+'\nreturn ('+simulate.toString()+')');
let games=[];
for(const [a,b] of [[0,1],[4,5],[6,7],[2,3],[13,14],[11,12]]){
 stub.open=false;
 const game=run(doc,stub,{getItem(){},setItem(){}})(a,b,716+a);
 game.chances=chances(game);games.push(game);
 const stats=['shot','overlap','through','cross','tackle','duel','HORS-JEU'].map(k=>k+' '+game.events.filter(e=>k==='duel'?e.wonFrom:(e.kind||e.action)===k).length);
 console.log(game.teams.join(' '),game.score,stats.join(' / '));
}
fs.writeFileSync('simulations.json',JSON.stringify(games));
