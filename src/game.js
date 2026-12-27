"use strict";
const $=s=>document.querySelector(s), modal=$('dialog'), keys=new Set();
// World coordinates are independent of the 1200 × 640 display.
const L=80,R=1520,T=55,B=985,C=(T+B)/2,mid=(L+R)/2,post=53;
const circle=125,areaDepth=226,areaHalf=276;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const unit=(x,y)=>{let n=Math.hypot(x,y)||1;return [x/n,y/n]};
const formation=[[.04,.5],[.25,.16],[.21,.39],[.21,.61],[.25,.84],[.39,.28],[.35,.50],[.39,.72],[.45,.14],[.45,.86],[.49,.5]];
let previousPass=null,vertical=true, possessionTime=0, blockX=mid, blockY=C;
let support,runner,passTarget;
let overlap,cover,route,passKind;
let wallRun=null;
let offside=null,restart=null;
// Optional observation hook for offline matches.
function incident(type,p,detail){}
const styles={
 PSG:'possession',BAR:'possession',MCI:'possession',ARS:'possession',
 OM:'ailes',BAY:'ailes',CHE:'ailes',OL:'direct',MUN:'direct',JUV:'direct',
 RMA:'transition',INT:'transition',ACM:'transition',ASM:'transition',
 LIV:'pressing',BVB:'pressing'
};
const rolesBySlot=['keeper','side','back','back','side','mid','mid','mid','wing','wing','nine'];
let benches,changes,banners,lastShot,tempo;
function urgency(side){
 return score[side]<score[1-side]?clamp((elapsed/duration*90-60)/17,0,1):0;
}
function substitute(side){
 const minute=elapsed/duration*90, due=[55,68,79][changes[side]];
 if(!due||minute<due||!owner||possessionTime<.08)return;
 let best=-Infinity,swap;
 for(const p of players){
  if(p.side!==side||!p.i||p.replacement||p===owner||p===me||p===previousPass||p===wallRun?.player||
     p.slide>0||p.stun>0||dist(p,ball)<130)continue;
  const index=benches[side].findIndex(q=>q.role===rolesBySlot[p.i]);
  if(index<0)continue;
  const need=Math.sign(score[1-side]-score[side]);
  const priority=1-p.condition+need*(p.i>=8?.12:p.i<5?-.1:0);
  if(priority>best){best=priority;swap={p,index}}
 }
 if(!swap)return;
 const {p,index}=swap,old=p.name;
 const [fresh]=benches[side].splice(index,1);
 Object.assign(p,fresh,{replacement:true,energy:1,condition:1,cool:0,jump:0,feint:null});
 changes[side]++;
 banners[side]={until:elapsed+3,text:teams[clubs[side]].code+'   ↓ '+old+'   ↑ '+p.name};
 incident('CHANGEMENT',p,old);
}
const centralMid=p=>p.i>=5&&p.i<=7;
const goalOf=p=>p.side?L:R;
const toGoal=p=>Math.abs(p.x-goalOf(p));
const wingOf=p=>p.y<C?-1:1;
let spectator=false;
const cpu=p=>spectator||p.side===1;
function setView(value){
 vertical=value;
 $('#view').textContent=vertical?'↕  Verticale':'↔  Horizontale';
 $('#stadium').classList.toggle('vertical',vertical);
 try{localStorage.setItem('astra.vertical',String(vertical))}catch{}
}
let clubs=[0,1],duration=180,level=1,score,players,me,ball,owner,last,elapsed,state,delay,notice,charge,manual,receiver,bend,aiWait,aiPlan,sound=true,audio;
function tone(freq,secs=.09,vol=.06,end=freq){
 if(!audio||!sound)return;
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.connect(g).connect(audio.destination);o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+secs);
 g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,t+secs);o.start();o.stop(t+secs);
}
function wake(){if(sound){audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}}
function updateScore(){
 $('#goals').innerHTML=score.join(' <i>–</i> ');
 let s=Math.min(5400,Math.floor(elapsed/duration*5400));
 $('time').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function newMatch(){
 score=[0,0];elapsed=lastShot=tempo=0;
 benches=clubs.map(i=>teams[i].bench.slice());changes=[0,0];banners=[];
 $('main').classList.toggle('spectator',spectator);
 let [h,a]=clubs.map(i=>teams[i]);
 const difference=kit=>Math.hypot(...[1,3,5].map(i=>parseInt(kit[0].slice(i,i+2),16)-parseInt(h.home[0].slice(i,i+2),16)));
 let away=difference(a.home)>115?a.home:a.away;
 if(difference(away)<105)away=[...away],away[0]=away[2]=away[3]=difference(['#ffffff'])>220?'#ffffff':'#261647';
 players=[h,a].flatMap((t,side)=>{
  let button=$(side?'#away':'#home');button.innerHTML='<img alt="" src="assets/badges/'+t.id+'.png">'+'<span>'+(t.code==='PSG'?'Paris SG':t.name)+'</span>';
  button.title=t.name+' • '+styles[t.code]+' • Choisir les équipes';
  return t.players.map((p,i)=>({...p,i,side,style:styles[t.code],condition:1,dir:side?-1:1,kit:i?(side?away:h.home):side?['#ff7623','#422033','#312240','#ff7928']:['#ffce17','#34274a','#241a38','#ffd118']}));
 });
 updateScore();kickoff(0);
}
function resetBall(x,y){wallRun=offside=restart=null;last=previousPass=passTarget=null;ball={x,y,z:0,vx:0,vy:0,vz:0,spin:0,age:0};owner=receiver=null;charge=-1;bend=manual=0}
function kickoff(side){
 resetBall(mid,C);blockX=mid;blockY=C;
 for(let p of players){
  let [u,v]=formation[p.i];if(p.i===10&&p.side!==side)u=.397;
  Object.assign(p,{up:false,lastSave:-Infinity,x:L+(p.side?1-u:u)*(R-L),y:T+v*(B-T),fx:p.dir,fy:0,vx:0,vy:0,slide:0,stun:0,cool:0,run:0,energy:1,shifting:false,jump:0});
 }
 me=players[10];take(players[10+11*side]);
 if(spectator)select(owner);
 state=side||(spectator&&elapsed>0)?'play':'ready';
 $('#start').hidden=state!=='ready';
}
function begin(){
 wake();if(state==='end')newMatch();
 if(state==='ready'){state='play';$('#start').hidden=true;tone(1700,.29,.05,2140)}
}
function select(p){if(me!==p){me=p;charge=-1}}
function take(p){
 // Keep the transition alive across passes, only after an actual turnover.
 if(last&&last.side!==p.side){
  const cover=players.filter(q=>q.side!==p.side&&q.i&&(q.x-p.x)*p.dir>0).length;
  ball.breakUntil=cpu(p)&&toGoal(p)>460&&cover<=(p.style==='transition'?8:7)?elapsed+(p.style==='transition'?9:7.6):0;
 }
 p.feint=null;
 p.aerial=!ball.shot&&!ball.loose&&ball.z>12&&ball.z<=26&&ball.vz<0&&passKind==='cross'&&last?.side===p.side;
 p.rebound=!!ball.loose;
 p.firstTime=(!p.aerial&&!ball.shot&&last?.side===p.side&&ball.z>2)?
  (elapsed-ball.bounce<.19?'DEMI-VOLÉE':ball.vz<0?'VOLÉE':null):null;
 ball.loose=ball.shot=ball.touch=ball.scorer=ball.corner=ball.penDive=null;
 ball.indirect=false;
 offside=restart=null;
 const received=receiver===p?passKind:null;
 if(received!=='give')wallRun=null;
 previousPass=!owner&&last?.side===p.side&&last!==p?last:null;
 possessionTime=0;owner=last=p;p.control=.45;receiver=null;manual=bend=0;charge=-1;
 ball.vx=ball.vy=ball.z=ball.vz=ball.spin=0;
 if(!p.side)select(p);
 aiWait=p.i?.57+Math.random()*.43:.78;aiPlan=Math.random();
 if(!previousPass){
  const choice=cpu(p)?Math.random():aiPlan;
  const wide=p.style==='ailes'?.42:p.style==='possession'?.13:.21;
  route=choice<wide?'wing':choice<wide+(p.style==='direct'?.56:p.style==='possession'?.18:.32)?'depth':'combine';
 }
 if(ball.breakUntil>elapsed){route='depth';aiWait*=.45}
 p.received=received;
 if(centralMid(p)&&p.Creativity+p.Passing>=30)aiWait*=.81;
 if(cpu(p)&&tempo>0){
  aiWait*=1-.42*tempo;
  if(toGoal(p)>440&&aiPlan<tempo*.65)route='depth';
 }
 // Assign the runs once per touch to avoid switching roles mid-run.
 const mates=players.filter(q=>q.side===p.side&&q!==p&&q.stun<=0&&q.i);
 const nearest=list=>list.sort((a,b)=>dist(p,a)-dist(p,b))[0];
 support=nearest(mates.filter(q=>q.i>=5&&q.i<=7));
 runner=nearest(mates.filter(q=>q.i>=8));
 const wide=Math.abs(p.y-C)>165;
 if(wide&&p.i!==10)runner=mates.find(q=>q.i===10)||runner;
 // A midfielder or full-back sprints past the ball on the outside.
 overlap=null;
 if(wide&&toGoal(p)<910&&toGoal(p)>325&&received!=='overlap'&&(!cpu(p)||route==='wing'||aiPlan<.18)){
  overlap=nearest(mates.filter(q=>[1,4,5,7].includes(q.i)&&wingOf(q)===wingOf(p)
   &&toGoal(q)>toGoal(p)&&toGoal(q)<toGoal(p)+225));
 }
 // Keep a second defender between the central passing lane and goal.
 const presser=closest(1-p.side);
 cover=nearest(players.filter(q=>q.side!==p.side&&q!==presser&&q.i>0&&q.i<8
  &&q.stun<=0&&p.dir*(q.x-p.x)>-60&&Math.abs(q.y-C)<270));
}
function closest(side,except){
 let best,d=Infinity;
 for(let p of players)if(p.side===side&&p.i&&p!==except){
  let s=dist(p,ball)+(p.stun>0?140:0)+(p.slide>0?50:0);
  if(s<d){best=p;d=s}
 }
 return best;
}
function aim(){
 const dx=+keys.has('ArrowRight')-keys.has('ArrowLeft'),dy=+keys.has('ArrowDown')-keys.has('ArrowUp');
 return vertical?unit(dy,-dx):unit(dx,dy);
}
// Compare signed distances in the direction of attack. The keeper counts
// like any other opponent, even when he has come off his line.
function offsideLine(p){
 let first=-Infinity,second=-Infinity;
 for(const r of players)if(r.side!==p.side){
  const pos=p.dir*r.x;
  if(pos>=first){second=first;first=pos}
  else if(pos>second)second=pos;
 }
 return p.dir*Math.max(p.dir*mid,p.dir*ball.x,second);
}
function snapshotOffside(p){
 if(restart==='direct'||restart==='corner')return null;
 const line=offsideLine(p),flagged=new Map();
 for(const q of players)if(q.side===p.side&&q!==p&&(q.x-line)*p.dir>0)
  flagged.set(q,{x:q.x,y:q.y});
 return {line,flagged};
}
function launch(p,dx,dy,v,vz){
 ball.corner=restart==='corner';
 wallRun=null;
 offside=snapshotOffside(p);
 const indirect=restart==='indirect';
 restart=null;
 let [x,y]=unit(dx,dy);owner=null;last=p;charge=-1;
 Object.assign(ball,{x:p.x+x*15,y:p.y+y*15,z:1,bounce:-Infinity,technique:null,vx:v*x,vy:v*y,vz,spin:0,age:0,indirect});
 tone(174,.11,.13,43);
}
function pass(high,kind='pass',target=null){
 const p=owner;if(!p)return;
 let [x,y]=cpu(p)?[0,0]:aim(),best=-Infinity,t;
 const assisted=!x&&!y;
 const limit=offsideLine(p);
 const inThird=Math.abs((p.side?L:R)-p.x)<420;
 if(high&&assisted&&inThird&&Math.abs(p.y-C)>155)kind='cross';
 if(assisted){x=p.dir;if(high)y=(C-p.y)/150;[x,y]=unit(x,y)}
 for(let q of players){
  if(q===p||q.side!==p.side||(!q.i&&!q.up)||q.stun>0||q.slide>0)continue;
  if(target&&q!==target)continue;
  const d=dist(q,p);
  if(d<28)continue;
  const dot=((q.x-p.x)*x+(q.y-p.y)*y)/d;
  if(!assisted&&dot<.35)continue;
  // Prefer a free passing lane over a marked teammate in the same direction.
  let risk=0,space=120;
  for(const r of players)if(r.side!==p.side){
   space=Math.min(space,dist(q,r));
   const u=clamp(((r.x-p.x)*(q.x-p.x)+(r.y-p.y)*(q.y-p.y))/(d*d||1),0,1);
   if(cpu(p)&&!high&&kind==='pass'&&r.stun<=0&&dist(r,p)<52){
    const along=clamp(u*d,18,42);
    const separation=Math.hypot(r.x+r.vx*.04-p.x-along*(q.x-p.x)/d,
                                r.y+r.vy*.04-p.y-along*(q.y-p.y)/d);
    if(separation<21)risk=Math.max(risk,1.9);
   }
   if(u<.06||(high&&u>.15&&u<.8))continue;
   const gap=Math.hypot(r.x-p.x-u*(q.x-p.x),r.y-p.y-u*(q.y-p.y));
   const reach=high?35:44+Math.min(35,u*d*.16);
   risk=Math.max(risk,clamp((reach-gap)/(reach-18),0,1));
  }
  let rank=dot*420-Math.abs(d-(high?345:175))*.57-risk*78;
  if(assisted){
   const gain=(q.x-p.x)*p.dir;
   rank=dot*42+clamp(gain,-160,230)*.28+space*.55
        -Math.abs(d-(high?355:185))*.52-risk*(cpu(p)?180:265);
   if(q===previousPass)rank-=100;
   if(q===support&&!high)rank+=18;
   if(inThird){
    rank-=Math.abs(q.y-C)*(high?.84:.28);
    if(Math.abs(q.y-C)<165&&Math.abs(q.x-(p.side?L:R))<300)rank+=70;
   }
   if(cpu(p)){
    rank+=Math.random()*58+tempo*(clamp(gain,-120,270)*.43-risk*60);
    if(p.style==='possession')rank-=risk*45+d*.08;
    if(p.style==='direct')rank+=gain*.16;
    if(centralMid(p)&&p.Passing+p.Creativity>=30)rank+=space*.25-risk*32;
    if(q===runner&&gain>45)rank+=36;
    if((centralMid(q)||q.i===1||q.i===4)&&toGoal(q)<330&&Math.abs(q.y-C)<160&&space>37)rank+=125;
    if(p.i>=8&&gain< -100)rank-=45;
    if(route==='wing'&&Math.abs(q.y-C)>215&&gain>0)rank+=75;
    if(route!=='wing'&&Math.abs(q.y-C)<180&&gain>0)rank+=64;
    if(ball.breakUntil>elapsed)rank+=clamp(gain,-200,300)*.68-risk*50;
    else if(gain>48&&q.i>=8)rank+=41;
    if(route==='combine'&&q.i>=5&&q.i<=7)rank+=36;
   }
  }
  if(kind==='through')rank+=clamp((q.x-p.x)*p.dir,-200,180)+q.vx*p.dir*.9;
  if(kind==='cross')rank=space*.78-Math.abs(q.y-C)*.54-Math.abs(toGoal(q)-145)*.8-risk*55;
  if(assisted&&restart!=='direct'&&(q.x-limit)*p.dir>(cpu(p)?18:3))rank-=310;
  if(rank>best){best=rank;t=q}
 }
 const d=t?dist(p,t):high?360:210,travel=clamp(d/(high?385:350),.28,1.5);
 const deep=kind==='through'||kind==='overlap'||kind==='return';
 const lead=kind==='cross'?.86:deep&&cpu(p)?.92:t===runner?.8:.45;
 const advance=deep?p.dir*clamp(travel*(ball.breakUntil>elapsed?98:76),45,112):(t?.vx||0)*travel*lead;
 passTarget=t?{x:clamp(t.x+advance,L+16,R-16),y:clamp(t.y+t.vy*travel*lead,T+10,B-10)}:null;
 passKind=kind;
 let dx=t?passTarget.x-p.x:x*d,dy=t?passTarget.y-p.y:y*d;
 const error=(Math.random()-.5)*(21-(high?p.Crossing:p.Passing))*.008;
 let range=Math.hypot(dx,dy);
 const ground=deep?clamp(197+range*.61,230,560):clamp(233+range*.55,265,580);
 launch(p,dx-dy*error,dy+dx*error,high?clamp((range-15)/travel+18,160,590):ground,high?340*travel:0);
 if(kind==='give'&&t){
  // The passer accelerates into a different lane while the ball is in flight.
  const lane=clamp(p.y-C,-148,148);
  wallRun={player:p,x:p.x+p.dir*195,y:C+lane+(p.y>t.y?30:-30)};
 }
 receiver=t;if(t&&!p.side)select(t);
}
function canChip(p,keeper){
 const depth=toGoal(p);
 return depth>163&&depth<257&&Math.abs(p.y-C)<109&&
        depth-dist(p,keeper)>66&&Math.abs(keeper.y-C)<80;
}
function shoot(power){
 const p=owner;if(!p)return;
 const dx=goalOf(p)-p.x,range=Math.hypot(dx,C-p.y);
 const penalty=restart==='penalty',free=restart==='free',head=p.aerial&&possessionTime<.2;
 const pressure=!penalty&&!free&&dist(p,closest(1-p.side))<40;
 const keeper=players[(1-p.side)*11];
 const volley=!penalty&&!free&&possessionTime<.19&&p.firstTime;
 const open=!penalty&&!free&&!head&&!volley;
 lastShot=elapsed;
 const lob=open&&canChip(p,keeper);
 const curl=open&&!lob&&range>172&&Math.abs(p.y-C)>50&&p.Technique>=14&&power<.83;
 const skill=head?p.Heading:range>290&&!penalty?p.LongShots:p.Finishing;
 const accuracy=clamp((24-skill)/12,.48,1.5);
 const spread=(penalty?14:10+range*.095+(pressure?14:0)+(head?16:0))*accuracy;
 let target=cpu(p)?(Math.random()-.5)*94:aim()[1]*44;
 if(cpu(p)&&penalty)target=Math.sign(target)*(26+Math.abs(target)*.35);
 if(cpu(p)&&!head&&!free&&!penalty&&range<295){
  const far=keeper.y>C?-1:1;
  target=(Math.abs(keeper.y-C)>3?far:Math.sign(target))*(34+Math.abs(target)*.12);
 }
 const error=(Math.random()-.5)*spread*(.64+power*.65);
 const dy=C+target-p.y+error;
 const distance=Math.hypot(dx,dy),flight=.93;
 const v=lob?(distance-15)*1.045/flight:volley?785:head?554:free?380+power*385:490+power*410;
 const loft=lob?340*flight:volley?49:free?168+Math.random()*46:head?12:29+power*84+(range>255?Math.random()*106:0);
 const spin=curl?Math.sign(C-p.y)*1.05:0;
 launch(p,dx,dy-spin*Math.abs(dx)*distance/(2*v),v,loft);
 ball.spin=spin;
 ball.technique=lob?'LOB':curl?'ENROULÉ':volley||null;
 if(volley)ball.z=volley==='VOLÉE'?10:4;
 if(ball.technique)incident(ball.technique,p);
 if(head){ball.z=18;p.jump=.3;incident('TÊTE',p)}
 ball.shot=p;ball.scorer=p;
 ball.penDive=penalty?(Math.random()<.5?-1:1):0;
 ball.onTarget=Math.abs(target+error)<post;
 if(free)ball.spin=-Math.sign(target)*.31;
 if(!cpu(p))bend=.46;
}
function tackle(p){
 if(p.cool>0||p.stun>0||!p.i||p===owner)return;
 let [x,y]=cpu(p)?[0,0]:aim();
 if(!x&&!y)[x,y]=unit(ball.x-p.x,ball.y-p.y);
 p.fx=x;p.fy=y;p.checked=false;p.slide=.32;p.cool=1.02;tone(90,.14,.045,30);
}
function move(p,x,y,speed,dt){
 let n=Math.hypot(x,y);
 if(p.stun>0){speed=0}
 else if(p.slide>0)speed=193;
 else if(n>.01){p.fx=x/n;p.fy=y/n}else speed=0;
 const response=p.slide>0||p.stun>0?1:1-Math.exp(-dt*(p===me&&!spectator?15:7));
 p.vx+=(p.fx*speed-p.vx)*response;p.vy+=(p.fy*speed-p.vy)*response;
 if(!p.i&&!p.up){
  p.x=clamp(p.x,p.side?R-144:L+2,p.side?R-2:L+144);
  p.y=clamp(p.y,C-145,C+145);
 }
 p.run+=Math.hypot(p.vx,p.vy)*dt;
 p.x=clamp(p.x+p.vx*dt,L+2,R-2);p.y=clamp(p.y+p.vy*dt,T+2,B-2);
}
function receive(p,speed,dt){
 // Run onto a leading pass, then adjust to its actual path near the ball.
 const far=dist(p,ball)>95||ball.z>19;
 const run=passKind==='through'||passKind==='overlap'||passKind==='return';
 const lead=run&&cpu(p)?.17:.09;
 const dx=(far?passTarget.x:ball.x+ball.vx*lead)-p.x;
 const dy=(far?passTarget.y:ball.y+ball.vy*lead)-p.y;
 if(run)speed*=ball.breakUntil>elapsed?1.39:1.24;
 move(p,dx,dy,Math.min(speed,Math.hypot(dx,dy)*7),dt);
}
function clearRun(p,q,lead=62){
 if(!q||q.stun>0||q.slide>0||toGoal(q)<95||dist(p,q)<50||dist(p,q)>385)return false;
 if((q.x-offsideLine(p))*p.dir>12)return false;
 const dx=q.x+p.dir*lead-p.x,dy=q.y-p.y;
 return !players.some(r=>{
  if(r.side===p.side||r.stun>0)return false;
  const u=clamp(((r.x-p.x)*dx+(r.y-p.y)*dy)/(dx*dx+dy*dy||1),.1,1);
  return Math.hypot(r.x-p.x-dx*u,r.y-p.y-dy*u)<20+u*17;
 });
}
// Look for a short wall pass or a run between defenders before going wide.
function insideOption(p,wall){
 let best=null,score=-Infinity;
 for(const q of players){
  if(q.side!==p.side||q===p||q.i<5)continue;
  const gain=toGoal(p)-toGoal(q),width=Math.abs(q.y-C);
  if(wall){
   if(gain< -45||gain>150||dist(p,q)>235||Math.abs(q.y-p.y)<62||width>175)continue;
  }else if(gain<48||width>220||q.vx*p.dir<10)continue;
  const value=(wall?-Math.abs(gain-80):gain*.5+q.vx*p.dir)-width*.38;
  if(value>score&&clearRun(p,q,wall?0:62)){best=q;score=value}
 }
 return best;
}
function trackRun(p){
 // Read the runners' positions and velocities, including diagonal runs by a winger.
 const base=(1-p.side)*11;
 let threat=players[base+10];
 for(let i=8;i<10;i++){
  const q=players[base+i];
  if(q===owner||q.vx*p.dir>=-40||Math.abs(q.y-C)>195)continue;
  if(threat===owner||toGoal(q)-Math.abs(q.vx)*.35<toGoal(threat))threat=q;
 }
 return threat;
}
function automate(p,chase,speed,dt){
 let s=p.side,dir=p.dir,g=s?R:L,attack=(owner||last).side===s;
 const mark=!attack&&(p.i===2||p.i===3)?trackRun(p):null;
 const push=urgency(s),urgent=push>.6;
 let x,y;
 if(p===owner){
  aiWait-=dt*(1+.8*push);
  if(!p.i&&!p.up){if(aiWait<0)pass(false);return move(p,dir,0,0,dt)}
  const danger=closest(1-s),d=dist(p,danger),goal=s?L:R;
  const remaining=Math.abs(p.x-goal),wide=Math.abs(p.y-C)>160;
  const angle=Math.abs(p.y-C),range=Math.hypot(remaining,angle);
  const counter=ball.breakUntil>elapsed;
  const close=range<178,underFire=d<54;
  const chip=canChip(p,players[(1-s)*11]);
  const longChance=urgent||range<241||p.rebound||tempo>.32||p.LongShots+aiPlan*8>18;
  const penetrate=!chip&&!urgent&&!p.rebound&&range>171&&range<370&&angle<155&&
    (d>65||d>32&&aiPlan<.61||!longChance&&d>23)&&!(tempo>.35&&range<239);
  const finish=longChance&&!penetrate&&angle<165&&(close||range<221+aiPlan*60||p.rebound&&range<320||
   (range<310&&underFire&&p.Finishing+aiPlan*9>19));
  // Carry the ball into open space instead of recycling at every touch.
  const forward=(p.i>=8||centralMid(p)&&remaining<545||p.received==='overlap'||p.received==='return'||p.received==='through')&&remaining<780;
  const pressure=d<40&&dir*(danger.x-p.x)>-20;
  const useWing=wide&&(route==='wing'||p.received==='overlap'||(p.i===8||p.i===9)&&aiPlan<.15);
  const outside=wingOf(p)*(p.y-danger.y)>16;
  const drive=!counter&&useWing&&remaining>100&&(!pressure||outside||d>32);
  const carry=drive||penetrate||forward&&remaining<595&&d>35&&possessionTime<2.8||counter&&d>48&&remaining<800&&possessionTime<2.9||forward&&!pressure&&aiWait>-(remaining<440?2.4:1.25);
  const waitForRun=tempo<.55&&!urgent&&!counter&&overlap&&overlap.stun<=0&&possessionTime<3.6&&!pressure&&remaining>430;
  const canCross=useWing&&remaining<280&&players.some(q=>q.side===s&&q!==p&&q.i&&toGoal(q)<295&&Math.abs(q.y-C)<185);
  if(restart){
   if(aiWait<.35){
    if(restart==='penalty'||(restart==='free'&&range<405&&angle<214&&aiPlan<.81))shoot(.89);
    else if(restart==='corner')pass(true,'cross',players[s*11+(players[s*11].up&&aiPlan<.23?0:aiPlan<.35?2:aiPlan<.7?3:10)]);
    else pass(false);
   }
   return move(p,dir,0,0,dt);
  }
  const opportunity=chip||longChance&&!penetrate&&range<300&&angle<169&&
   (urgent||d<56&&angle<138||range<232&&possessionTime>.22||tempo>.35&&range<244);
  if(!p.aerial&&!p.rebound&&(opportunity&&possessionTime>.055||p.firstTime&&range<272&&angle<174)){
   shoot(.48+.42*Math.random());return move(p,dir,0,0,dt);
  }
  // One committed change of direction, with the defender still able to tackle.
  if(p.feint&&possessionTime-p.feint.start<1.04&&!close){
   const f=p.feint;
   if(!f.beaten&&dir*(p.x-f.marker.x)>13){
    incident('ÉLIMINATION',p);f.beaten=true;
   }
   if(!f.beaten)return move(p,dir,possessionTime-f.start<.28?f.side*1.28:-f.side*.15,speed*1.72,dt);
  }
  if(!penetrate&&!p.feint&&forward&&!finish&&!drive&&d<72&&d>30&&dir*(danger.x-p.x)>16&&aiPlan<(p.Dribbling+p.Flair-16)/32){
   p.feint={marker:danger,start:possessionTime,side:angle>118?-wingOf(p):p.y>danger.y?1:-1};
   incident('DRIBBLE',p);
   return move(p,dir,p.feint.side,speed*1.25,dt);
  }
  const trailer=remaining<280&&angle>102&&players.find(q=>q.side===s&&(centralMid(q)||q.i===1||q.i===4)&&
   toGoal(q)<323&&toGoal(q)>remaining+18&&Math.abs(q.y-C)<135&&clearRun(p,q,0));
  const inside=!drive&&!waitForRun&&!finish&&remaining<935&&(!forward||remaining>570||pressure||tempo>.55&&remaining>440)&&(!counter||remaining>505||pressure);
  const combine=inside&&!counter&&route!=='wing'&&possessionTime>.38&&p.received!=='return'&&p.received!=='give'
   &&(route==='combine'||aiPlan<.24)&&remaining>280&&Math.abs(p.y-C)<245;
  const partner=combine&&insideOption(p,true);
  const deep=inside&&!partner&&(!counter||d<95||remaining>680)&&possessionTime>(counter?.21:pressure?.24:.56)&&route!=='wing'&&insideOption(p,false);
  const back=wallRun?.player;
  if(p.aerial&&possessionTime<.2&&range<236)shoot(.6);
  else if(trailer&&possessionTime>.23&&(aiPlan<.53||underFire))pass(false,'cutback',trailer);
  else if(back&&possessionTime>.13&&possessionTime<.62&&toGoal(back)<remaining+60&&clearRun(p,back))pass(false,'return',back);
  else if(finish&&(close||p.rebound||aiWait<.43||underFire||counter)&&
    !(angle>82&&remaining>144&&d>35&&possessionTime<.76))shoot(.48+.42*Math.random());
  else if(partner)pass(false,'give',partner);
  else if(deep)pass(false,'through',deep);
  else if(canCross&&(remaining<76+aiPlan*104||pressure))pass(true,'cross');
  else if(overlap&&toGoal(overlap)<remaining-12&&clearRun(p,overlap))pass(false,'overlap',overlap);
  else if(remaining<980&&(!counter||remaining>525||pressure)&&possessionTime>.65&&runner&&toGoal(runner)<remaining-60
    &&!drive&&(route==='depth'||aiPlan<.26||pressure)&&clearRun(p,runner))pass(false,'through',runner);
  else if(!finish&&!waitForRun&&!carry&&(aiWait<0||(pressure&&possessionTime>.36))){
   if(remaining<485&&wide&&!useWing&&Math.abs(p.y-C)<240&&d>29){
    // Cut across the full-back before trying to combine.
    x=p.x+dir*66;y=C;
    return move(p,x-p.x,y-p.y,speed*1.1,dt);
   }
   pass(false);
  }
  x=goal;y=C+(aiPlan-.5)*110;speed*=forward||finish?.96:.71;
  if((penetrate||counter||(!drive||angle<235)&&forward&&remaining<585&&d>48)&&!finish&&remaining<880){
   speed*=penetrate?1.83:1.67;x=p.x+dir*178;y=C+(p.y-C)*.30;
  }
  else if(waitForRun){x=p.x+dir*80;y=C;speed*=.58}
  else if(drive){
   // Attack the outside shoulder, then turn toward the box near the byline.
   const beatMan=d<155&&dir*(danger.x-p.x)>-30;
   x=p.x+dir*(beatMan?90:165);
   y=C+wingOf(p)*(beatMan?450:remaining>265?372:320);speed*=1.48;
  }
  else if(d<105&&!finish&&dir*(danger.x-p.x)>0)y=p.y+(p.y>danger.y?180:-180);
  else if(p.received==='return'||p.received==='through'){
   x=p.x+dir*164;y=C+(p.y-C)*.35;speed*=1.22;
  }
 }else if(wallRun?.player===p&&(!owner||possessionTime<.62)){
  x=wallRun.x;y=wallRun.y;speed*=1.32;
  if(owner&&(x-offsideLine(owner))*dir>0)x=offsideLine(owner)-dir*5;
 }else if(p.up){
  if(attack&&toGoal(owner||last)<345){
   x=goalOf(p)-dir*95;y=C+44;
  }else{
   x=g+dir*22;y=C;speed*=1.46;
   if(Math.abs(p.x-g)<90)p.up=false;
  }
 }else if(!p.i){
  const rush=!attack&&owner&&Math.abs(ball.x-g)<358&&Math.abs(ball.y-C)<122&&
   dist(owner,chase)>59&&(aiPlan<.32||dist(owner,chase)>133);
  x=g+dir*(rush?98:22);y=C+clamp((ball.y-C)*.52,-41,41);
  if(Math.abs(ball.x-g)<106&&Math.abs(ball.y-C)<110&&(!attack||!owner)){x=ball.x;y=ball.y}
  speed=108+p.Reflexes*3;
  if(ball.penDive&&!ball.loose&&!attack){
   x=g+dir*6;y=C+ball.penDive*42;speed=206+p.Reflexes*4;
  }
 }else if(!owner&&ball.corner&&!ball.loose&&receiver&&[2,3,5,7,6].includes(p.i)&&
            (attack||p.cornerRead>0)){
  // Hold corner assignments instead of reverting to open-play formation.
  const man=players[last.side*11+(p.i===6?10:p.i)];
  if(attack){x=p.x;y=p.y}
  else{
   x=man.x-dir*9;y=man.y+Math.sign(ball.y-man.y)*19;
   if(ball.z<50&&ball.vz<0&&dist(p,ball)<100){
    x=ball.x+ball.vx*.052;y=ball.y+ball.vy*.052;speed*=1.24;
   }
  }
  }else if(!attack&&p!==chase&&(p.i===2||p.i===3)&&Math.abs(ball.x-g)<385&&
    (Math.abs(players[s*11].x-g)>58||Math.abs(ball.y-C)>246&&p.i===(ball.y<C?3:2))){
  // Cover the far post, then react to the actual trajectory.
  const crossing=ball.shot&&ball.vx*dir<0?ball.y+ball.vy*(g-ball.x)/ball.vx:null;
  x=g+dir*9;y=C+clamp(crossing===null?(p.i===2?-31:31):crossing-C,-post,post);speed*=1.55;
 }else if(!owner&&attack&&p.i===10&&ball.shot&&p!==chase){
  x=goalOf(p)-dir*63;y=C+clamp(ball.y-C,-54,54);speed*=1.14+p.OffTheBall*.018;
 }else if(!owner&&ball.loose&&p===chase){
  x=ball.x+ball.vx*.19;y=ball.y+ball.vy*.19;speed*=1.37;
 }else if(!owner&&p===chase&&(!receiver||!attack)){
  x=ball.x+ball.vx*.12;y=ball.y+ball.vy*.12;
  if(!attack&&receiver&&Math.abs(ball.x-g)<500){
   x=ball.x+ball.vx*.26;y=ball.y+ball.vy*.26;speed*=1.1;
  }
 }else if(owner&&!attack&&p===chase){
  const gap=dist(p,ball),depth=clamp((mid-L-Math.abs(ball.x-g))/405,0,1);
  const patience=(1-.62*tempo)*(1-push)*(p.style==='pressing'?.46:1)*[2.85,1.95,1.15][level]*(1-depth)**2;
  const contain=possessionTime<patience&&(depth<.15||gap>45)&&!(p.i<5&&depth>.3);
  const [nx,ny]=unit(g-ball.x,C-ball.y);
  x=ball.x+(contain?nx*54:owner.vx*.17);y=ball.y+(contain?ny*54:owner.vy*.17);
  speed*=contain?.47+.4*depth:.94+.22*depth;
  // Protect the inside lane before committing, then chase if beaten.
  if(owner.feint?.marker===p&&possessionTime-owner.feint.start<.35){
   // A defender who committed to the original lane needs time to turn.
   y-=owner.feint.side*(25+(20-p.Tackling)*3);speed*=.73;
  }
  const flankDuel=(p.i===1||p.i===4)&&Math.abs(ball.y-C)>250&&Math.abs(ball.x-g)>205;
  if(flankDuel&&dir*(ball.x-p.x)>0){
   y=ball.y-wingOf(owner)*(18+(20-p.Tackling)*1.7+aiPlan*10);
   speed*=.88;
  }
  const inBox=Math.abs(owner.x-g)<areaDepth&&Math.abs(owner.y-C)<areaHalf;
  if(!contain&&cpu(p)&&gap<(inBox&&Math.abs(owner.y-C)<125&&p.i<5?68:inBox?59:flankDuel?34:p.i<5?45:37)&&p.cool<=0&&Math.random()<dt*(.5+level*.35+depth*(inBox?12:p.i<5?5:2.7)))tackle(p);
 }else if(!attack&&p.i===(ball.y<C?1:4)&&Math.abs(ball.y-C)>170&&Math.abs(ball.x-g)<525){
  // The near full-back steps out to meet the winger. The centre-backs stay inside.
  x=ball.x-dir*28;y=C+(ball.y-C)*.87;
  speed*=1.14;
 }else if(!attack&&(p.i===2||p.i===3)&&Math.abs(ball.x-g)<585&&
           (p.i===2)===(mark.y<C)&&mark!==owner){
  // Follow the forward's actual run, without knowing the pass destination.
  const burst=clamp(-mark.vx*dir,0,125);
  const wide=Math.abs(ball.y-C)>170;
  const closing=!owner&&passKind==='cross'&&ball.age>.28;
  const hold=wide&&!closing?Math.max(136,Math.abs(ball.x-g)*.52):70;
  const depth=clamp((mark.x-g)*dir-(closing?2:23)-burst*.2,hold,Math.max(hold,Math.abs(ball.x-g)+45));
  x=g+dir*depth;
  const screen=closing?0:wide?54:65;
  y=mark.y+mark.vy*.2+clamp((ball.y-mark.y)*.26,-screen,screen);
  speed*=closing?1.16:burst>42?1.04:.75;
 }else if(owner&&!attack&&p===cover&&Math.abs(ball.x-g)<620){
  x=g+dir*Math.max(Math.abs(ball.y-C)>170?136:44,Math.abs(ball.x-g)-105);
  y=C+(ball.y-C)*.53;
  speed*=.97;
 }else{
  // Shift the formation around a slow-moving reference, ignoring small changes.
  let [u,v]=formation[p.i],advance=dir*(blockX-g)/(R-L);
  const line=p.i<5?0:p.i<8?1:2;
  let forward=u+(advance-.5)*[.57,.71,.75][line]+(attack?[.075,.08,.145][line]:-.012);
  forward+=tempo*(attack&&line===1?.085:0)+push*(attack&&(p.i===1||p.i===4||p.i===6)?.19:.055);
  const flank=p.i===1||p.i===4||p.i===8||p.i===9;
  if(attack&&line===2)forward=Math.max(forward,advance+.06);
  x=g+dir*clamp(forward,.065,.94)*(R-L);
  y=T+v*(B-T)+(blockY-C)*(attack&&flank?.09:.26);
  if(!attack){
   if(line===0&&Math.abs(ball.y-C)>170&&dir*(x-g)<136)x=g+dir*136;
   if(line===2)x+=dir*clamp((advance-.3)*270,0,65);
   // Stay goal-side and narrow the back line as play nears the box.
   y+=(C-y)*clamp(.17+(.5-advance)*.65,.08,.51);
   if((p.i===2||p.i===3)&&Math.abs(ball.x-g)<408&&Math.abs(ball.y-C)<170){
    x=ball.x-dir*48;y=C+(p.i===2?-48:48);
   }
  }else if(owner&&ball.breakUntil>elapsed&&line===2){
   x=owner.x+dir*(p.i===10?282:224);
   y=C+(p.i===10?-wingOf(owner)*55:p.i===8?-157:157);
   speed*=1.16;
  }else if(owner&&p===overlap){
   x=owner.x+dir*190;y=C+wingOf(owner)*375;
  }else if(owner&&(p.i===1||p.i===4)&&toGoal(owner)<820&&route!=='depth'&&
           (p.i===1)===(owner.y<C)&&Math.abs(owner.y-C)>126){
   // Underlap when a winger stays outside. The opposite full-back holds.
   x=goalOf(p)-dir*Math.max(151,toGoal(owner)-128);
   y=C+(p.i===1?-124:124);speed*=1.68;
  }else if(owner&&centralMid(p)&&toGoal(owner)<760&&p!==overlap){
   // The ball-side eight attacks the cutback. The six covers the transition.
   const near=p.i===(owner.y<C?5:7),depth=toGoal(owner);
   const join=p.i===6&&depth<640&&(route==='wing'||urgent);
   const target=p.i===6?(join?Math.max(262,depth-68):Math.max(318,depth+128)):near?Math.max(144,depth-106):Math.max(218,depth+18);
   if(join)speed*=1.64;
   x=goalOf(p)-dir*target;
   y=C+(p.i===6?0:(p.i===5?-1:1)*(near?82:118));
   if(near)speed*=1.53;
  }else if(owner&&toGoal(owner)<670&&Math.abs(owner.y-C)>150&&p.i>=8&&(route==='wing'||owner.received==='overlap')){
   x=g+dir*(R-L-(p.i===10?105-aiPlan*48:180));
   y=C+(p.i===10?wingOf(owner)*52:wingOf(owner)===wingOf(p)?148*wingOf(owner):-wingOf(owner)*88);
  }else if(owner&&cpu(owner)&&route!=='wing'&&toGoal(owner)<935&&line===2){
   // The nine checks towards the ball, one wide player cuts into the channel.
   const near=p.i===(owner.y<C?8:9);
   if(p.i===10){
    x=owner.x+dir*(route==='combine'?88:205);
    y=C-wingOf(owner)*(route==='combine'?32:78);
   }else if(near||owner.i===10){
    x=owner.x+dir*235;y=C+(p.i===8?-1:1)*94;
   }
  }else if(owner&&p===support){
   const side=owner.y>C+145?-1:owner.y<C-145?1:p.y>owner.y?1:-1;
   const behind=dir*(p.x-owner.x)<0;
   x=owner.x+dir*(behind&&advance>.17?-105:110);
   y=owner.y+side*118;
  }else if(owner&&p===runner&&advance>.31){
   x=g+dir*clamp(dir*(owner.x-g)+270,0,R-L-110);
   y=C+(y-C)*(advance>.62?.39:.82);
  }else if(advance>.72)y+=(C-y)*(flank?.18:.32);
  if(attack&&owner&&line===2&&restart!=='direct'){
   if(p===runner&&tempo>.25&&toGoal(owner)>415)x+=dir*tempo*145;
   const lineX=offsideLine(owner);
   const margin=possessionTime<.64?15:p===runner?4-28*aiPlan:-6;
   if((x-lineX)*dir> -margin)x=lineX-dir*margin;
  }
  y=clamp(y,T+38,B-38);
  const gap=Math.hypot(x-p.x,y-p.y);
  p.shifting=gap>(p.shifting?10:attack&&line===2?18:32);
  if(!p.shifting)return move(p,0,0,0,dt);
  const sprint=attack&&(tempo>.45&&line===2||centralMid(p)&&p.i!==6&&advance>.55||p===overlap||p===runner||line===2&&advance>.68);
  speed*=sprint?clamp(gap/65,.42,1.29):clamp(gap/150,.35,attack&&p===support?.94:.84);
 }
 let dx=clamp(x,L+5,R-5)-p.x,dy=clamp(y,T+6,B-6)-p.y;
 move(p,dx,dy,Math.min(speed,Math.hypot(dx,dy)*6),dt);
}
function stoppage(label,side){
 state='break';notice=label;delay=label==='BUT !'?2:1.05;ball.restart=side;charge=-1;
}
function callOffside(p){
 const side=1-p.side,spot=offside.flagged.get(p),line=offside.line;
 const x=clamp(p.x,L+5,R-5),y=clamp(p.y,T+6,B-6);
 resetBall(x,y);
 for(const q of players)if(q.side===p.side&&dist(q,ball)<78){
  q.x=clamp(x-p.dir*82,L+5,R-5);q.vx=q.vy=0;
 }
 const taker=closest(side);
 Object.assign(taker,{x,y,fx:taker.dir,fy:0,vx:0,vy:0,slide:0,stun:0});
 take(taker);restart='indirect';
 ball.review={line,spot,player:p.name};
 stoppage('HORS-JEU',side);delay=1.6;tone(1850,.35,.06,2180);
}
function place(p,x,y){
 Object.assign(p,{x:clamp(x,L+3,R-3),y:clamp(y,T+4,B-4),vx:0,vy:0,fx:p.dir,fy:0,slide:0,stun:0});
}
function foul(p,q){
 const g=goalOf(p),dir=p.dir;
 const penalty=toGoal(p)<areaDepth&&Math.abs(p.y-C)<areaHalf;
 const x=penalty?g-dir*151:p.x,y=penalty?C:p.y;
 resetBall(x,y);
 const attackers=players.slice(p.side*11,p.side*11+11);
 const defenders=players.filter(r=>r.side!==p.side);
 const taker=penalty?attackers.reduce((a,b)=>a.Finishing>=b.Finishing?a:b):p;
 for(const r of players){
  if(!r.i||r===taker)continue;
  if(penalty&&toGoal({side:p.side,x:r.x})<260)place(r,g-dir*(267+30*(r.i%3)),C+(r.side?1:-1)*r.i*23);
  else if(r.side!==p.side&&dist(r,ball)<125)place(r,x-dir*135,r.y);
 }
 if(penalty)place(defenders[0],g-dir*4,C);
 else if(Math.hypot(x-g,y-C)<420){
  const [nx,ny]=unit(g-x,C-y);
  for(let i=0;i<3;i++)place(defenders[2+i],x+nx*126-ny*(i-1)*21,y+ny*126+nx*(i-1)*21);
 }
 place(taker,x,y);take(taker);restart=penalty?'penalty':'free';
 stoppage(penalty?'PENALTY':'COUP FRANC',p.side);
 delay=1.35;tone(1810,.22,.07);
}
function setupCorner(side){
 const team=players.slice(side*11,side*11+11),g=goalOf(team[0]),dir=team[0].dir;
 const wing=wingOf(ball),taker=team[wing<0?8:9];
 const rivals=players.filter(p=>p.side!==side);
 // A holding midfielder marks the centre-forward. Leave the striker upfield.
 place(rivals[10],g-dir*570,C);
 // Stagger the runs and give each target a marker.
 for(const [i,d,w] of [[2,121,78],[3,136,-76],[10,87,0],[5,205,28],[7,236,-109]]){
  place(team[i],g-dir*d,C+wing*w);
  const marker=rivals[i===10?6:i];
  place(marker,g-dir*(d-25),C+wing*(w+16));
  // The marker can lose the run while looking back at the corner taker.
  marker.cornerRead=marker.Tackling+Math.random()*24-team[i].Technique+1;
 }
 place(team[6],g-dir*338,C);
 for(const i of [1,4])place(team[i],g-dir*595,C+(i===1?-150:150));
 place(rivals[0],g-dir*21,C+wing*14);
 rivals[0].up=false;
 if(score[1-side]-score[side]===1&&elapsed/duration>=.95){
  team[0].up=true;place(team[0],g-dir*95,C+44);incident('MONTÉE DU GARDIEN',team[0]);
 }
 return taker;
}
function ricochet(p,kind,vx,vy,vz){
 incident(kind,p);
 if(p){
  ball.touch=p;
  if(!ball.shot||!ball.onTarget)ball.scorer=p;
  p.stun=p.i?.17:.21;
 }
 receiver=null;bend=0;
 Object.assign(ball,{vx,vy,vz,spin:0,loose:true,indirect:false});
}
function frameHit(){
 if(ball.x>=L&&ball.x<=R)return false;
 const dir=ball.x<L?1:-1;
 const bar=Math.abs(ball.z-36)<3&&Math.abs(ball.y-C)<post+2;
 const upright=ball.z<=37&&Math.abs(Math.abs(ball.y-C)-post)<3;
 if(!bar&&!upright)return false;
 ball.x=(dir>0?L:R)+dir*3;
 ricochet(null,bar?'BARRE':'POTEAU',dir*Math.abs(ball.vx)*.58,ball.vy*.5+(Math.random()-.5)*230,bar?-75:67);
 return true;
}
function intercept(p){
 const pace=Math.hypot(ball.vx,ball.vy);
 if(p.i&&ball.shot&&ball.vx*p.dir<0&&Math.abs(ball.x-(p.side?R:L))<24&&
    Math.abs(ball.y+ball.vy*((p.side?R:L)-ball.x)/ball.vx-C)<post&&p.side!==ball.shot.side){
  ricochet(p,'SAUVETAGE',p.dir*325,wingOf(p)*234,165);return;
 }
 if(!ball.loose&&pace>215&&p.side!==last.side){
  if(!p.i&&ball.shot){
   const stretch=dist(p,ball);
   const difficulty=(pace-435)/600+(stretch-12)/42-(p.Reflexes-13)*.026;
   const roll=Math.random();
   if(roll<clamp(difficulty*(p.lastSave>elapsed-2.1?.35:.60),.04,.49)){p.stun=.32;return}
   if(elapsed-p.lastSave<2.1)incident('DOUBLE ARRÊT',p);
   p.lastSave=elapsed;
   if(roll<clamp(.46+difficulty*.61,.28,.93)){
    const side=ball.y>=p.y?1:-1;
    const wide=Math.abs(ball.y-C)>17;
    const pushWide=wide&&Math.random()<.42;
    ricochet(p,'PARADE',p.dir*(pushWide?-91:202+Math.random()*105),side*(pushWide?180:35+Math.random()*80),62);
    return;
   }
  }else if(p.i&&(ball.shot||passKind==='cross')&&Math.random()<(ball.shot?.72:.29)){
   const glance=Math.random()<.48;
   const side=ball.y>p.y?1:-1;
   ricochet(p,'DÉVIATION',glance?ball.vx*.6:165*p.dir,ball.vy*.32+side*(113+Math.random()*176),65+Math.random()*100);
   return;
  }
 }
 p.slide=0;take(p);
}
function boundary(){
 let wide=ball.x<L||ball.x>R;
 if(!wide&&ball.y>=T&&ball.y<=B)return;
 let defender=ball.x<L?0:1;
 if(wide&&Math.abs(ball.y-C)<post&&ball.z<36&&!ball.indirect){
  if(ball.scorer)last=ball.scorer;
  score[1-defender]++;updateScore();tone(440,.7,.1,880);tone(660,1,.08,1320);
  stoppage('BUT !',defender);
 }else{
  const touched=ball.touch||last;
  let side=1-touched.side;
  let corner=wide&&touched.side===defender;
  let x=wide?(defender?R:L)+(defender?-1:1)*(corner?16:56):clamp(ball.x,L+20,R-20);
  let y=wide&&!corner?C:ball.y<C?T+18:B-18;
  resetBall(x,y);
  let p=corner?setupCorner(side):wide?players[11*side]:closest(side);
  for(let q of players)if(q.side!==side&&dist(q,ball)<80)q.x=clamp(x+(x<mid?85:-85),L,R);
  place(p,x,y);take(p);restart=corner?'corner':'direct';
  stoppage(wide?(corner?'CORNER':'SIX MÈTRES'):'TOUCHE',side);
 }
}
function physics(dt){
 if(owner){
  let p=owner;
  if(restart)return;
  ball.x=clamp(p.x+p.fx*11,L,R);ball.y=clamp(p.y+p.fy*11,T,B);
  for(let q of players){
   if(q.side===p.side||q.stun>0||(p.control>0&&q.i&&q.slide<=0)||(!p.i&&Math.abs(p.x-(p.side?R:L))<areaDepth))continue;
   let sliding=q.slide>0;
   const late=sliding&&toGoal(p)<areaDepth&&Math.abs(p.y-C)<areaHalf&&dist(p,q)<30;
   if(sliding&&!q.checked&&(late||dist(p,q)<25)){
    q.checked=true;
    const behind=(q.x-p.x)*p.dir< -6;
    if(Math.random()<(behind?.205:.05)+(16-q.Tackling)*.009+(late&&dist(q,ball)>21?.23:0)){
     foul(p,q);return;
    }
   }
   const reach=q.i&&Math.abs(ball.x-(q.side?R:L))<520?12+q.Tackling*.16:10;
   if(dist(q,ball)<(sliding?22+q.Tackling*.35:q.i?reach:21)){
    if(sliding&&toGoal(p)<areaDepth&&Math.abs(p.y-C)<134)incident('TACLE DÉCISIF',q);
    p.stun=sliding?.58:.25;q.slide=0;take(q);tone(125);break;
   }
  }
  return;
 }
 ball.age+=dt;
 if(ball.age>1.95)receiver=null;
 if(bend>0){bend-=dt;ball.spin+=aim()[1]*dt*(1.15+last.Technique*.05)}
 ball.vy+=ball.spin*Math.abs(ball.vx)*dt;
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.z+=ball.vz*dt;ball.vz-=680*dt;
 if(ball.z<=0){if(ball.vz< -100)ball.bounce=elapsed;ball.z=0;ball.vz=ball.vz< -100?-ball.vz*.29:0}
 const drag=Math.exp(-(ball.z>0?.09:.74)*dt);ball.vx*=drag;ball.vy*=drag;
 if(frameHit())return;
 boundary();if(state!=='play')return;
 // Position is frozen at the kick. Mere presence beyond the line is legal.
 const aerial=passKind==='cross'&&!ball.shot&&!ball.loose&&ball.vz<0;
 if(offside&&ball.z<=(aerial?26:19))for(const p of offside.flagged.keys()){
  if(p.stun>0)continue;
  const gap=dist(p,ball);
  if(gap<(p.slide>0?23:15)||(gap<22&&p===receiver&&players.some(q=>
   q.side!==p.side&&dist(q,ball)<21&&dist(q,p)<25)))return callOffside(p);
 }
 for(let p of players){
  if(p.stun>0||(p===last&&ball.age<.33)||ball.z>(p.i?(aerial?26:19):33))continue;
  if(dist(p,ball)<(p.i?(p.slide>0?23:15):13+p.Reflexes*.52)){
   intercept(p);break;
  }
 }
}
function step(dt){
 if(modal.open||state==='ready'||state==='end')return;
 if(state==='break'){
  if((delay-=dt)<=0){if(notice==='BUT !')kickoff(ball.restart);else state='play'}
  return;
 }
 elapsed+=dt;if(Math.floor(elapsed/duration*5400)!==Math.floor((elapsed-dt)/duration*5400))updateScore();
 if(elapsed>=duration){state='end';tone(1850,.65);showMenu();return}
 if(elapsed>=duration*55/90){substitute(0);substitute(1)}
 manual-=dt;
 tempo=clamp((elapsed-lastShot-23)/23,0,1);
 if(owner)possessionTime+=dt;
 blockX+=(ball.x-blockX)*(1-Math.exp(-dt*1.35));
 blockY+=(ball.y-blockY)*(1-Math.exp(-dt*1.35));
 const near=[closest(0),closest(1)];
 if(!spectator&&((!me.i&&owner!==me)||(manual<=0&&owner?.side!==0&&receiver?.side!==0&&dist(me,ball)>dist(near[0],ball)+52)))select(near[0]);
 if(charge>=0)charge=Math.min(1,charge+dt/.82);
 for(let p of players){
  p.control=(p.control||0)-dt;p.cool-=dt;p.stun-=dt;p.slide-=dt;
  let speed=(54+p.Pace*1.8)*1.24*(p===owner?.88:1)*(cpu(p)?.85+.09*level:1);
  p.condition=Math.max(.35,p.condition-dt/duration*(.10+Math.hypot(p.vx,p.vy)/185)*(1.55-p.Stamina*.04));
  speed*=.83+.17*p.condition;
  p.jump=Math.max(0,p.jump-dt);
  if(restart&&p!==owner)move(p,0,0,0,dt);
  else if(p===receiver)receive(p,speed,dt);
  else if(p===me&&!spectator){
   let [x,y]=aim(),fast=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&p.energy>.03&&(x||y);
   p.energy=clamp(p.energy+dt*(fast?-.31:.15),0,1);
   move(p,x,y,p===owner&&restart?0:speed*(fast?1.33:1),dt);
  }else automate(p,near[p.side],speed,dt);
 }
 for(let i=0;i<players.length;i++)for(let j=0;j<i;j++){
  const p=players[i],q=players[j],d=dist(p,q);
  if(d>=19||p.slide>0||q.slide>0)continue;
  let k=(19-d)*.5/(d||1),dx=(p.x-q.x||.01)*k,dy=(p.y-q.y)*k;
  if(!restart||p!==owner){p.x+=dx;p.y+=dy}
  if(!restart||q!==owner){q.x-=dx;q.y-=dy}
 }
 physics(dt);
 if(spectator)select(owner||receiver||last);
}

function closeMenu(){modal.close();document.activeElement?.blur();keys.clear();charge=-1}
function showMenu(help=false,focus=''){
 keys.clear();charge=-1;
 const ended=state==='end';
 $('h2').textContent=help?'Commandes':ended?'Fin du match • '+score.join(' – '):state==='ready'?'Match amical':'Pause';
 const field=(title,id,list,val)=>'<label>'+title+'<select id="'+id+'">'+list.map((n,i)=>'<option value="'+i+'" '+(i===val?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const names=teams.map(t=>t.name+' · '+styles[t.code]);
 $('#body').innerHTML=help&&spectator?
 '<p>Les deux équipes jouent automatiquement. Chaque club a son style. Les remplacements commencent à la 55ᵉ minute.</p><p><kbd>V</kbd>Changer de vue</p><p><kbd>Échap</kbd>Pause et choix du mode</p><p><kbd>M / F</kbd>Son et plein écran</p>':help?
 '<p>Vous attaquez vers '+(vertical?'le bas ↓':'la droite →')+'</p><p><kbd>V</kbd>Changer de vue pendant le match</p><p><kbd>Flèches</kbd>Courir et viser</p><p><kbd>Maj</kbd>Sprinter en maintenant</p><p><kbd>S</kbd>Passe au sol dans la direction visée</p><p><kbd>E</kbd>Passe en profondeur</p><p><kbd>D</kbd>Passe lobée ou centre</p><p><kbd>Espace</kbd>Maintenir pour charger, relâcher pour tirer</p><p><kbd>'+(vertical?'← / →':'↑ / ↓')+'</kbd>Donner de l’effet après la frappe</p><p>Les lobs et les reprises dépendent de la position du gardien et de la hauteur du ballon. Les remplacements sont automatiques.</p><p><kbd>A</kbd>Tacle glissé vers le ballon ou la direction</p><p><kbd>Q</kbd>Changer de défenseur</p><p><kbd>Échap</kbd>Pause et choix des équipes</p><p><kbd>M / F</kbd>Son et plein écran</p>':
 field('Mode','mode',['Joueur contre IA','IA contre IA'],+spectator)+
 field('Vue du terrain','orientation',['Horizontale →','Verticale ↓'],+vertical)+field('Domicile','team0',names,clubs[0])+field('Extérieur','team1',names,clubs[1])+field('Difficulté','difficulty',['Facile','Normale','Difficile'],level)+field('Durée réelle','duration',['2 minutes','3 minutes','5 minutes','10 minutes'],[120,180,300,600].indexOf(duration))+'<p>La vue change immédiatement (V). Les autres réglages s’appliquent au nouveau match.</p>';
 $('#actions').innerHTML=help?'<button id="resume">Retour</button>':'<button id="new">Nouveau match</button><button id="resume">'+(ended?'Fermer':state==='ready'?'Retour':'Reprendre')+'</button>';
 $('#resume').onclick=closeMenu;
 if(!help)$('#new').onclick=()=>{
  spectator=$('#mode').value==='1';
  clubs=[+$('#team0').value,+$('#team1').value];duration=[120,180,300,600][+$('#duration').value];level=+$('#difficulty').value;
  closeMenu();newMatch();
 };
 if(!help){
  $('#orientation').onchange=()=>setView($('#orientation').value==='1');
  const preview=document.createElement('section');
  preview.className='preview';$('#body').prepend(preview);
  const refresh=()=>{
   preview.innerHTML=['#team0','#team1'].map(id=>'<img alt="" src="assets/badges/'+teams[$(id).value].id+'.png">').join('<span>VS</span>');
  };
  $('#team0').onchange=$('#team1').onchange=refresh;refresh();
 }
 if(!modal.open)modal.showModal();
 if(focus)$(focus).focus();
}
$('#view').onclick=()=>setView(!vertical);
try{setView(localStorage.getItem('astra.vertical')!=='false')}catch{setView(true)}
$('#start').onclick=begin;
$('#options').onclick=()=>showMenu();
$('#home').onclick=()=>showMenu(false,'#team0');
$('#away').onclick=()=>showMenu(false,'#team1');
$('#help').onclick=()=>showMenu(true);
$('#pause').onclick=()=>showMenu();
$('#sound').onclick=()=>{sound=!sound;$('#waves').setAttribute('d',sound?'M16 9q3 3 0 6m3-9q6 6 0 12':'M16 9l6 6m0-6-6 6');wake();tone(680)};
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.addEventListener('click',e=>{if(e.target.closest('button'))e.target.closest('button').blur()});
window.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.code;
 if(k==='Escape'){e.preventDefault();showMenu();return}
 if(k==='KeyV'){if(!e.repeat)setView(!vertical);return}
 if(k==='KeyF'||k==='KeyM'){if(!e.repeat)$(k==='KeyF'?'#full':'#sound').click();return}
 if(!k.startsWith('Arrow')&&!k.startsWith('Shift')&&!['Space','KeyS','KeyD','KeyE','KeyQ','KeyA'].includes(k))return;
 if(k==='Space'&&document.activeElement.tagName==='BUTTON')return;
 e.preventDefault();if(e.repeat)return;
 keys.add(k);
 if(state==='end'){showMenu();return}
 if(state==='ready'){if(k==='Space')begin();return}
 if(state!=='play'||spectator)return;
 const letter=e.key.toLowerCase();
 if(owner===me){
  if(k==='Space')charge=0;
  if(letter==='s'||letter==='d')pass(letter==='d');
  if(letter==='e')pass(false,'through');
 }else{
  if(letter==='a')tackle(me);
  if(letter==='q'){select(closest(0,me));manual=1.6}
 }
});
window.addEventListener('keyup',e=>{
 keys.delete(e.code);
 if(e.code==='Space'&&charge>=0&&owner===me&&state==='play'&&!modal.open)shoot(charge);
});
window.addEventListener('blur',()=>{keys.clear();if(state==='play'&&!modal.open)showMenu()});
newMatch();
