// Pure data contract shared by the game, offline scanner and the reviewer.
const LevelRules=(()=>{
 function describe(L,id){
  let items=[];
  if(L.lt==='normal'&&!L.arena){
   for(const p of L.pits){
    if(p.water||p.chasm||p.ug||p.moat||p.breach||p.sea||p.w<45||p.w>850||p.x<100||p.x+p.w>L.fieldEnd)continue;
    if(L.movers.some(m=>m.x0-m.range<p.x+p.w&&m.x0+m.range+m.w>p.x))continue;
    if(L.plats.some(q=>q.x<=p.x&&q.x+q.w>=p.x+p.w&&q.y===440))continue;
    if(L.solids.some(s=>s.k!=='g'&&s.x<p.x+p.w&&s.x+s.w>p.x&&s.y<442&&s.y+s.h>376))continue;
    items.push(['b',Math.round(p.x),Math.round(p.w)]);
   }
  }
  if(!L.arena)for(const [type,list] of [['s',L.spikes],['m',L.maces]]){
   for(const p of list)if(p.x>0&&p.x<100000)items.push([type,Math.round(p.x),Math.round(p.w||0)]);
  }
  items.sort((a,b)=>a[1]-b[1]);
  items.push(['d',0,0]);
  let hash=2166136261;
  const shape=[id,L.lt||'boss',items,L.plats.map(q=>[q.x,q.y,q.w].map(Math.round)),L.pits.map(p=>[Math.round(p.x),Math.round(p.w),!!p.water])];
  for(const c of JSON.stringify(shape))hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return {id,tag:(hash>>>0).toString(36),items};
 }
 const key=a=>a[0]+a[1];
 function valid(meta,patch){
  if(!patch||patch.tag!==meta.tag||!Number.isInteger(patch.rev)||patch.rev<1||patch.rev>1e8||typeof patch.ops!=='string'||patch.ops.length>128)return false;
  const ops=patch.ops?patch.ops.split(','):[];
  return ops.length<=12&&ops.length===new Set(ops).size&&ops.every(k=>meta.items.filter(a=>key(a)===k).length===1);
 }
 function apply(L,meta,patch){
  if(!valid(meta,patch))throw Error('Bölüm ya da düzeltme sürümü uyuşmuyor');
  const ops=new Set(patch.ops.split(','));
  const plats=L.plats.slice();
  for(const p of L.pits)if(ops.has('b'+Math.round(p.x))){
   if(p.water||p.ug||p.chasm||!Number.isFinite(p.w)||p.w>850)throw Error('Geçersiz köprü');
   plats.push({x:p.x-4,y:440,w:p.w+8,bridge:1});
  }
  return {...L,plats,spikes:L.spikes.filter(p=>!ops.has('s'+Math.round(p.x))),maces:L.maces.filter(p=>!ops.has('m'+Math.round(p.x))),repairDamage:ops.has('d0')?.75:1};
 }
 // Full, held jump, default speed. Semi-implicit integration, no wind or skills.
 function reaches(dx,dy){
  for(const hz of [30,60,120]){
   let y=0,v=-800;
   for(let i=1;i<=hz;i++){
    const old=y; v=Math.min(1300,v+2100/hz);y+=v/hz;
    if(v>0&&old<=dy&&y>=dy&&240*i/hz>=dx)return true;
   }
  }
  return false;
 }
 // Directed path across a dry pit, allowing intermediate landing surfaces.
 function check(x,w,ledges){
  const path=[[x-30,440,30],...ledges,[x+w,440,30]].sort((a,b)=>a[0]-b[0]);
  const ok=new Set([0]);
  for(let i=0;i<path.length;i++)if(ok.has(i)){
   const [u,v,len]=path[i];
   for(let j=i+1;j<path.length;j++){
    const [a,b]=path[j];
    if(reaches(Math.max(0,a-u-len-12),b-v))ok.add(j);
   }
  }
  return ok.has(path.length-1);
 }
 return {describe,key,valid,apply,reaches,check};
})();
