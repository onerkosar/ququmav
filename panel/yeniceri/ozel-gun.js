// Özel günler: adlar ve tarihler. Oyundaki scripts/yard/ozel.js ile aynı hesap; ikisi birlikte değişmeli.
window.YC_OZEL=(()=>{
const OZG={rbayram:{ad:'Ramazan Bayramı',din:1},kbayram:{ad:'Kurban Bayramı',din:1},kasim:{ad:'10 Kasım Atatürk’ü Anma Günü',din:0},cocuk:{ad:'23 Nisan Ulusal Egemenlik ve Çocuk Bayramı',din:0},yilbasi:{ad:'Yılbaşı',din:0},kadinlar:{ad:'8 Mart Dünya Kadınlar Günü',din:0},canakkale:{ad:'18 Mart Çanakkale Zaferi ve Şehitler Günü',din:0},nevruz:{ad:'21 Mart Nevruz',din:0},emek:{ad:'1 Mayıs Emek ve Dayanışma Günü',din:0},anneler:{ad:'Anneler Günü',din:0},genclik:{ad:'19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramı',din:0},fetih:{ad:'29 Mayıs İstanbul’un Fethi',din:0},babalar:{ad:'Babalar Günü',din:0},temmuz:{ad:'15 Temmuz Demokrasi ve Milli Birlik Günü',din:0},zafer:{ad:'30 Ağustos Zafer Bayramı',din:0},cumhuriyet:{ad:'29 Ekim Cumhuriyet Bayramı',din:0},ogretmen:{ad:'24 Kasım Öğretmenler Günü',din:0},regaip:{ad:'Regaip Kandili',din:1},mirac:{ad:'Miraç Kandili',din:1},berat:{ad:'Berat Kandili',din:1},kadir:{ad:'Kadir Gecesi',din:1},mevlid:{ad:'Mevlid Kandili',din:1},hicri:{ad:'Hicri Yılbaşı',din:1},asure:{ad:'Aşure Günü',din:1},ramazan:{ad:'Ramazan Ayı',din:1}};
const OZ_SABIT={yilbasi:['12-31','01-01'],kadinlar:['03-08'],canakkale:['03-18'],nevruz:['03-21'],cocuk:['04-23'],emek:['05-01'],genclik:['05-19'],fetih:['05-29'],temmuz:['07-15'],zafer:['08-30'],cumhuriyet:['10-29'],kasim:['11-10'],ogretmen:['11-24']};
// Dini günler (kandiller akşamı idrak edilen gün). 2027 Diyanet takvimiyle aynıdır.
const OZ_DINI={2026:'regaip1210',
2027:'mirac0104 berat0122 ramazan0208 kadir0305 rbayram0309 kbayram0516 hicri0606 asure0615 mevlid0813 regaip1202 mirac1224',
2028:'berat0111 ramazan0128 kadir0222 rbayram0226 kbayram0505 hicri0525 asure0603 mevlid0802 regaip1123 mirac1213 berat1230',
2029:'ramazan0116 kadir0210 rbayram0214 kbayram0424 hicri0514 asure0523 mevlid0723 regaip1108 mirac1203 berat1220',
2030:'ramazan0105 kadir0130 rbayram0204 kbayram0413 hicri0504 asure0513 mevlid0712 regaip1031 mirac1122 berat1210 ramazan1226',
2031:'kadir0120 rbayram0124 kbayram0402 hicri0423 asure0502 mevlid0701 regaip1023 mirac1112 berat1129 ramazan1216',
2032:'kadir0110 rbayram0114 kbayram0322 hicri0411 asure0420 mevlid0619 regaip1007 mirac1031 berat1118 ramazan1204 kadir1229',
2033:'rbayram0103 kbayram0312 hicri0401 asure0410 mevlid0609 regaip0929 mirac1020 berat1107 ramazan1123 kadir1218 rbayram1223',
2034:'kbayram0301 hicri0322 asure0331 mevlid0529 regaip0914 mirac1009 berat1027 ramazan1112 kadir1207 rbayram1212',
2035:'kbayram0219 hicri0311 asure0320 mevlid0519 regaip0906 mirac0928 berat1016 ramazan1101 kadir1126 rbayram1201'};
function ozBul(d,c){c=c||{};const kap=c.oz||{},kay=c.ozg||{};if(kap.hep===1)return [];const gun=(y,m,g)=>Math.round(Date.UTC(y,m-1,g)/864e5),y=d.getFullYear(),b=gun(y,d.getMonth()+1,d.getDate()),mg=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),o=[];
 for(const k in OZ_SABIT)if(OZ_SABIT[k].includes(mg))o.push(k);
 const pz=(ay,n)=>{const i=new Date(Date.UTC(y,ay-1,1)).getUTCDay();return gun(y,ay,1+(7-i)%7+7*(n-1));};if(b===pz(5,2))o.push('anneler');if(b===pz(6,3))o.push('babalar');
 const L=[];for(const q of [y-1,y,y+1])for(const s of (OZ_DINI[q]||'').split(' '))if(s){const k=s.slice(0,-4);L.push([k,gun(q,+s.slice(-4,-2),+s.slice(-2))+(kay[k]===1?1:kay[k]===-1?-1:0)]);}
 for(const [k,a] of L){const n=k==='rbayram'?3:k==='kbayram'?4:1;if(k==='ramazan'){const s=L.filter(q=>q[0]==='rbayram'&&q[1]>a).sort((p,r)=>p[1]-r[1])[0];if(b>=a&&b<(s?s[1]:a+30))o.push(k);}else if(b>=a&&b<a+n)o.push(k);}
 let r=o.filter(k=>kap[k]!==1&&OZG[k]);if(r.length>1)r=r.filter(k=>k!=='ramazan');return r.includes('kasim')?['kasim']:r;}
// Günün bugünden sonraki ilk başlangıcı ve süresi. kay: -1, 0, 1
function sonraki(k,kay,d0){const oz={};for(const q in OZG)if(q!==k)oz[q]=1;const c={oz,ozg:{[k]:kay||0}},g=i=>new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i),var_=i=>ozBul(g(i),c).length>0;for(let i=0;i<500;i++)if(var_(i)){let b=i,n=1;while(b>i-40&&var_(b-1))b--;while(var_(i+n)&&n<40)n++;return{bugun:i===0,uzak:i,bas:g(b),son:g(i+n-1)};}return null;}
return{GUN:OZG,bul:ozBul,sonraki};})();
