const path=require('node:path');
const root=path.resolve(__dirname,'..');
// Run with node tests/test.cjs. Simulates the game clock without rendering.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
// All URLs must resolve below the project directory on GitHub Pages.
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const resources=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
for(const url of resources){
 assert(!url.startsWith('/')&&!url.includes('..'),url);
 assert(fs.existsSync(path.join(root,url)),url);
}
assert.deepEqual(resources.filter(url=>url.endsWith('.js')),['src/teams.js','src/game.js','src/draw.js']);
assert(fs.existsSync(path.join(root,'assets','sensible-astra.png')));
const stub = {value:0,classList:{toggle(){}},prepend(){},createElement(){return {}},addEventListener(){},showModal(){this.open=true}};
const context = vm.createContext({document:{...stub,querySelector:()=>stub},window:stub,assert});
for(const file of ['teams.js','game.js']) vm.runInContext(fs.readFileSync(path.join(root,'src',file),'utf8'),context);
vm.runInContext(`
sound=false;
let seed=17;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function tick(n){for(let i=0;i<n;i++)step(1/120)}
for(let i=0;i<teams.length;i++){
 clubs=[i,(i+1)%teams.length];newMatch();begin();assert.equal(players.length,22);
 pass(false);
 let frames=0;
 while(!owner&&frames++<120)tick(1);
 assert.equal(owner?.side,0);
 tick(120);assert.equal(owner?.side,0);
 if(i===0){
  const involved=new Set([previousPass,owner]);
  for(let n=0;n<6;n++){
   const passer=owner;
   pass(false);
   assert.equal(ball.vz,0);
   for(let j=0;j<175&&!owner;j++)tick(1);
   assert.equal(owner?.side,0);assert.notEqual(owner,passer);
   involved.add(owner);
   tick(145);assert.equal(owner?.side,0);
  }
  assert(involved.size>=4);
 }
 assert(players.every(p=>Number.isFinite(p.x+p.y)));
}
newMatch();begin();
const supportDistance=dist(me,support),runStart=runner.x;
tick(150);assert.equal(owner,me);
assert(dist(me,support)<supportDistance-25);
assert(runner.x>runStart+45);
assert(players[8].y<T+(B-T)*.25&&players[9].y>B-(B-T)*.25);
setView(true);keys.add('ArrowDown');assert.equal(aim()[0],1);
keys.clear();keys.add('ArrowRight');assert.equal(aim()[1],-1);
keys.clear();setView(false);
for(const view of [false,true]){
 setView(view);newMatch();begin();
 keys.add(view?'ArrowUp':'ArrowLeft');pass(false);
 assert(receiver.x<last.x);assert(ball.vx<0);
 tick(110);assert.equal(owner,me);keys.clear();
}
setView(false);
newMatch();begin();pass(true);tick(30);assert(ball.z>8);
newMatch();begin();me.x=R-216;for(let p of players.slice(11))p.stun=2;
shoot(1);keys.add('ArrowUp');tick(10);assert(ball.spin<0);keys.clear();
tick(45);assert.equal(score[0],1);
tick(260);assert.equal(owner.side,1);
tackle(me);assert(me.slide>0);
// The match clock stops during restarts.
for(let i=0;i<32000&&state!=='end';i++){
 if(state==='ready')begin();
 if(state==='play'&&owner===me&&i%100===0)pass(i%300===0);
 step(1/120);assert(Number.isFinite(ball.x+ball.y+ball.z));
}
assert.equal(state,'end');
// Freeze the line at release, even if the defender or receiver moves later.
modal.open=false;
for(const side of [0,1]){
 newMatch();begin();
 const dir=side?-1:1,at=d=>mid+dir*d;
 const [keeper,back]=players.filter(q=>q.side!==side);
 const passer=players[side*11+6],striker=players[side*11+10];
 for(const q of players){q.x=mid;q.y=T+50}
 keeper.x=at(320);back.x=at(645);
 passer.x=at(150);passer.y=striker.y=C;ball.x=at(161);ball.y=C;
 striker.x=at(320);
 assert.equal(offsideLine(passer),at(320));
 assert(!snapshotOffside(passer).flagged.has(striker));
 striker.x=at(340);
 assert(snapshotOffside(passer).flagged.has(striker));
 ball.x=at(355);assert(!snapshotOffside(passer).flagged.has(striker));
 ball.x=at(161);restart='direct';assert.equal(snapshotOffside(passer),null);
 take(passer);pass(false,'through',striker);
 assert.equal(state,'play');assert(offside.flagged.has(striker));
 striker.x=at(288);keeper.x=at(450);
 Object.assign(ball,{x:striker.x,y:C,vx:0,vy:0,z:0});
 physics(1/120);
 assert.equal(notice,'HORS-JEU');assert.equal(state,'break');
 assert.equal(owner.side,1-side);assert.equal(restart,'indirect');
 tick(198);assert.equal(state,'play');
 assert.equal(ball.review.line,at(320));
 // A direct shot from the indirect restart cannot score.
 shoot(.9);assert(ball.indirect);
 ball.x=side?R+1:L-1;ball.y=C;ball.z=1;
 boundary();assert.equal(notice,'SIX MÈTRES');assert.equal(score.join('-'),'0-0');
 assert.equal(restart,'direct');pass(false);assert.equal(offside,null);
 state='play';
 // A runner who starts level may legally receive behind the line.
 keeper.x=at(320);striker.x=at(320);
 ball.x=at(161);take(passer);pass(false,'through',striker);
 striker.x=at(480);
 Object.assign(ball,{x:striker.x,y:C,vx:0,vy:0,z:0});
 physics(1/120);assert.equal(owner,striker);assert.equal(state,'play');
 // A passive attacker behind the line does not cancel a teammate's goal.
 striker.x=at(500);striker.y=C+70;ball.x=at(161);
 take(passer);shoot(.8);assert(offside.flagged.has(striker));
 ball.x=side?L-1:R+1;ball.y=C;ball.z=1;
 boundary();assert.equal(score[side],1);
 keeper.x=back.x=at(-210);striker.x=at(-15);ball.x=at(-130);
 assert(!snapshotOffside(passer).flagged.has(striker));
}
// Check both directions from identical opportunities, independent of the match score.
modal.open=false;spectator=true;clubs=[4,5];seed=720;duration=180;
const shots=[0,0],kick=shoot;
shoot=power=>{
 const shooter=owner;
 shots[shooter.side]++;
 kick(power);
 assert(ball.vx*shooter.dir>0);
};
for(const side of [0,1]){
 newMatch();begin();
 const goal=side?L:R,sideBase=side*11;
 const attacker=players[sideBase+10],winger=players[sideBase+8];
 for(const p of players)if(p.side!==side)p.stun=2;
 attacker.x=goal-attacker.dir*156;attacker.y=C;
 winger.x=goal-winger.dir*260;winger.y=T+60;
 take(winger);pass(true,'cross');
 assert.equal(receiver,attacker);assert(ball.vz>0);
 take(winger);pass(false,'through',attacker);
 assert((passTarget.x-attacker.x)*attacker.dir>35);
 assert.equal(ball.vz,0);
 take(attacker);aiWait=0;tick(90);
 assert.equal(score[side],1);
 tick(250);assert.equal(state,'play');assert.equal(owner.side,1-side);
}
assert(shots.every(n=>n>0));
shots.fill(0);
const moves={overlap:0,through:0,cross:0,give:0,return:0},give=pass,slide=tackle;
let defensiveTackles=0;
pass=(high,kind,target)=>{
 const passer=owner;
 const run=wallRun;
 give(high,kind,target);
 if(kind in moves){
  moves[kind]++;
  assert(receiver);
  if(kind==='overlap'){
   assert.equal(receiver,overlap);
   assert(toGoal(receiver)<toGoal(passer));
  }
  if(kind==='cross')assert(ball.vz>0);
  if(kind==='give'){
   assert.equal(wallRun.player,passer);
   assert((wallRun.x-passer.x)*passer.dir>0);
   assert.equal(ball.vz,0);
  }
  if(kind==='return'){
   assert.equal(passer.received,'give');
   assert.equal(receiver,run.player);
   assert.equal(receiver,previousPass);
   assert.equal(wallRun,null);
   assert(possessionTime<.62);
   assert((passTarget.x-receiver.x)*passer.dir>35);
  }
 }
};
tackle=p=>{
 slide(p);
 if(p.slide>0&&p.dir*(mid-p.x)>0)defensiveTackles++;
};
// A team can finish without a shot. Check attacking variety across fixtures.
for(const home of [4,6,0,2,13,11]){
 modal.open=false;clubs=[home,home+1];seed=716+home;
 const before=shots.slice();
 newMatch();assert.equal(state,'ready');begin();
 for(let n=0;n<30000&&state!=='end';n++){
  step(1/120);
  assert.notEqual(state,'ready');
  if(state==='play'&&owner)assert.equal(me,owner);
 }
 assert.equal(state,'end');
 assert.equal(changes.join(','),'3,3');
 assert.equal(players.filter(p=>p.replacement).length,6);
 assert(players.every(p=>p.condition<1&&p.condition>=.35));
 assert(score.every((n,i)=>n<=shots[i]-before[i]));
 if(home!==4&&shots.every(n=>n>0)&&Object.values(moves).every(n=>n>0)&&defensiveTackles>0)break;
}
assert(shots.every(n=>n>0));
assert(Object.values(moves).every(n=>n>0),JSON.stringify(moves));
assert(defensiveTackles>0);
// Exercise set pieces, parries, woodwork and last-touch attribution at both ends.
for(const side of [0,1]){
 modal.open=false;newMatch();begin();
 const striker=players[11*side+10],defender=players[11*(1-side)+2];
 const goal=goalOf(striker),dir=striker.dir;
 place(striker,goal-dir*302,C);take(striker);foul(striker,defender);
 assert.equal(restart,'free');assert.equal(notice,'COUP FRANC');
 for(let i=2;i<=4;i++)assert(dist(players[11*(1-side)+i],ball)>=125);
 state='play';shoot(.86);assert(!ball.indirect);
 place(striker,goal-dir*162,C);take(striker);foul(striker,defender);
 assert.equal(restart,'penalty');assert.equal(Math.abs(ball.x-goal),151);
 assert.equal(owner.side,side);assert.equal(notice,'PENALTY');
 state='play';shoot(.92);
 Object.assign(ball,{x:goal+dir,y:C+post,z:11});
 assert(frameHit());assert(ball.vx*dir<0);assert(ball.loose);
 Object.assign(ball,{x:goal+dir,y:C,z:36});assert(frameHit());assert(ball.vz<0);
 const keeper=players[(1-side)*11];
 ricochet(keeper,'PARADE',-dir*110,81,76);
 assert.equal(owner,null);assert.equal(ball.touch,keeper);
 Object.assign(ball,{x:goal+dir,y:C+post+65,z:5});boundary();
 assert.equal(notice,'CORNER');assert.equal(restart,'corner');
 assert.equal(owner.side,side);
 for(let i of [2,3])assert(toGoal(players[side*11+i])<160);
 state='play';pass(true,'cross',striker);assert.equal(offside,null);
 assert(ball.corner);
 players[(1-side)*11+6].cornerRead=1;
 tick(45);
 assert(!owner);
 assert(dist(striker,players[(1-side)*11+6])<39);
 ricochet(defender,'DÉVIATION',dir*120,0,13);
 Object.assign(ball,{x:goal+dir,y:C,z:6});boundary();
 assert.equal(score[side],1);assert.equal(last,defender);
 // A turnover with space triggers a short transition, a stoppage clears it.
 state='play';resetBall(mid,C);
 place(striker,mid,C);take(striker);
 for(const q of players)if(q.side===side&&q.i)place(q,mid+dir*80,C);
 place(defender,mid,C);take(defender);
 assert(ball.breakUntil>elapsed);assert.equal(route,'depth');
 resetBall(mid,C);assert(!ball.breakUntil);
 score[side]=0;score[1-side]=1;
 elapsed=duration*.5;assert.equal(urgency(side),0);
 elapsed=duration*.96;assert.equal(urgency(side),1);
 setupCorner(side);assert(players[side*11].up);
 kickoff(side);assert(!players[side*11].up);
 place(striker,goal-dir*272,C);place(keeper,goal-dir*100,C);
 assert(!canChip(striker,keeper));
 place(striker,goal-dir*219,C);
 take(striker);
 assert(canChip(striker,keeper));
 place(keeper,goal-dir*22,C);
 assert(!canChip(striker,keeper));
 place(keeper,goal-dir*100,C);
 shoot(.7);assert.equal(ball.technique,'LOB');assert(ball.vz>300);
 assert.equal(lastShot,elapsed);
 place(defender,goal-dir*8,C);
 Object.assign(ball,{x:defender.x,y:C,z:4});
 intercept(defender);assert(ball.loose);assert(ball.vx*dir<0);
 place(keeper,goal-dir*11,C);place(striker,goal-dir*201,C+80);
 striker.Technique=16;take(striker);shoot(.65);
 assert.equal(ball.technique,'ENROULÉ');assert(ball.spin<0);
 for(const bounced of [true,false]){
  resetBall(mid,C);last=players[side*11+8];passKind='cross';
  Object.assign(ball,{z:6,vz:-29,bounce:bounced?elapsed-.01:-Infinity});
  take(striker);shoot(.6);
  assert.equal(ball.technique,bounced?'DEMI-VOLÉE':'VOLÉE');
 }
}
modal.open=false;newMatch();begin();assert.equal(tempo,0);
 elapsed=48;tick(1);assert.equal(tempo,1);
 take(players[10]);shoot(.7);tick(1);assert.equal(tempo,0);
`,context);
console.log('OK');
