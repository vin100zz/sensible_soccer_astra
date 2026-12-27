// Aggregate match events, including the gaps before the first and after the last shot.
module.exports=function stats(games){
 const result={matches:games.length,goals:0,shots:0,longShots:0,quiet:0,lobs:0,doubleSaves:0,clearances:0};
 for(const game of games){
  result.goals+=game.score[0]+game.score[1];
  const shots=game.events.filter(e=>e.action==='shot');
  result.shots+=shots.length;
  result.longShots+=shots.filter(e=>Math.hypot((e.side?80:1520)-e.x,520-e.y)*105/1440>=18).length;
  const times=[0,...shots.map(e=>e.time),180];
  if(times.some((t,i)=>i>0&&t-times[i-1]>=60))result.quiet++;
  for(const {type} of game.effects){
   if(type==='LOB')result.lobs++;
   if(type==='DOUBLE ARRÊT')result.doubleSaves++;
   if(type==='SAUVETAGE')result.clearances++;
  }
 }
 return result;
};
