// Run node saison.cjs first. Requires @napi-rs/canvas and ffmpeg on PATH or in FFMPEG.
const fs=require('node:fs');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const stub={style:{},classList:{toggle(){}},addEventListener(){}};
const screen=createCanvas(1280,720);
const doc={...stub,querySelector:s=>s==='canvas'?screen:stub,createElement:()=>createCanvas(1,1)};
const games=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('saison.json.gz')));
const clips=[
 {
  "game": 10,
  "start": 192,
  "stop": 1272,
  "title": "Deux parades de Chevalier, Kane suit",
  "stills": [
   992,
   1096
  ]
 },
 {
  "game": 34,
  "start": 14016,
  "stop": 14976,
  "title": "Morton se projette et élimine sur le retrait",
  "stills": [
   14756,
   14848
  ]
 },
 {
  "game": 34,
  "start": 4356,
  "stop": 5556,
  "title": "Tir contré, corner et tête de Kluivert",
  "stills": [
   4976,
   5388
  ]
 },
 {
  "game": 7,
  "start": 5952,
  "stop": 6912,
  "title": "Havertz enroule au-dessus du mur",
  "stills": [
   6524,
   6700
  ]
 },
 {
  "game": 77,
  "start": 3204,
  "stop": 4284,
  "title": "Rogers et Palmer combinent en contre",
  "stills": [
   3580,
   3972
  ]
 },
 {
  "game": 73,
  "start": 12348,
  "stop": 13428,
  "title": "Mbappé reprend sa tête sur le poteau",
  "stills": [
   13244,
   13268
  ]
 },
 {
  "game": 74,
  "start": 5052,
  "stop": 5892,
  "title": "Tchouaméni dévie dans son propre but",
  "stills": [
   5672,
   5732
  ]
 },
 {
  "game": 105,
  "start": 21576,
  "stop": 22296,
  "title": "Fernandes transforme le penalty",
  "stills": [
   22000,
   22136
  ]
 },
 {
  "game": 98,
  "start": 5004,
  "stop": 6084,
  "title": "Cambiaso insiste après le contre de Saliba",
  "stills": [
   5856,
   5904
  ]
 }
];
const encoder=require('node:child_process').spawn(process.env.FFMPEG||'ffmpeg',
 ['-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-an','-vcodec','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',process.argv[2]||'Astra-Kick-Actions.mp4'],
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
   if(e?.frame!==i||p.name!==e.name||p.side!==e.side||Math.round(p.x)!==e.x||Math.round(p.y)!==e.y)throw Error('Replay mismatch '+i);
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
