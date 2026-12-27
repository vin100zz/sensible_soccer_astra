const path=require('node:path');
const root=path.resolve(__dirname,'..');
// All 120 pairs of the 16 clubs. Keep the six film fixtures separate.
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const fs=require('node:fs');
const zlib=require('node:zlib');
if(isMainThread){
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});
 const fixtures=[];
 for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){
  const pair=j-i<=8?[i,j]:[j,i];
  fixtures.push([...pair,36001+fixtures.length]);
 }
 const workers=Math.min(6,require('node:os').availableParallelism());
 const results=[];
 for(let w=0;w<workers;w++){
  const worker=new Worker(__filename,{workerData:fixtures.filter((_,i)=>i%workers===w)});
  worker.on('message',game=>{
   results.push(game);
   if(results.length%10===0)console.log(results.length,'/',fixtures.length);
   if(results.length===fixtures.length){
    results.sort((a,b)=>a.seed-b.seed);
    console.table(require('./stats.cjs')(results));
    fs.writeFileSync(path.join(root,'reports','saison.json.gz'),zlib.gzipSync(JSON.stringify(results)));
   }
  });
 }
}else{
 const {play}=require('./matches.cjs');
 for(const args of workerData)parentPort.postMessage(play(...args));
}
