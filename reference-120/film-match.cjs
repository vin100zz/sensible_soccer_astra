// Run node matches.cjs first. Requires @napi-rs/canvas and ffmpeg on PATH or in FFMPEG.
const fs=require('node:fs');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const stub={style:{},classList:{toggle(){}},addEventListener(){}};
const screen=createCanvas(1280,720);
const doc={...stub,querySelector:s=>s==='canvas'?screen:stub,createElement:()=>createCanvas(1,1)};
const games=require('./simulations.json');
const clips=[
 {
  "game": 0,
  "start": 4540,
  "stop": 5620,
  "title": "L’OM repart dans l’axe avec Højbjerg et Gomes",
  "stills": [
   5280,
   5516
  ]
 },
 {
  "game": 3,
  "start": 14720,
  "stop": 15920,
  "title": "Une-deux Zakaria–Camara, appel de Balogun",
  "stills": [
   15256,
   15364,
   15768
  ]
 },
 {
  "game": 4,
  "start": 13520,
  "stop": 14840,
  "title": "Martínez décale Thuram pour le but de l’Inter",
  "stills": [
   14008,
   14648
  ]
 },
 {
  "game": 1,
  "start": 19720,
  "stop": 20800,
  "title": "Mbappé s’appuie sur Güler et repart en diagonale",
  "stills": [
   20312,
   20436
  ]
 },
 {
  "game": 3,
  "start": 19240,
  "stop": 20560,
  "title": "Morton lance Openda, remise pour Šulc",
  "stills": [
   19696,
   20328
  ]
 }
];
const encoder=require('node:child_process').spawn(process.env.FFMPEG||'ffmpeg',
 ['-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-an','-vcodec','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',process.argv[2]||'Astra-Kick-Actions.mp4'],
 {stdio:['pipe','ignore','inherit'],windowsHide:true});
encoder.on('exit',code=>{console.log('ffmpeg',code);if(code)process.exitCode=code});
async function film(games,clips,encoder,fs){
 sound=false;spectator=true;
 const originalTake=take;
 let frames=0;
 for(const [index,clip] of clips.entries()){
  const {game,start,stop,title}=clip,match=games[game];
  console.log(index+1,title,frames/30);
  let seed=match.seed;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  clubs=match.clubs;take=originalTake;newMatch();begin();
  const expected=match.events.filter(e=>e.action==='take'&&e.frame>0&&e.frame<stop);
  let i=0;
  take=p=>{
   const e=expected.shift();
   if(e?.frame!==i||p.name!==e.name)throw Error('Replay mismatch '+i);
   originalTake(p);
  };
  const clock=()=>{const t=Math.floor(elapsed/duration*5400);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
  for(i=1;i<stop;i++){
   step(1/120);
   if(i%4||i<start)continue;
   follow(1/30,i===start);
   c.setTransform(1280/1200,0,0,680/640,0,40);
   draw();
   c.setTransform(1,0,0,1,0,0);
   rect(0,0,1280,40,'#0b172a');
   const white='#f4f8ff',grey='#b1c2d5';
   label('ASTRA KICK',77,20,17,mint,'italic 900 SIZEpx Arial');
   rect(153,9,1,22,'#42566b');label('IA  /  IA',199,20,14,grey);
   rect(262,10,7,20,players[1].kit[0]);rect(269,10,4,20,players[1].kit[1]);
   label(match.teams[0],314,20,17,white);
   box(357,4,91,32,5,'#e6f4f8');label(score.join('  –  '),402,20,19,'#081827');
   label(match.teams[1],492,20,17,white);
   rect(533,10,7,20,players[12].kit[0]);rect(540,10,4,20,players[12].kit[1]);
   label(clock(),608,20,17,mint);
   rect(676,9,1,22,'#42566b');
   label(title,925,20,17,white);
   label('0'+(index+1)+'   /   0'+clips.length,1210,20,15,mint);
   rect(0,38,1280*(i-start)/(stop-start),2,mint);
   if(process.env.STILLS&&clip.stills.includes(i))fs.writeFileSync('frame-'+game+'-'+i+'.png',canvas.toBuffer('image/png'));
   if(!encoder.stdin.write(canvas.data())) await new Promise(r=>encoder.stdin.once('drain',r));
   frames++;
  }
  if(expected.length)throw Error('Missing touches');
 }
 console.log(frames,'frames');
 encoder.stdin.end();
}
const source=['teams.js','game.js','draw.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
new Function('document','window','Path2D','requestAnimationFrame','localStorage',source+'\nreturn ('+film.toString()+')')(doc,stub,Path2D,()=>{},{getItem(){},setItem(){}})(games,clips,encoder,fs).catch(e=>{console.error(e);encoder.stdin.end();process.exitCode=1});
