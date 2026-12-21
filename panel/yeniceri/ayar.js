// Yeniçeri: bölüm gücü, bakım, fiyat, oran ve özel gün ayarları. Yalnızca sayı kaydeder (g/yeniceri/cfg/yc1).
// YCAyar(kutu,{oku,degistir}) -> {ac(),veri(bolumIstatistigi,etiket)}   oku(): kayıtlı ayar · degistir(fn): tek işlemde güncelle
function YCAyar(root,{oku,degistir}){
 const V=window.YC_VERI,OG=window.YC_OZEL,MIN=30,MAX=300,FMIN=10,FMAX=500;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nf=n=>Number(n||0).toLocaleString('tr-TR'),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const GEN=[['g_enemy','Bütün düşmanların gücü','Canı, hasarı ve tuzakları birlikte. Bölüm oranıyla çarpılır: bölüm %90, burası %90 ise sonuç %81 olur.'],
  ['g_gold','Bölümlerden kazanılan altın','Düşman, hazine, kese ve boss altını.'],['g_daily','Görev ve video ödülleri','Günlük görev altını ile reklam izleme altını. Bugünün görevleri değişmez, yarınki görevlerden başlar.'],
  ['g_arrow','Bizim ok hasarımız',''],['g_slap','Bizim tokat hasarımız',''],['g_pasha','Paşa kartlarının etkisi','Altın ve güçlendirme düşürme kartları hariç.'],['g_hekim','Hekim ücreti','Çarşıdaki "canı tamamen doldur" ücreti; eksik cana göre hesaplanır.']];
 const CAT=[['ups','Güç yükseltmeleri'],['items','Şerbet ve mehter'],['dogs','Köpekler'],['weapons','Kılıçlar'],['bows','Yaylar'],['chars','Karakterler'],['outfits','Kıyafetler']];
 const BY={};for(const c of V.cat)BY[c.k]=c;const noFx=c=>c.k==='it_mehter'||c.v===1;const GEAR={weapons:1,bows:1,chars:1,outfits:1};
 // --- durum ---
 let S=null,D={lv:{},pr:{},fx:{},oz:{},ozg:{}},ST={},STL='',sek='lv',n=50,busy=false,F={ada:'0',ara:'',sira:'no',tur:'hep'},fAda='0',kat='ups',msg=['',''];
 const savP=i=>{const o=S?.lv?.['l'+i];return o&&typeof o.p==='number'?o.p:100;},savC=i=>S?.lv?.['l'+i]?.c===1;
 const curP=i=>D.lv[i]?.p??savP(i),curC=i=>D.lv[i]?.c??savC(i);
 const savF=k=>typeof S?.fx?.[k]==='number'?S.fx[k]:100,curF=k=>D.fx[k]??savF(k);
 const savR=k=>typeof S?.pr?.[k]==='number'?S.pr[k]:BY[k].p,curR=k=>D.pr[k]??savR(k);
 const setP=(i,v)=>{v=cl(Math.round(v),MIN,MAX);const o=D.lv[i]||(D.lv[i]={});if(v===savP(i))delete o.p;else o.p=v;if(!Object.keys(o).length)delete D.lv[i];};
 const setC=(i,v)=>{const o=D.lv[i]||(D.lv[i]={});if(v===savC(i))delete o.c;else o.c=v;if(!Object.keys(o).length)delete D.lv[i];};
 const setF=(k,v)=>{v=cl(Math.round(v),FMIN,FMAX);if(v===savF(k))delete D.fx[k];else D.fx[k]=v;};
 const setR=(k,v)=>{v=cl(Math.round(v),1,1e8);if(v===savR(k))delete D.pr[k];else D.pr[k]=v;};
 // özel günler: oz[gün]=1 kapalı, oz.hep=1 hepsi kapalı, ozg[gün]=-1|1 gün kaydırma
 const savO=k=>S?.oz?.[k]===1?1:0,curO=k=>D.oz[k]??savO(k),savG=k=>S?.ozg?.[k]===1?1:S?.ozg?.[k]===-1?-1:0,curG=k=>D.ozg[k]??savG(k);
 const setO=(k,v)=>{if(v===savO(k))delete D.oz[k];else D.oz[k]=v;},setG=(k,v)=>{if(v===savG(k))delete D.ozg[k];else D.ozg[k]=v;};
 const boss=i=>i%10===0,ada=i=>Math.floor((i-1)/50),yer=i=>(i-1)%50+1;
 const ad=i=>(ada(i)+1)+'. ada · '+(boss(i)?yer(i)+'. bölüm (boss)':yer(i)+'. bölüm');
 const fark=p=>p===100?'oyunun normali':p<100?'%'+(100-p)+' daha kolay':'%'+(p-100)+' daha zor';
 const oran=i=>{const s=ST[i];return s&&s.w!=null&&s.w+s.l>0?s.w/(s.w+s.l):null;};
 const yeniAd=(d,r)=>r===1?d:d.replace(/(%|×|\+)(\d+(?:[.,]\d+)?)/g,(m,s,v)=>s+(+(parseFloat(v.replace(',','.'))*r).toFixed(1)));
 const etki=(c,k)=>{const r=curF(k)/100;if(c.c==='dogs')return'Isırma gücü %'+curF(k);if(k==='up_top')return c.d.replace('%6','%'+ +(6*r).toFixed(1));return yeniAd(c.d,r);};
 const upF=(b,l)=>Math.round(b*(1+0.55*l+0.06*l*l)/5)*5;
 function liste(){let L=[];const q=F.ara.trim().toLocaleLowerCase('tr');for(let i=1;i<=1000;i++){if(F.ada!=='hep'&&ada(i)!==+F.ada)continue;
   if(F.tur==='deg'&&curP(i)===100&&!curC(i))continue;if(F.tur==='bak'&&!curC(i))continue;if(F.tur==='boss'&&!boss(i))continue;
   if(q){if(/^\d+$/.test(q)?String(yer(i))!==q&&String(i)!==q:!(V.bolum[i-1]+' '+V.sef[ada(i)]).toLocaleLowerCase('tr').includes(q))continue;}L.push(i);}
  const son=x=>x==null?1:0;
  if(F.sira==='zor'||F.sira==='kolay'){const g=F.sira==='zor'?1:-1;L.sort((a,b)=>{const x=oran(a),y=oran(b);return son(x)-son(y)||(x==null?a-b:g*(x-y)||a-b);});}
  if(F.sira==='cok')L.sort((a,b)=>(ST[b]?.s||0)-(ST[a]?.s||0)||a-b);return L;}
 const adim=(id,v,x,et)=>`<div class="st"><button type="button" data-a="${id}" data-d="-10" aria-label="${et} 10 düşür">−10</button><div class="iw"><input inputmode="numeric" data-i="${id}" value="${v}" class="${x?'x':''}" aria-label="${et} yüzde"></div><button type="button" data-a="${id}" data-d="10" aria-label="${et} 10 yükselt">+10</button></div>`;
 function satir(i){const s=ST[i],o=oran(i),p=curP(i),c=curC(i),sp=savP(i),sc=savC(i),chg=!!D.lv[i],N=s&&s.w!=null?s.w+s.l:0;
  const ox=o!=null?`<b class="${N<20?'':o<.35?'hard':o>.85?'easy':''}">%${Math.round(o*100)} geçiliyor</b><small>${nf(s.w)} kazanma, ${nf(s.l)} kaybetme${N<20?' · az veri':''}${s.eski?' · eski sürüm, yaklaşık':''}</small>`:`<b>—</b><small>${s&&s.s?nf(s.s)+' kez başlandı, '+(s.w==null?'geçme oranı yeni sürümle gelecek':'henüz sonuçlanmadı'):'henüz oynanmadı'}</small>`;
  return`<div class="it${chg?' ch':''}${c?' off':''}" data-r="${i}"><div class="nm"><b>${esc(V.bolum[i-1])}${boss(i)?'<span class="tagb b">BOSS</span>':''}${c?'<span class="tagb m">BAKIMDA</span>':''}</b><small>${esc(V.sef[ada(i)])} · ${yer(i)}. bölüm</small></div><div class="ox">${ox}</div><div class="sv"><small>Kayıtlı</small><b class="${sp!==100?'x':''}">%${sp}</b>${sc?'<small>bakımda</small>':''}</div><div>${adim('lv:'+i,p,p!==sp,ad(i))}${p!==sp?`<div class="new">Yeni: ${fark(p)}</div>`:`<div class="two"><small>${fark(p)}</small></div>`}</div><div class="act"><button type="button" class="sm" data-c="${i}">${c?'Oyuna aç':'Bakıma al'}</button></div></div>`;}
 function bolumler(){const L=liste();let bk=0,dg=0;for(let i=1;i<=1000;i++){if(savC(i))bk++;if(savP(i)!==100)dg++;}
  const op=(v,t,s)=>`<option value="${v}"${String(s)===String(v)?' selected':''}>${esc(t)}</option>`;
  return`<div class="box"><h2>Bölüm gücü ve bakım</h2><p class="d">Yüzde, o bölümdeki düşmanların canını, hasarını ve tuzakları birlikte değiştirir. %100 oyunun normalidir. Şu an ${nf(dg)} bölümün gücü değiştirilmiş, ${nf(bk)} bölüm bakımda. Geçme oranları: ${esc(STL||'seçili tarih aralığı')}.</p>
  <div class="fl"><label>Ada<select data-f="ada">${op('hep','Bütün adalar',F.ada)}${V.sef.map((s,k)=>op(k,(k+1)+'. '+s,F.ada)).join('')}</select></label><label>Göster<select data-f="tur">${op('hep','Hepsi',F.tur)}${op('deg','Değiştirilenler',F.tur)}${op('bak','Bakımdakiler',F.tur)}${op('boss','Sadece boss',F.tur)}</select></label><label>Sırala<select data-f="sira">${op('no','Bölüm sırası',F.sira)}${op('zor','En az geçilen önce',F.sira)}${op('kolay','En kolay geçilen önce',F.sira)}${op('cok','En çok oynanan önce',F.sira)}</select></label><label>Ara<input data-f="ara" value="${esc(F.ara)}" placeholder="Bölüm no ya da adı"></label></div>
  <div class="bulk"><span>Listedeki ${nf(L.length)} bölümün hepsi:</span><button type="button" class="sm" data-b="-10">−10</button><button type="button" class="sm" data-b="10">+10</button><button type="button" class="sm" data-b="0">%100 yap</button></div>
  ${L.slice(0,n).map(satir).join('')||'<p class="empty">Bu seçime uyan bölüm yok.</p>'}${L.length>n?`<button type="button" class="btn more" data-more>${nf(L.length-n)} bölüm daha</button>`:''}</div>`;}
 function urun(c){const k=c.k,f=!noFx(c),r=curR(k),sr=savR(k),x=curF(k),sx=savF(k),chg=D.pr[k]!=null||D.fx[k]!=null;
  const fy=c.p>0?`<label class="two"><small>${c.c==='ups'?'İlk seviye fiyatı':'Fiyat'} · kayıtlı <b>${nf(sr)}</b>${sr!==c.p?' (normali '+nf(c.p)+')':''}</small><input class="pi${r!==sr?' x':''}" inputmode="numeric" data-p="${k}" value="${r}" aria-label="${esc(c.n)} fiyatı"></label>${c.c==='ups'?`<div class="two"><small>Seviye 5: ${nf(upF(r,4))} · Seviye 10: ${nf(upF(r,9))}</small></div>`:''}${r!==sr?`<div class="new">${r<sr?'%'+Math.round((1-r/sr)*100)+' ucuz':'%'+Math.round((r/sr-1)*100)+' pahalı'}</div>`:''}`:'<div class="two"><small>Bedava, baştan açık</small></div>';
  return`<div class="it pr${chg?' ch':''}" data-r="${k}"><div class="nm"><b>${esc(c.n)}</b><small>${c.i>=0?esc(V.sef[c.i])+' · ':''}${esc(etki(c,k))}</small></div><div>${fy}</div><div>${f?`<div class="two"><small>Etki gücü · kayıtlı <b>%${sx}</b></small></div>${adim('fx:'+k,x,x!==sx,c.n+' etkisi')}`:'<div class="two"><small>Sadece fiyatı değişir</small></div>'}</div></div>`;}
 function fiyatlar(){const op=(v,t,s)=>`<option value="${v}"${String(s)===String(v)?' selected':''}>${esc(t)}</option>`;const L=V.cat.filter(c=>c.c===kat&&(!GEAR[kat]||fAda==='hep'||c.i===+fAda));
  return`<div class="box"><h2>Fiyatlar ve etkileri</h2><p class="d">Etki gücü %100 oyunun normalidir. %120 yaparsan o eşya ya da yükseltme yazan etkisini %20 fazla verir, çarşıdaki yazı da kendiliğinden değişir. Önceden satın almış oyuncular da yeni etkiyi alır.</p>
  <div class="sub">${CAT.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${k===kat}">${t}</button>`).join('')}</div>
  ${GEAR[kat]?`<div class="fl"><label>Ada<select data-fa="1">${op('hep','Bütün adalar',fAda)}${V.sef.map((s,k)=>op(k,(k+1)+'. '+s,fAda)).join('')}</select></label></div><p class="d">Her adada 6 eşya var: adanın kendi eşyası ve onun Bakır, Gümüş, Sedef, Rûmî, Altın işlemeli 5 kademesi. Kademelerin etkisi adanın kendi eşyasının etkisine göre ayarlanır; onların yalnız fiyatı değişir.</p>`:''}<div class="bulk"><span>Bu gruptaki bütün fiyatlar (bütün adalar):</span><button type="button" class="sm" data-bp="0.9">%10 ucuzlat</button><button type="button" class="sm" data-bp="1.1">%10 pahalılaştır</button><button type="button" class="sm" data-bp="0">Normale döndür</button></div>${L.map(urun).join('')}</div>`;}
 function genel(){return`<div class="box"><h2>Genel oranlar</h2><p class="d">Bütün oyunu birden etkiler. %100 oyunun normalidir.</p>${GEN.map(([k,t,d])=>{const x=curF(k),s=savF(k);return`<div class="it pr${D.fx[k]!=null?' ch':''}" data-r="${k}"><div class="nm"><b>${t}</b><small>${d}</small></div><div class="sv"><small>Kayıtlı</small><b class="${s!==100?'x':''}">%${s}</b></div><div>${adim('fx:'+k,x,x!==s,t)}</div></div>`;}).join('')}</div>`;}
 const OA=k=>k==='hep'?'Bütün özel günler':OG.GUN[k].ad,KAY={'-1':'1 gün önce','0':'takvimdeki gün','1':'1 gün sonra'};let TB={},TG='';
 const tarih=k=>{const d=new Date(),g=d.toDateString(),i=k+curG(k);if(g!==TG){TG=g;TB={};}return i in TB?TB[i]:TB[i]=OG.sonraki(k,curG(k),d);};
 const gunAd=(t,y)=>{const f=o=>t.toLocaleDateString('tr-TR',o);return f({day:'numeric',month:'long',...(y?{year:'numeric'}:{})});};
 function ozelSatir(k){const t=tarih(k),c=curO(k),h=curO('hep'),chg=D.oz[k]!=null||D.ozg[k]!=null,tek=t&&+t.bas===+t.son,ne=t?(tek?gunAd(t.bas,1):gunAd(t.bas)+' – '+gunAd(t.son,1)):'—',az=t&&!t.bugun?(t.uzak===1?'yarın':nf(t.uzak)+' gün sonra'):'';
  return`<div class="it oz${chg?' ch':''}${c||h?' off':''}" data-r="${k}"><div class="nm"><b>${esc(OA(k))}${t?.bugun&&!c&&!h?'<span class="tagb b">BUGÜN YAYINDA</span>':''}${c?'<span class="tagb m">KAPALI</span>':''}</b><small>${ne}${az?' · '+az:''}</small></div><div>${OG.GUN[k].din?`<label class="two"><small>Gün ayarı</small><select data-g="${k}" aria-label="${esc(OA(k))} gün ayarı">${['-1','0','1'].map(v=>`<option value="${v}"${+v===curG(k)?' selected':''}>${v==='0'?'Takvimle aynı':KAY[v]}</option>`).join('')}</select></label>`:`<small class="mt">${k==='anneler'?'Mayısın 2. pazarı':k==='babalar'?'Haziranın 3. pazarı':'Her yıl aynı gün'}</small>`}</div><button type="button" class="sw" role="switch" aria-checked="${!c}" data-o="${k}" aria-label="${esc(OA(k))}"><i></i><span>${c?'Kapalı':'Açık'}</span></button></div>`;}
 function ozel(){const h=curO('hep'),L=Object.keys(OG.GUN).sort((a,b)=>(tarih(a)?.uzak??9e3)-(tarih(b)?.uzak??9e3));
  return`<div class="box"><h2>Özel günler</h2><p class="d">Günü gelince ana sayfadaki talimin yerine o güne özel sahne kendiliğinden oynar, gün bitince talim geri gelir. Kapattığın günde talim oynamaya devam eder. Sahneler oyunu Türkçe oynayanlara görünür.</p>
  <div class="it oz top${D.oz.hep!=null?' ch':''}"><div class="nm"><b>Bütün özel günler</b><small>Tek düğmeyle hepsini kapatır. Aşağıdaki ayarların silinmez.</small></div><div></div><button type="button" class="sw" role="switch" aria-checked="${!h}" data-o="hep" aria-label="Bütün özel günler"><i></i><span>${h?'Kapalı':'Açık'}</span></button></div>
  ${L.map(ozelSatir).join('')}<p class="d" style="margin-top:14px">Dini günlerin tarihleri 2035 sonuna kadar yüklü. 2027 Diyanet takvimiyle karşılaştırıldı; sonraki yıllar hesaplama olduğu için bir gün oynayabilir. Diyanet farklı açıklarsa “Gün ayarı”ndan bir gün öne ya da geriye al, bayram geçince tekrar “Takvimle aynı” yap.</p></div>`;}
 function degisenler(){const a=[];for(const k in D.oz)a.push([OA(k),D.oz[k]?'açık → kapalı':'kapalı → açık']);for(const k in D.ozg)a.push([OA(k)+' günü',KAY[savG(k)]+' → '+KAY[D.ozg[k]]]);for(const i in D.lv){const o=D.lv[i];if(o.p!=null)a.push([ad(+i)+' gücü','%'+savP(i)+' → %'+o.p]);if(o.c!=null)a.push([ad(+i),o.c?'açık → bakımda':'bakımda → açık']);}
  for(const k in D.pr)a.push([BY[k].n+' fiyatı',nf(savR(k))+' → '+nf(D.pr[k])]);for(const k in D.fx)a.push([(BY[k]?BY[k].n+' etkisi':GEN.find(g=>g[0]===k)[1]),'%'+savF(k)+' → %'+D.fx[k]]);return a;}
 function ciz(){if(!S){root.innerHTML=`<div class="yc"><div class="box"><p class="${msg[1]}" role="status">${esc(msg[0]||'Ayarlar okunuyor…')}</p>${msg[1]==='bad'?'<button type="button" class="btn" data-again>Tekrar dene</button>':''}</div></div>`;return;}
  const a=document.activeElement,fi=root.contains(a)?(a.dataset.f?'[data-f="'+a.dataset.f+'"]':a.dataset.a?'[data-a="'+a.dataset.a+'"][data-d="'+a.dataset.d+'"]':a.dataset.i?'[data-i="'+a.dataset.i+'"]':a.dataset.p?'[data-p="'+a.dataset.p+'"]':a.dataset.o?'[data-o="'+a.dataset.o+'"]':a.dataset.g?'[data-g="'+a.dataset.g+'"]':null):null,ps=fi&&a.selectionStart;
  const g=degisenler().length;
  root.innerHTML=`<div class="yc"><div class="sub">${[['lv','Bölümler'],['pr','Fiyatlar ve etkiler'],['gn','Genel oranlar'],['oz','Özel günler']].map(([k,t])=>`<button type="button" data-s="${k}" aria-pressed="${k===sek}">${t}</button>`).join('')}</div>
  <p class="${msg[1]}" role="status">${esc(msg[0])}</p>${sek==='lv'?bolumler():sek==='pr'?fiyatlar():sek==='oz'?ozel():genel()}
  ${g?`<div class="save"><span>${nf(g)} değişiklik henüz kaydedilmedi</span><button type="button" class="btn" data-undo>Vazgeç</button><button type="button" class="btn p" data-save>Kontrol et ve kaydet</button></div>`:''}</div>`;
  if(fi){const e=root.querySelector(fi);if(e){e.focus({preventScroll:true});try{if(e.dataset.f==='ara')e.setSelectionRange(ps,ps);}catch(_){}}}}
 const sil=()=>{D={lv:{},pr:{},fx:{},oz:{},ozg:{}};};
 async function ac(){msg=['',''];if(!S)ciz();try{S=await oku()||{};for(const i of Object.keys(D.lv)){const o=D.lv[i];if(o.p!=null)setP(i,o.p);if(D.lv[i]?.c!=null)setC(i,o.c);}for(const k of Object.keys(D.fx))setF(k,D.fx[k]);for(const k of Object.keys(D.pr))setR(k,D.pr[k]);for(const k of Object.keys(D.oz))setO(k,D.oz[k]);for(const k of Object.keys(D.ozg))setG(k,D.ozg[k]);}catch(e){msg=['Ayarlar okunamadı. İnternetini kontrol edip tekrar dene.','bad'];S=null;}ciz();}
 async function kaydet(){if(busy)return;busy=true;const rev=S.rev|0,d=structuredClone(D);let cak=false;
  try{await degistir(cur=>{if(cur==null&&rev>0){cak=true;return null;}/* Firebase ilk denemede boş değer verebilir, gerçek değerle yeniden çağırır */cur=cur&&typeof cur==='object'?structuredClone(cur):{};cak=(cur.rev|0)!==rev;if(cak)return undefined;
    const lv=cur.lv||{},pr=cur.pr||{},fx=cur.fx||{};
    for(const i in d.lv){const o=Object.assign({},lv['l'+i]),q=d.lv[i];if(q.p!=null){if(q.p===100)delete o.p;else o.p=q.p;}if(q.c!=null){if(q.c)o.c=1;else delete o.c;}if(Object.keys(o).length)lv['l'+i]=o;else delete lv['l'+i];}
    for(const k in d.pr)if(d.pr[k]===BY[k].p)delete pr[k];else pr[k]=d.pr[k];for(const k in d.fx)if(d.fx[k]===100)delete fx[k];else fx[k]=d.fx[k];
    const y={rev:rev+1,at:Date.now()};if(Object.keys(lv).length)y.lv=lv;if(Object.keys(pr).length)y.pr=pr;if(Object.keys(fx).length)y.fx=fx;
    const oz=cur.oz||{},ozg=cur.ozg||{};for(const k in d.oz)if(d.oz[k])oz[k]=1;else delete oz[k];for(const k in d.ozg)if(d.ozg[k])ozg[k]=d.ozg[k];else delete ozg[k];if(Object.keys(oz).length)y.oz=oz;if(Object.keys(ozg).length)y.ozg=ozg;return y;});
   if(cak){S=await oku()||{};msg=['Bu arada ayarlar başka yerden değişmiş. Yeni kayıtlı değerleri yükledim; değişikliklerini kontrol edip tekrar kaydet.','bad'];}
   else{sil();S=await oku()||{};msg=['Kaydedildi. Oyuncular oyunu açınca, açık olanlar en geç 15 dakikada alır.','okk'];}
  }catch(e){msg=['Kaydedilemedi: '+(e.message||e)+'. Değişikliklerin duruyor, tekrar deneyebilirsin.','bad'];}
  busy=false;ciz();root.querySelector('[role=status]')?.scrollIntoView({block:'center'});}
 function sor(){const a=degisenler(),k=document.createElement('dialog');k.className='ycd';const kp=Object.values(D.lv).filter(o=>o.c).length,coz=[];for(let s=0;s<20;s++){let m=0;for(let q=1;q<=50;q++)if(curC(s*50+q))m++;if(m===50)coz.push(s+1);}
  k.innerHTML=`<h2>${nf(a.length)} değişiklik kaydedilsin mi?</h2><p>${kp?'Bakıma alınan bölümler haritada “Bakımda” görünür, oyuncular sıradaki bölüme geçer. ':''}${coz.length?coz.join(', ')+'. adanın bütün bölümleri kapanıyor; oyuncular bu adayı geçmiş sayılır. ':''}Bütün oyuncuları etkiler.</p><ul>${a.slice(0,300).map(([x,y])=>`<li><span>${esc(x)}</span><b>${esc(y)}</b></li>`).join('')}${a.length>300?`<li>ve ${nf(a.length-300)} değişiklik daha</li>`:''}</ul><div class="btns"><button type="button" class="btn p" value="1">Kaydet</button><button type="button" class="btn">Geri dön</button></div>`;
  document.body.append(k);k.addEventListener('click',e=>{const b=e.target.closest('button');if(b)k.close(b.value);});k.addEventListener('close',()=>{const v=k.returnValue;k.remove();if(v==='1')kaydet();});k.showModal();}
 const uygula=(id,v)=>{const j=id.indexOf(':'),t=id.slice(0,j),k=id.slice(j+1);if(t==='lv')setP(+k,v);else setF(k,v);};
 const deger=id=>{const j=id.indexOf(':');return id.startsWith('lv')?curP(+id.slice(j+1)):curF(id.slice(j+1));};
 const sayi=s=>{const v=parseInt(String(s).replace(/[^\d]/g,''),10);return isFinite(v)?v:null;};
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;const d=b.dataset;msg=['',''];
  if(d.again!=null)return ac();if(d.s){sek=d.s;n=50;return ciz();}if(d.k){kat=d.k;return ciz();}if(d.o){setO(d.o,curO(d.o)?0:1);return ciz();}
  if(d.a){uygula(d.a,deger(d.a)+ +d.d);return ciz();}if(d.c){const i=+d.c;setC(i,!curC(i));return ciz();}
  if(d.b!=null){for(const i of liste())setP(i,d.b==='0'?100:curP(i)+ +d.b);return ciz();}
  if(d.bp!=null){for(const c of V.cat)if(c.c===kat&&c.p>0)setR(c.k,d.bp==='0'?c.p:Math.round(curR(c.k)*d.bp/(c.p>=1000?50:5))*(c.p>=1000?50:5));return ciz();}
  if(d.more!=null){n+=100;return ciz();}if(d.undo!=null){sil();return ciz();}if(d.save!=null)sor();});
 root.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.i){const v=sayi(t.value);if(v!=null)uygula(d.i,v);setTimeout(ciz);}else if(d.p){const v=sayi(t.value);if(v!=null)setR(d.p,v);setTimeout(ciz);}else if(d.g){setG(d.g,+t.value);setTimeout(ciz);}else if(d.fa){fAda=t.value;ciz();}else if(d.f&&d.f!=='ara'){F[d.f]=t.value;n=50;ciz();}});
 root.addEventListener('input',e=>{if(e.target.dataset.f==='ara'){F.ara=e.target.value;if(F.ara&&F.ada==='0'&&!/^\d+$/.test(F.ara.trim()))F.ada='hep';n=50;ciz();}});
 addEventListener('beforeunload',e=>{if(degisenler().length)e.preventDefault();});
 return{ac,veri(st,et){ST=st;STL=et;if(S&&!root.contains(document.activeElement))ciz();else if(S&&document.activeElement?.tagName!=='INPUT')ciz();},ad,kirli:()=>degisenler().length};
}
// Oyunun gönderdiği bölüm sayaçları: yeni sürüm "g<1..1000>" ile yazar (doğru ada). Eski sürüm kazanma/kaybetmeyi ada ayırmadan 1-50 diye yazıyordu; yalnız 1. ada için yaklaşık kullanılır.
YCAyar.istatistik=raw=>{const o={};for(let i=1;i<=1000;i++){const g=raw['g'+i];if(g){o[i]={s:g.s|0,w:g.w|0,l:g.l|0};continue;}const e=raw[i],k=i<=50?(i%10?e:raw[100+i/10]):null;if(i<=50&&(e||k))o[i]={s:((e&&e.s)|0)+(i%10?0:(k&&k.s)|0),w:(k&&k.w)|0,l:(k&&k.l)|0,eski:1};else if(e&&e.s&&!(i>100&&i<106))o[i]={s:e.s|0,w:null,l:null};}return o;};
