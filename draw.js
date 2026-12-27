"use strict";
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});
ctx.scale(2,2);
const field=document.createElement('canvas');
const worldW=R+L,worldH=T+B;
field.width=worldW*2;field.height=worldH*2;
let c=field.getContext('2d');c.scale(2,2);
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function box(x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()}
function line(x,y,x2,y2,width,color){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function path(d,color){c.fillStyle=color;c.fill(new Path2D(d))}
function gradient(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function linear(x,y,u,v,...colors){return gradient(c.createLinearGradient(x,y,u,v),colors)}
function glow(x,y,r,...colors){return gradient(c.createRadialGradient(x,y,0,x,y,r),colors)}
function label(str,x,y,size,color,face='700 SIZEpx "Segoe UI"'){
 c.fillStyle=color;c.font=face.replace('SIZE',size);c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
}
function pitch(){
 let seed=8301;
 function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 // The turf and stands are painted once at twice the logical resolution.
 rect(0,0,worldW,worldH,linear(0,0,0,worldH,'#186840','#328a49','#287e46','#155e3c'));
 const w=(R-L)/14;
 for(let i=-1;i<=14;i++)rect(L+i*w,0,w+.25,worldH,i%2?'#92d55b18':'#00382514');
 for(let i=0;i<7400;i++){
  const x=rand(worldW),y=rand(worldH),r=rand(32)+6;
  oval(x,y,r,r,glow(x,y,r,rand(2)?'#c2eb7111':'#00281812','#ffffff00'));
 }
 for(let x of [L,R,L+151,R-151,mid]){
  c.save();c.translate(x,C);c.scale(1,x===L||x===R?1.7:1);
  oval(0,0,55,55,glow(0,0,55,'#a7934c45','#86794600'));c.restore()
 }
 let pixels=c.getImageData(0,0,field.width,field.height);
 for(let i=0;i<pixels.data.length;i+=4){
  const n=rand(20)+rand(16)-17;
  pixels.data[i]+=n*.86;pixels.data[i+1]+=n;pixels.data[i+2]+=n*.7;
 }
 c.putImageData(pixels,0,0);
 const white='#f5fff0db';
 function arc(x,y,r,a=0,b=2*Math.PI){c.strokeStyle=white;c.lineWidth=2;c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
 c.strokeStyle=white;c.lineWidth=2;
 c.strokeRect(L,T,R-L,B-T);arc(mid,C,circle);oval(mid,C,3,3,white);rect(mid-1,T,2,B-T,white);
 for(let side of [0,1]){
  c.save();if(side){c.translate(worldW,0);c.scale(-1,1)}
  c.strokeStyle=white;c.lineWidth=2;
  c.strokeRect(L,C-areaHalf,areaDepth,areaHalf*2);c.strokeRect(L,C-126,75,252);
  oval(L+151,C,3,3,white);arc(L+151,C,circle,-Math.acos(.6),Math.acos(.6));
  arc(L,T,12,0,Math.PI/2);arc(L,B,12,-Math.PI/2,0);
  for(let y of [T,B]){
   line(L,y,L+8,y+5,1.3,'#05281d88');line(L,y,L,y-13,1.5,'white');
   c.save();c.translate(L,y-13);path('M0 0Q-5 -3 -12 1L0 6Z','#ffba26');c.restore()
  }
  c.save();c.translate(L,C);
  path('M0 -52L-30 -44V53L2 62Z','#0c302b77');
  path('M0 -53L-30 -47V47L0 53Z',linear(-30,0,0,0,'#e6f4ff99','#4b748955','#c0dcec55'));
  for(let j=0;j<=10;j++)line(-j*3,-53+j*.6,-j*3,53-j*.6,.68,'#ffffffc0');
  for(let j=-16;j<=16;j++)line(0,j*3.3,-30,j*2.94,.72,'#e1faffc4');
  line(-30,-47,-30,47,1.8,'#bbcfd9');
  for(let d of [-1,1])line(-31,d*47,1,d*53,2.4,'#f5fff9');
  rect(-2,-55,4,110,linear(-2,0,2,0,'#afc7d7','white','#e7eff4'));c.restore();
  for(let y of [180,worldH-244]){
   box(3,y+3,18,64,3,'#072c28a6');box(2,y,16,63,3,'#122338');
   for(let j=0;j<6;j++)box(6,y+3+j*10,8,7,2,'#5191b5');
   box(0,y,11,63,3,linear(0,0,11,0,'#2b424d','#8aaebd','#324763'));
  }
  c.restore();
 }
 c.save();c.scale(worldW/1200,1);
 rect(0,0,1200,worldH,glow(600,C,735,'#b9ed6614','#05240200','#001b2b45'));
 // Roof shadow and reflected floodlights.
 path('M0 0H1200V92Q1090 62 840 70L773 95H335L285 80Q100 76 0 157Z','#00192b22');
 for(let bottom of [0,1]){
  c.save();if(bottom){c.translate(0,worldH);c.scale(1,-1)}
  rect(0,0,1200,36,'#0b172a');rect(0,35,1200,13,linear(0,35,0,48,'#041e2ba6','#021c1500'));
  for(let row=0;row<7;row++)for(let x=rand(3);x<1200;x+=3+rand(2)){
   let y=row*3.6+rand(3)-3;
   if((x+44)%200<12)continue;
   let colors=x<600?['#215caa','#113264','#c33943','#ced6f2','#5375aa']:['#7ec9ff','#ebf1ff','#1273ad','#e6eaef','#4c94bc'];
   oval(x,y,1.9,1.6,colors[rand(5)]);oval(x,y-.8,1,1,['#ba976c','#a77055','#2b1f26','#eab998'][rand(4)]);
  }
  rect(0,0,1200,23,linear(0,0,0,24,'#02091edb','#0d193c99','#05182add'));
  rect(0,21,1200,1,'#a2bbcc');
  for(let i=0;i<10;i++){
   let x=i*120;
   rect(x+1,23,118,12,i%2?'#0c2940':'#163849');
   c.save();c.translate(x+60,29);if(bottom)c.scale(1,-1);
   if(i%2)label('SENSIBLE ASTRA',0,0,8,'#e9fbff','italic 900 SIZEpx Arial');
   else for(let j=-3;j<=3;j++){c.save();c.translate(j*14,0);path('M-6 3L0 -3H5L-1 3Z','#46edbe');c.restore()}
   c.restore()
  }
  for(let x of [105,1095]){
   rect(x-100,0,200,95,glow(x,0,96,'#ccf6ff6b','#9cdbff1d','#a9eaff00'));
   for(let j=-6;j<=6;j++){
    oval(x+j*7,4,7,7,glow(x+j*7,4,7,'#fff','#bdefff77','#8cbaff00'));
    box(x+j*7-2.5,2,5,3,1,'white')
   }
  }
  c.restore()
 }
 c.restore();
}
pitch();c=ctx;
const mint='#58ffd0';
function ink(hex){return parseInt(hex.slice(1,3),16)*.3+parseInt(hex.slice(3,5),16)*.6+parseInt(hex.slice(5),16)*.1>155?'#112843':'#fff'}
const zoom=1.24;
let camera=mid;
function project(p){
 return vertical?[600+(C-p.y)*zoom,320+(p.x-camera)*zoom]:[p.x*1200/worldW,p.y*640/worldH];
}
function follow(dt,snap){
 const target=clamp(ball.x+ball.vx*.1,320/zoom,worldW-320/zoom);
 camera=snap?target:camera+(target-camera)*(1-Math.exp(-dt*8));
}
function radar(){
 const left=66,top=538,scale=.115;
 const px=y=>left+(C-y)*scale,py=x=>top+(x-mid)*scale;
 const w=(B-T)*scale,h=(R-L)*scale;
 const nearMap=p=>{const [x,y]=project(p);return x<166&&y>397};
 c.save();c.globalAlpha=(nearMap(me)||nearMap(ball))?.15:.84;
 box(px(B)-6,py(L)-6,w+12,h+12,7,'#082336c4');
 rect(px(B),Math.max(py(L),py(camera-320/zoom)),w,Math.min(py(R),py(camera+320/zoom))-Math.max(py(L),py(camera-320/zoom)),'#57efc51c');
 c.strokeStyle='#92bfc7a0';c.lineWidth=1.25;c.strokeRect(px(B),py(L),w,h);
 c.beginPath();c.arc(left,top,circle*scale,0,Math.PI*2);c.stroke();
 c.strokeRect(px(C+areaHalf),py(L),2*areaHalf*scale,areaDepth*scale);
 c.strokeRect(px(C+areaHalf),py(R-areaDepth),2*areaHalf*scale,areaDepth*scale);
 line(px(B),top,px(T),top,1,'#92bfc7a0');
 for(let p of players)oval(px(p.y),py(p.x),2.7,2.7,p===me?mint:p.side?'#ff9b67':'#e5f6ff');
 oval(px(ball.y),py(ball.x),3.2,3.2,'#000');oval(px(ball.y),py(ball.x),2.1,2.1,'#fff');
 c.restore();
}
function player(p){
 const [x,y]=project(p),kit=p.kit;
 if(y< -30||y>700)return;
 const fx=vertical?-p.fy:p.fx,fy=vertical?p.fx:p.fy;
 let [shirt,trim,shorts,socks]=kit;
 const skin=['#a45b38','#ffc08c','#d6996b','#8e492f','#ffca95'][p.num%5],hair=p.num%7===0?'#874225':'#21191a';
 const speed=Math.hypot(p.vx,p.vy),running=speed>7,phase=p.run*.129;
 const effort=clamp(speed/100,0,1.3);
 const stride=running?Math.sin(phase):0,heading=fx<0?-1:fx>0?1:p.dir;
 const across=Math.abs(fx),swing=running?stride*effort:0;
 c.save();c.translate(x,y);
 const size=vertical?.91:.71;c.scale(size,size);
 c.save();c.transform(1,0,.42*(x/600-1),.59,0,1);
 oval(0,0,15,8,glow(0,0,15,'#031e1cd9','#091a1500'));
 oval(0,12,8,18,linear(0,-4,0,29,'#0218217a','#02182100'));c.restore();
 if(p===me){
  oval(0,0,17,7,'#4efdc42b');
  c.strokeStyle=mint;c.lineWidth=2;c.beginPath();c.ellipse(0,0,17,7,0,0,Math.PI*2);c.stroke()
 }
 c.lineCap='round';c.scale(heading,1);
 if(p.jump>0)c.translate(0,-10*Math.sin(Math.PI*p.jump/.3));
 if(p.slide>0||p.stun>0)c.rotate(-1.06);
 else if(running){
  c.translate(0,-Math.abs(stride)*2.1*effort);
  c.transform(1,0,-.12*effort*across,1,0,0);
 }
 const shade=(a,b)=>linear(a,0,b,0,'#000d264d','#ffffff23','#ffffff00','#03122f75');
 for(let s of [-1,1]){
  const lift=running?Math.max(0,s*Math.cos(phase))*effort:0;
  const knee=s*2.7+across*(s*swing*5+4*lift),kneeY=-9-lift*4+fy*s*swing*2;
  const ankle=s*3.4+across*(s*swing*9-4*lift);
  const foot=-1-lift*7+fy*s*swing*4;
  line(s*3,-16,knee,kneeY,4.7,skin);line(knee,kneeY,ankle,foot,4,socks);
  line(knee-1,kneeY,ankle-1,foot,1.3,'#ffffff47');
  line(ankle,foot,ankle+2.6,foot+.1,3.8,p.num%3===0?'#ff633a':'#0a1422');
  line(ankle,foot-.8,ankle+2,foot-.7,.8,'#fafcff');
  line(s*3,-17,knee*.75,-13-lift*2,6.6,shorts);line(s*3,-16,knee*.75,-13-lift*2,6.6,'#0013333a');
 }
 for(let s of [-1,1]){
  const elbow=s*8.6-s*swing*4*across,hand=elbow+across*(3-s*swing*3);
  const handY=-15-5*effort+s*swing*4;
  line(s*6,-25,elbow,-19,4,skin);line(elbow,-19,hand,handY,3.5,skin);
  line(s*6,-25,elbow,-21,5.6,shirt);line(s*6,-25,elbow,-21,5.6,shade(s*7-3,s*7+3));
  line(elbow-1.6,-21,elbow+1.5,-21,1.5,trim);
 }
 const body='M-6 -15Q-5 -19 -7.5 -25Q-7 -29 0 -29Q7 -29 7.5 -25Q6 -20 6 -15Q0 -13 -6 -15Z';
 path(body,shirt);
 if(p.i&&['PSG','BAR','ACM','INT','JUV'].includes(teams[clubs[p.side]].code))rect(-5,-27,2.4,12,trim);
 path(body,shade(-7,7));
 line(-5,-27,5,-27,1.4,trim);
 c.save();c.scale(heading,1);
 label(String(p.num),.6,-20.7,p.num>99?6:8,ink(shirt),'bold SIZEpx Arial');c.restore();
 oval(.5,-27,5,3,'#05132455');
 oval(1,-30,5.2,5.7,skin);
 oval(1,-30,5.2,5.7,glow(3,-32,7,'#fffae43b','#270e0355'));
 oval(5.5,-29.4,1.2,1.4,skin);
 oval(.1,-32,5.45,4.75,glow(-1,-34,6,'#ffffff42','#ffffff00'));
 oval(.1,-32,5.4,4.65,hair);
 oval(.1,-32,5.4,4.65,glow(-1,-34,6,'#ffffff40','#ffffff00','#00081977'));
 oval(.2,-29.5,1.25,1.5,skin);
 if(fy<-.5)oval(1,-29.5,4.6,3.7,hair);
 c.restore();
}
function marker(){
 let [x,y]=project(me);
 if(y<0||y>640)return;
 const str=me.name;
 c.font='700 14px "Segoe UI"';
 let w=c.measureText(str).width+24;
 // In spectator view keep the label behind the attack so a closing
 // defender stays visible. Near the edge, put it back inside the frame.
 const above=y>96&&(!spectator||!vertical||!me.side||y>588);
 let left=clamp(x-w/2,4,1196-w),top=above?y-(vertical?76:69):y+22;
 box(left,top,w,24,12,'#071826eb');label(str,left+w/2,top+11,14,'#fff');
 if(above||spectator){
  c.save();c.translate(x,above?y-(vertical?39:32):y+10);
  if(!above)c.scale(1,-1);
  path('M-7 -10Q-9 -10 -7 -7L-1 0Q0 1 1 0L7 -7Q9 -10 7 -10Z',mint);c.restore();
 }
 if(charge>=0){
  box(x-29,y+9,58,7,4,'#0e1520');box(x-27,y+11,54*charge,3,2,charge>.8?'#ff9b56':mint);
 }
}
let shown;
function hud(){
 if(shown!==me){
  shown=me;
  $('#name').textContent=me.name;$('#number').textContent=me.num;
  $('#shirt').style.fill=me.kit[0];$('#seams').style.stroke=me.kit[1];$('#number').style.fill=ink(me.kit[0]);
 }
 $('.energy div').style.transform='scaleX('+me.energy+')';
}
function draw(){
 if(vertical){
  c.save();c.translate(600,320);c.rotate(Math.PI/2);c.scale(zoom,zoom);c.translate(-camera,-C);
  c.drawImage(field,0,0,worldW,worldH);c.restore();
  radar();
 }else c.drawImage(field,0,0,1200,640);
 for(let p of players.slice().sort((a,b)=>vertical?a.x-b.x:a.y-b.y))player(p);
 let [x,y]=project(ball);
 const z=ball.z;
 // Keep the dribble visible beside the leading foot when moving up screen.
 if(owner){
  const [px,py]=project(owner);
  if(y<py&&Math.abs(x-px)<9)x=px+(x<px?-1:1)*9;
 }
 const size=(vertical?.54:.43)*(1+z*.003);
 oval(x+1,y+1,5,2.8,glow(x+1,y+1,5,'#001715e6','#00171500'));
 c.save();c.translate(x,y-3-z*.64);c.scale(size,size);
 oval(0,0,8.5,8.5,'#08231988');
 oval(0,0,7.8,7.8,glow(-2,-3,11,'#ffffff','#ffffff','#b0c5d3','#354359'));
 c.rotate((x+y)*.13);path('M0 -3L3 -1L2 2L-2 2L-3 -1Z','#0a1c31');
 for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);path('M-2 7L-1 5L1 5L2 7Z','#132639')}
 c.restore();
 if(state==='break'||state==='end'){
  if(state==='break'&&notice==='HORS-JEU'&&ball.review){
   const {line:limit,spot}=ball.review;
   c.save();c.setLineDash([9,5]);
   line(...project({x:limit,y:T}),...project({x:limit,y:B}),2.3,'#ffe273');
   c.restore();
   const [sx,sy]=project(spot);
   oval(sx,sy,7,7,'#34230a');oval(sx,sy,4.5,4.5,'#ffb747');
  }
  const bannerY=state==='break'&&notice==='HORS-JEU'?78:319;
  box(475,bannerY-33,250,68,22,'#0a1729ed');label(state==='end'?'FIN DU MATCH':notice,600,bannerY,29,mint,'italic 900 SIZEpx Arial')
 }else marker();
 hud();
 banners.forEach(({text,until},side)=>{
  if(elapsed>=until)return;
  const x=side?1000:200;
  box(x-180,599,360,30,9,'#071826eb');label(text,x,614,14,mint);
 });
}
let previous=performance.now(),painted;
function frame(now){
 let dt=Math.min(.06,(now-previous)/1000);previous=now;
 const delta=dt;
 while(dt>0){let sub=Math.min(dt,1/120);step(sub);dt-=sub}
 const signature=[vertical,spectator,state,...clubs,...score,modal.open].join('/');
 if(signature!==painted||(!modal.open&&state==='play')){
  if(vertical)follow(delta,signature!==painted);
  draw();
 }
 painted=signature;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
