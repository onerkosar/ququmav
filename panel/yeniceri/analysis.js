const Inspector=(()=>{
 function meta(id){const row=atlas.rows[id-1];return {id,tag:row[0],items:row[1],name:row[2],type:row[3]}}
 function scan(entries){
  const found=[];let gaps=0;
  atlas.rows.forEach((row,i)=>{
   const m=meta(i+1),p=entries['l'+m.id]?.current;
   const done=LevelRules.valid(m,p)&&p.roll===100?p.ops.split(','):[];
   for(const [x,reason] of row[5])found.push({id:m.id,x,reason,source:'Tarama'});
   for(const [x,w,ledges] of [...row[4],...m.items.filter(a=>a[0]==='b').map(a=>a.slice(1))]){
    gaps++;
    if(!done.includes('b'+x)&&!LevelRules.check(x,w,ledges))found.push({id:m.id,x,reason:'Standart sıçramayla geçiş bulunamadı',detail:w+' px boşluk · Özel hareketler ayrıca denenmeli.',source:'Tarama'});
   }
  });
  return {found,gaps};
 }
 function reports(err,days){
  const groups=new Map(),other=[];
  const causes={fall:'Aynı noktada tekrar düşme',death:'Tekrarlanan ölüm',blocked:'İlerleyememe',gate:'Kapıda uzun bekleme',bounds:'Harita sınırı dışında'};
  for(const day of Object.values(err))for(const r of Object.values(day||{})){
   if(typeof r?.m!=='string')continue;
   const [prefix,n,tag,rev,px,py,phase,code,count]=r.m.split('|');
   if(prefix!=='YC1'||!Number.isInteger(+n)||+n<1||+n>1000||!Number.isFinite(+px)){
    other.push({msg:r.m.slice(0,260),platform:String(r.p||''),line:r.ln});continue
   }
   const m=meta(+n),x=Math.round(+px),reason=r.s==='level'&&Object.hasOwn(causes,code)?causes[code]:'Oyun hatası';
   const k=[n,tag,rev,Math.round(x/128),reason,r.ln].join(':');
   const g=groups.get(k)||{id:+n,x,reason,devices:new Set(),source:'Oyuncu',old:tag!==m.tag,detail:''};
   if(r.d)g.devices.add(r.d);
   const where=({field:'Dış alan',inner:'Kale içi',arena:'Arena'})[phase]||phase;
   g.detail=[g.devices.size+' cihaz',r.p,r.v,'Harita sürümü '+rev,'Y '+py,where,r.s==='level'?(Number(count)>1?count+' tekrar':'Otomatik bildirim'):code+' · '+r.s+' satır '+r.ln].join(' · ');
   groups.set(k,g);
  }
  const totals={};
  for(const day of Object.values(days))for(const x of Object.values(day||{}))for(const [k,v] of Object.entries(x?.lv||{})){
   if(!Number.isInteger(+k)||+k<1||+k>1000)continue;
   const a=totals[k]??={s:0,w:0};a.s+=v.s|0;a.w+=v.w|0;
  }
  for(const [id,a] of Object.entries(totals))if(a.s>=30&&a.w/a.s<.08)groups.set('low'+id,{id:+id,x:0,source:'İstatistik',reason:'Düşük tamamlama oranı',detail:a.s+' başlangıç · '+a.w+' başarı'});
  return {other,found:[...groups.values()].sort((a,b)=>(b.devices?.size||0)-(a.devices?.size||0))};
 }
 function change(m,prev,ops,roll,undo=false){
  const old=prev?.current;
  if(old&&!LevelRules.valid(m,old))throw Error('Kayıt bu haritayla uyumlu değil.');
  const base=old?.roll===10?prev.previous:old;
  const target=undo?(prev?.previous||{ops:''}):{ops};
  if(undo&&prev?.previous&&!LevelRules.valid(m,prev.previous))throw Error('Önceki sürüm geçersiz.');
  const current={tag:m.tag,rev:(old?.rev||0)+1,ops:target.ops,roll:undo?100:roll};
  if(!LevelRules.valid(m,current)||![10,100].includes(current.roll))throw Error('Düzeltme geçersiz veya 12 sınırını aşıyor.');
  const result={current};
  if(!undo&&base)result.previous=base;
  return result;
 }
 return {meta,scan,reports,change};
})();
