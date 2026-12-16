'use strict';
const Weekend=(()=>{
 function clock(now=Date.now()){
  const d=86400000,x=now+10800000,day=Math.floor(x/d),week=day+(6-new Date(x).getUTCDay()+7)%7-(new Date(x).getUTCDay()===0?7:0);
  const open=week<=day;
  return {week,open,left:Math.ceil(((week+(open?2:0))*d-x)/1000)}
 }
 function maps(cfg,week){
  if(cfg?.week===week&&Array.isArray(cfg.maps)&&cfg.maps.length===5&&new Set(cfg.maps.map(m=>m?.n)).size===5&&cfg.maps.every(m=>Number.isInteger(m.n)&&m.n>=1&&m.n<=1000&&['normal','shield','spear','axe','sword'].includes(m.kind)&&[1,2,3].includes(m.mode)))return cfg.maps;
  let pool=[1,2,3,4,5,6,7,8,9],seed=week;
  return Array.from({length:5},()=>({n:pool.splice((seed=seed*16807%2147483647)%pool.length,1)[0],kind:'normal',mode:2}))
 }
 return {clock,maps}
})();
function setupEvent(readEvent,saveEvent){
 const form=$('weekForm'),rows=$('weekRows'),status=$('weekStatus');
 let last=null,week;
 async function refresh(){
  form.hidden=true;
  try{
   last=await readEvent();week=Weekend.clock().week;
   rows.replaceChildren();
   const date=new Date(week*86400000).toLocaleDateString('tr-TR',{timeZone:'UTC'});
   $('weekDate').textContent=date+' · Cumartesi ve pazar · Türkiye saati';
   status.textContent=last?.week===week?'Seçtiğin haritalar':'Otomatik seçim';
   Weekend.maps(last,week).forEach(({n,kind,mode},i)=>{
    const r=document.createElement('div');r.className='weekRow';
    r.innerHTML='<label>Harita '+(i+1)+'<input type="number" min="1" max="1000" required></label><label>Yakın dövüş<select><option value="normal">Orijinal</option><option value="sword">Kılıçlı</option><option value="axe">Baltalı</option><option value="shield">Kalkanlı</option><option value="spear">Mızraklı</option></select></label><label>Tempo<select><option value="1">Sakin</option><option value="2">Normal</option><option value="3">Zorlu</option></select></label>';
    const inputs=r.querySelectorAll('input,select');inputs[0].value=n;inputs[1].value=kind;inputs[2].value=mode;rows.append(r)
   });
   form.hidden=false;
  }catch{status.textContent='Etkinlik ayarlarına erişilemedi.'}
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  const maps=[...rows.children].map(r=>{const [n,k,m]=r.querySelectorAll('input,select');return {n:+n.value,kind:k.value,mode:+m.value}});
  const next={week,maps,rev:(last?.rev||0)+1};
  if(Weekend.maps(next,week)!==maps){status.textContent='1–1000 arasında beş farklı bölüm seç.';return}
  if(Weekend.clock().week!==week)return refresh();
  if(!DEMO&&!confirm('Seçilen beş harita bu hafta sonu uyumlu cihazlara gönderilsin mi?'))return;
  $('weekSave').disabled=true;
  try{await saveEvent(next,last);last=next;status.textContent=DEMO?'Deneme kaydedildi. Oyunu yeniden aç.':'Etkinlik kaydedildi.'}
  catch{status.textContent='Kaydedilemedi. Sayfayı yenile ve yetkini kontrol et.'}
  finally{$('weekSave').disabled=false}
 };
 $('weekSave').textContent=DEMO?'Denemeyi kaydet':'Hafta sonu için gönder';
 refresh()
}
'use strict';
const DEMO=false;
const $=id=>document.getElementById(id);
const say=(id,s)=>$(id).textContent=s;
const note=s=>{say('notice',s);$('notice').hidden=!s};
const home=DEMO?location.origin:'https://yeniceri-adalar-1000-k7m.vividnorth3.chatgpt.site';
const campaign=id=>Math.floor((id-1)/50);
const local=id=>(id-1)%50+1;
const label=id=>atlas.names[campaign(id)]+' · '+local(id)+'. bölüm';
let index=1,entry={},data={err:{},days:{}},alerts=[],selected=null,loading=true,attempt='',busy=false;
let read,write;
function button(parent,title,detail,fn){
 const b=document.createElement('button');b.className='item';b.textContent=title;
 const txt=document.createElement('small');txt.textContent=detail;b.append(txt);b.onclick=fn;$(parent).append(b);return b
}
function scan(){
 const {found,gaps}=Inspector.scan(entry),events=Inspector.reports(data.err,data.days);
 alerts=[...events.found,...found];
 say('count','1.000 bölüm tarandı');
 say('summary',gaps.toLocaleString('tr-TR')+' boşluk kontrol edildi · '+found.length+' şüpheli nokta');
 say('topics',events.found.length+' bildirim grubu · Son 7 gün');
 $('list').replaceChildren();
 if(!alerts.length)say('list','İncelenecek yeni kayıt yok.');
 alerts.forEach(a=>button('list',a.reason,label(a.id)+' · '+a.source+(a.x?' · X '+a.x:''),()=>select(a.id,a,true)));
 $('legacy').hidden=!events.other.length;
 say('otherTitle','Bölümü bilinmeyen hatalar ('+events.other.length+')');
 $('other').replaceChildren();
 events.other.slice(-50).forEach(a=>{const p=document.createElement('p');p.textContent=[a.platform,a.msg,a.line].join(' · ');$('other').append(p)});
 $('history').replaceChildren();
 for(const [k,e] of Object.entries(entry)){
  const id=+k.slice(1);
  if(!/^l\d+$/.test(k)||!atlas.rows[id-1]||!LevelRules.valid(Inspector.meta(id),e?.current))continue;
  button('history',label(id),'Sürüm '+e.current.rev+' · '+(e.current.ops?('%'+e.current.roll):'Varsayılan'),()=>select(id,null,true));
 }
 if(!$('history').children.length)say('history','Henüz bir düzeltme uygulanmadı.');
}
function action(a){return ({b:'Köprü ekle',s:'Dikeni kaldır',m:'Sarkacı kaldır',d:'Düşman hasarını %25 azalt'})[a[0]]+(a[1]?' · X '+a[1]:'')}
function select(id,a=null,scroll=false){
 if(busy)return;
 index=id;selected=a;
 const m=Inspector.meta(id),i=campaign(id);
 $('campaign').value=i;$('level').replaceChildren();
 for(let j=1;j<=50;j++)$('level').add(new Option(atlas.rows[i*50+j-1][2],i*50+j));
 $('level').value=id;$('number').value=id;
 say('location',label(id));say('title','Bölüm '+index);
 say('information',a?[a.reason,a.x?'X '+a.x:'',a.detail,a.old?'Eski harita verisi. Güncel bölümü kontrol et.':''].filter(Boolean).join(' · '):'Mevcut bölümü oynayıp sorunun olduğu yeri kontrol et.');
 [...$('list').children].forEach((b,j)=>b.classList.toggle('selected',a===alerts[j]));
 const curr=entry['l'+id]?.current;
 const good=LevelRules.valid(m,curr);
 const ops=good?curr.ops.split(','):[];
 say('state',curr?(good?'Sürüm '+curr.rev+' · '+(curr.ops?'%'+curr.roll+' dağıtım · '+m.items.filter(v=>ops.includes(LevelRules.key(v))).map(action).join(', '):'Varsayılan harita'):'Farklı harita sürümü, işlem kapalı.'):'Orijinal bölüm');
 const items=[...m.items];
 if(a?.x)items.sort((v,w)=>Math.abs((v[1]||1e7)-a.x)-Math.abs((w[1]||1e7)-a.x));
 $('choice').replaceChildren(new Option('Bir işlem seç',''));
 for(const v of items)$('choice').add(new Option((ops.includes(LevelRules.key(v))?'Geri çevir · ':'')+action(v),LevelRules.key(v)));
 if(a&&!a.old&&a.x&&items[0][1]&&Math.abs(items[0][1]-a.x)<=Math.max(140,items[0][2])&&!ops.includes(LevelRules.key(items[0])))$('choice').selectedIndex=1;
 $('choice').disabled=!!curr&&(!good||curr.roll===10);
 if($('choice').disabled)$('choice').value='';
 $('undo').hidden=!good||(!curr.ops&&!entry['l'+id]?.previous&&curr.roll!==10);
 $('promote').hidden=!good||curr.roll!==10;
 $('before').href=play(good?curr.ops:'');
 say('result','');plan();
 if(scroll&&matchMedia('(max-width:720px)').matches)$('editor').scrollIntoView({behavior:'smooth'});
}
function play(ops){
 const m=Inspector.meta(index),item=m.items.find(v=>LevelRules.key(v)===$('choice').value);
 const info={id:index,tag:m.tag,ops,x:item?.[1]||selected?.x||0};
 return home+'/deneme/#'+encodeURIComponent(JSON.stringify(info));
}
function draft(){
 const key=$('choice').value,old=entry['l'+index]?.current?.ops;
 const ops=new Set(old?old.split(','):[]);
 if(key)ops.has(key)?ops.delete(key):ops.add(key);
 return [...ops].join(',');
}
function plan(){
 const m=Inspector.meta(index),v=m.items.find(v=>LevelRules.key(v)===$('choice').value);
 const ok=v&&LevelRules.valid(m,{tag:m.tag,rev:1,ops:draft()});
 $('attempt').hidden=!ok;$('tested').checked=false;$('tested').disabled=true;$('publish').disabled=true;attempt='';
 if(!v){$('before').href=play(entry['l'+index]?.current?.ops||'');say('plan',$('choice').disabled?'Önce mevcut denemeyi değerlendir.':'Her hata haritadan kaynaklanmaz. Uygun bir düzeltme yoksa değişiklik yapma.');return}
 if(!ok){say('plan','Bölüm başına en fazla 12 değişiklik yapılabilir.');return}
 const adding=draft().split(',').includes(LevelRules.key(v));
 let message=adding?({b:v[2]+' piksel genişliğindeki boşluğa sabit bir geçiş eklenecek.',s:'Sadece seçili diken kaldırılacak.',m:'Sadece seçili sallanan engel kaldırılacak.',d:'Bu bölümde standart düşman hasar katsayısı 1 yerine 0,75 olacak.'})[v[0]]:'Bu değişiklik iptal edilecek.';
 if(v[0]==='b'){
  const after=LevelRules.check(v[1],v[2],adding?[...v[3],[v[1],440,v[2]]]:v[3]);
  message+=after?' Sıçrama kontrolü geçti.':' Geçiş doğrulanamadı. Uygulama kapalı.';
  if(!after)$('attempt').hidden=true;
 }
 say('plan',message);$('attempt').href=play(draft());$('before').href=play(entry['l'+index]?.current?.ops||'');
}
$('choice').onchange=plan;
$('attempt').onclick=()=>{attempt=$('attempt').href;$('tested').disabled=false};
$('tested').onchange=()=>{$('publish').disabled=!$('tested').checked||attempt!==$('attempt').href||loading||busy};
async function commit(mode){
 if(loading||busy)return;
 if(mode==='pilot'&&(!$('tested').checked||attempt!==play(draft())||!$('choice').value||$('attempt').hidden))return;
 const m=Inspector.meta(index),k='l'+index,prev=entry[k]||null;
 if(mode==='all'&&prev?.current?.roll!==10)return;
 const desc={pilot:'Düzeltmeyi önce cihazların %10’una uygula',all:'Düzeltmeyi tüm uyumlu cihazlara uygula',undo:'Önceki ayara dön'}[mode];
 if(!confirm(label(index)+'\n'+(DEMO?'Yalnızca deneme alanında · ':'')+desc+'?'))return;
 busy=true;
 try{
  const next=Inspector.change(m,prev,mode==='pilot'?draft():prev.current.ops,mode==='pilot'?10:100,mode==='undo');
  await write(k,prev,next);
  entry[k]=next;busy=false;scan();select(index);
  note(DEMO?'Deneme kaydedildi. Oyunculara gönderilmedi.':'Kaydedildi. Uyumlu cihazlar ayarı alınca sonraki bölüm girişinde uygular.');
 }catch(e){note('Kaydedilemedi. '+e.message+' Sayfayı yenile.')}finally{busy=false}
}
$('publish').onclick=()=>commit('pilot');$('promote').onclick=()=>commit('all');$('undo').onclick=()=>commit('undo');
atlas.names.forEach((s,i)=>$('campaign').add(new Option(s,i)));
$('campaign').onchange=()=>select(1+50*Number($('campaign').value));
$('level').onchange=()=>select(+$('level').value);
$('go').onclick=()=>{const n=+$('number').value;if(!Number.isInteger(n)||n<1||n>1000)return note('1 ile 1000 arasında bir bölüm numarası gir.');note('');select(n,null,true)};
$('scan').onclick=()=>{scan();select(index,alerts.find(a=>a.id===index));note('Tarama tamamlandı. Oyunculara bir değişiklik gönderilmedi.')};
$('refresh').onclick=()=>load(false);
async function load(first){
 if(busy)return;
 busy=true;loading=true;$('publish').disabled=true;note('Bölümler kontrol ediliyor…');
 try{
  data=await read();entry=data.entry||{};busy=false;scan();
  const a=first?alerts[0]:alerts.find(x=>x.id===index);select(a?.id||index,a);
  $('app').hidden=false;$('login').hidden=true;loading=false;note('');
 }catch{busy=false;note('Veriler alınamadı. İnterneti ve panel yetkini kontrol et. Yayın kapalı.')}
}
say('publish',DEMO?'Denemeyi kaydet':'%10 ile başlat');
say('audience',DEMO?'Bu işlem canlı oyuna gitmez.':'Önce cihazların %10’unda dene. Sonuçları kontrol ettikten sonra herkese açabilir veya geri alabilirsin.');
async function connect(){
 if(DEMO){
  say('environment','Yeniçeri · Deneme');$('demo').hidden=false;$('login').hidden=true;$('logout').hidden=true;
  $('back').href='/';say('back','Oyunu aç ↗');say('promote','Denemeyi tamamla');
  const key='yc.demo.1';
  const readLocal=()=>JSON.parse(localStorage.getItem(key)||'{}');
  read=async()=>({entry:readLocal(),days:{},err:{example:{one:{m:'YC1|1|'+atlas.rows[0][0]+'|0|1550|617|field|fall|3',p:'iOS',v:'örnek',s:'level',d:'örnek'},two:{m:'YC1|1|'+atlas.rows[0][0]+'|0|3560|440|field|death|3',p:'Android',v:'örnek',s:'level',d:'örnek2'}}}});
  write=async(k,old,next)=>{const state=readLocal();if((state[k]?.current.rev||0)!==(old?.current.rev||0))throw Error('Kayıt değişti.');state[k]=next;localStorage.setItem(key,JSON.stringify(state))};
  setupEvent(async()=>JSON.parse(localStorage.getItem('weekDemo')||'null'),async v=>localStorage.setItem('weekDemo',JSON.stringify(v)));
  return load(true);
 }
 const sdk='https://www.gstatic.com/firebasejs/12.6.0/';
 const [{initializeApp},{getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut},{getDatabase,ref,query,orderByKey,startAt,endAt,get,runTransaction}]=await Promise.all(['app','auth','database'].map(s=>import(sdk+'firebase-'+s+'.js')));
const app=initializeApp({apiKey:"AIzaSyBncwCysDadpmbJQWzL52yQW8aZXnCeFts",authDomain:"ququmav-panel.firebaseapp.com",databaseURL:"https://ququmav-panel-default-rtdb.europe-west1.firebasedatabase.app",projectId:"ququmav-panel",storageBucket:"ququmav-panel.firebasestorage.app",messagingSenderId:"1055423690709",appId:"1:1055423690709:web:4f884133c5ac230784ef5c"});
 const auth=getAuth(app),db=getDatabase(app),base='g/yeniceri/',path=base+'cfg/repairsV1';
 const day=ago=>{let d=new Date();d.setDate(d.getDate()-ago);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const week=k=>get(query(ref(db,base+k),orderByKey(),startAt(day(6)),endAt(day(0))));
 read=async()=>{
  const uid=auth.currentUser?.uid;
  if(!uid)throw Error('Giriş gerekli');
  const [e,d,v]=await Promise.all([week('err'),week('day'),get(ref(db,path))]);
  if(uid!==auth.currentUser?.uid)throw Error('Oturum sonlandı');
  return {err:e.val()||{},days:d.val()||{},entry:v.val()||{}};
 };
 write=async(k,prev,next)=>{
  if(!auth.currentUser)throw Error('Oturum süresi doldu.');
  if(!navigator.onLine)throw Error('İnternet bağlantısı gerekli.');
  const tx=await runTransaction(ref(db,path+'/'+k),current=>{
   if((current?.current?.rev||0)!==(prev?.current?.rev||0))return;
   return {...next,updatedAt:Date.now()};
  },{applyLocally:false});
  if(!tx.committed)throw Error('Bu arada başka bir değişiklik yapılmış.');
 };
 // Refresh reports while the dashboard is visible. Never overwrite an open draft.
 let refreshing=false;
 setInterval(async()=>{
  if(refreshing||busy||loading||document.hidden||!auth.currentUser||$('choice').value||!$('tested').disabled)return;
  refreshing=true;
  try{const fresh=await read();if(!busy&&!loading&&!$('choice').value&&$('tested').disabled){data=fresh;entry=data.entry;scan();select(index,alerts.find(a=>a.id===index))}}catch{note('Yeni kayıtlar alınamadı. Yenile düğmesine bas.')}finally{refreshing=false}
 },120000);
 $('auth').onsubmit=async e=>{
  e.preventDefault();$('enter').disabled=true;
  const name=$('user').value.trim().toLowerCase();
  try{await signInWithEmailAndPassword(auth,name.includes('@')?name:name+'@panel.ququmav.com',$('pass').value)}
  catch{note('Giriş yapılamadı. Hesap bilgilerini kontrol et.')}
  finally{$('pass').value='';$('enter').disabled=false}
 };
 $('enter').disabled=false;
 $('logout').onclick=async()=>{await signOut(auth);location.reload()};
 onAuthStateChanged(auth,u=>{
  if(!u){$('app').hidden=true;$('login').hidden=false;loading=true;entry={};return}
  $('logout').hidden=false;load(true);
  const target=ref(db,base+'cfg/weekendV1');
  setupEvent(async()=>(await get(target)).val(),async(next,prev)=>{
   if(!auth.currentUser||!navigator.onLine)throw Error();
   const tx=await runTransaction(target,v=>(v?.rev||0)===(prev?.rev||0)?next:undefined,{applyLocally:false});
   if(!tx.committed)throw Error()
  });
 });
}
connect().catch(()=>note('Panel bağlantısı kurulamadı. Sayfayı yeniden aç.'));
