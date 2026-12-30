#!/usr/bin/env python3
"""QUQUMAV sitesini üretir. Kullanım: python3 _kaynak/uret.py
Dokunmadığı yerler: panel/, canli/, app-ads.txt, ads.txt, CNAME, yeniceri/indir/."""
import os, re, html, json, sys
K=os.path.dirname(os.path.abspath(__file__)); S=os.path.dirname(K); sys.path.insert(0,K); sys.dont_write_bytecode=True
from oyunlar import G
from rehberler import R
SITE='https://ququmav.com/'; e=html.escape
GI={g['id']:g for g in G}; RI={r['id']:r for r in R}
ADS='<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8318784284870527" crossorigin="anonymous"></script>'
YOL={'home':('index.html','en/index.html'),'guides':('rehber/index.html','en/guides/index.html'),'about':('hakkimizda.html','en/about.html'),'contact':('iletisim.html','en/contact.html')}
for g in G: YOL['g:'+g['id']]=(f"oyunlar/{g['id']}.html",f"en/games/{g['id']}.html")
for r in R: YOL['r:'+r['id']]=(f"rehber/{r['id']}.html",f"en/guides/{r['id']}.html")
T=lambda l,a,b:(a,b)[l]
urls=[]
def temiz(p): return SITE+re.sub(r'index\.html$','',p)
def nav(up,l,key):
    h=lambda k:up+YOL[k][l]
    diger=YOL.get(key,YOL['home'])[1-l]
    return f'''<a class="atla" href="#icerik">{T(l,'İçeriğe geç','Skip to content')}</a>
<header class="top"><div class="wrap"><a class="brand" href="{h('home')}"><img src="{up}img/logo.png" alt="QUQUMAV" width="148" height="60"></a>
<nav aria-label="{T(l,'Ana menü','Main menu')}"><a href="{h('home')}#{T(l,'oyunlar','games')}">{T(l,'Oyunlar','Games')}</a><a href="{h('guides')}">{T(l,'Rehberler','Guides')}</a><a href="{h('about')}">{T(l,'Hakkımızda','About')}</a><a href="{h('contact')}">{T(l,'İletişim','Contact')}</a><a class="dil" href="{up}{diger}" lang="{T(l,'en','tr')}">{T(l,'English','Türkçe')}</a></nav></div></header>'''
def foot(up,l):
    h=lambda k:up+YOL[k][l]; en=T(l,'','#en')
    return f'''<footer class="foot"><div class="wrap fgrid"><div><img src="{up}img/logo.png" alt="" width="148" height="60" loading="lazy"><p>© 2026 QUQUMAV</p></div>
<div><b>{T(l,'Oyunlar','Games')}</b>{''.join(f'<a href="{h("g:"+g["id"])}">{e(g["ad"][l])}</a>' for g in G)}</div>
<div><b>{T(l,'Rehberler','Guides')}</b><a href="{h('guides')}">{T(l,'Bütün rehberler','All guides')}</a><a href="{h('r:yirmi-ada-gercek-tarih')}">{T(l,'20 adanın tarihi','History of the 20 islands')}</a><a href="{h('r:yeniceri-ilk-ada')}">{T(l,'Yeniçeri: ilk ada','Yeniçeri: first island')}</a></div>
<div><b>QUQUMAV</b><a href="{h('about')}">{T(l,'Hakkımızda','About')}</a><a href="{h('contact')}">{T(l,'İletişim','Contact')}</a><a href="{up}gizlilik/index.html{en}">{T(l,'Gizlilik politikası','Privacy policy')}</a><a href="https://www.instagram.com/ququmav">Instagram</a></div></div></footer>'''
def yaz(key,l,title,desc,govde,img='img/oyun/paylas.jpg',ld=None,cls=''):
    p=YOL[key][l]; up='../'*p.count('/'); u=temiz(p); urls.append((key,l))
    d=f'''<!doctype html>
<html lang="{T(l,'tr','en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{u}">
<link rel="alternate" hreflang="tr" href="{temiz(YOL[key][0])}">
<link rel="alternate" hreflang="en" href="{temiz(YOL[key][1])}">
<link rel="alternate" hreflang="x-default" href="{temiz(YOL[key][1])}">
<meta property="og:type" content="website"><meta property="og:site_name" content="QUQUMAV">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{u}"><meta property="og:image" content="{SITE}{img}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}favicon.ico" sizes="any"><link rel="icon" href="{up}favicon-32.png" type="image/png" sizes="32x32"><link rel="apple-touch-icon" href="{up}apple-touch-icon.png">
<meta name="theme-color" content="#000000">
<link rel="stylesheet" href="{up}style.css">
{('<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>') if ld else ''}
{ADS}
</head>
<body class="{cls}">
{nav(up,l,key)}
<main id="icerik">
{govde}
</main>
{foot(up,l)}
</body>
</html>
'''
    f=os.path.join(S,p); os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'w').write(d)
def boyut(g): return (1280,591) if g['land'] else (640,1385)
def im(up,g,i,alt,extra='loading="lazy"'):
    w,h=boyut(g); return f'<img src="{up}img/oyun/{g["id"]}-{i}.webp" alt="{e(alt)}" width="{w}" height="{h}" {extra}>'
def magaza(g):
    o=''
    if g['android']: o+=f'<a class="btn" href="{g["android"]}">Google Play</a>'
    if g['ios']: o+=f'<a class="btn" href="{g["ios"]}">App Store</a>'
    return f'<div class="btns">{o}</div>'
def rkart(up,r,l):
    g=GI[r['oyun']]
    return f'''<a class="rkart" style="--c:{g['renk']}" href="{up}{YOL['r:'+r['id']][l]}"><span class="rimg {'' if g['land'] else 'dik'}"><img src="{up}img/oyun/{r['img']}.webp" alt="" loading="lazy" width="{boyut(g)[0]}" height="{boyut(g)[1]}"></span><span class="ry"><small>{e(g['ad'][l])}</small><b>{e(r['ad'][l])}</b><span>{e(r['oz'][l])}</span></span></a>'''
def md(t):
    o=[];mode=None
    def kapat():
        nonlocal mode
        if mode=='ul':o.append('</ul>')
        if mode=='tb':o.append('</tbody></table></div>')
        mode=None
    for s in t.split('\n'):
        s=s.strip()
        if s.startswith('- '):
            if mode!='ul': kapat(); o.append('<ul>'); mode='ul'
            m=re.match(r'([^:.?!]{3,48}): (.+)',s[2:])
            o.append('<li>'+(f'<b>{e(m[1])}:</b> {e(m[2])}' if m else e(s[2:]))+'</li>')
        elif s.startswith('| '):
            c=[e(x.strip()) for x in s[2:].split('|')]
            if mode!='tb': kapat(); o.append('<div class="tablewrap"><table><thead><tr>'+''.join(f'<th>{x}</th>' for x in c)+'</tr></thead><tbody>'); mode='tb'
            else: o.append('<tr>'+''.join(f'<td>{x}</td>' for x in c)+'</tr>')
        else:
            kapat(); o.append(f'<h2>{e(s[3:])}</h2>' if s.startswith('## ') else f'<p>{e(s)}</p>')
    kapat(); return '\n'.join(o)

for l in (0,1):
    # --- ana sayfa
    up=T(l,'','../')
    pan=''.join(f'''<a class="pano" style="--c:{g['renk']}" href="{up}{YOL['g:'+g['id']][l]}">{im(up,g,g['kart'],'','fetchpriority="high"' if i==0 else '')}<span class="pk"><img src="{up}img/{g['id']}.webp" alt="" width="56" height="56"><span><b>{e(g['ad'][l])}</b><small>{e(g['tur'][l])}</small></span></span></a>''' for i,g in enumerate(G))
    y=G[0]
    liste=''.join(f'''<article class="osatir" style="--c:{g['renk']}"><a class="oimg {'' if g['land'] else 'dik'}" href="{up}{YOL['g:'+g['id']][l]}" tabindex="-1" aria-hidden="true">{im(up,g,2,'')}{'' if g['land'] else im(up,g,3,'')+im(up,g,4,'')}</a><div><p class="tur">{e(g['tur'][l])}</p><h3><a href="{up}{YOL['g:'+g['id']][l]}">{e(g['ad'][l])}</a></h3><p>{e(g['ozet'][l])}</p><p class="ince">{e(g['kunye'][0][1][l])}. {e(g['kunye'][2 if g['id']=='oyuncak-atolyesi' else 3][1][l])}.</p>{magaza(g)}</div></article>''' for g in G)
    yaz('home',l,T(l,'QUQUMAV: iPhone ve Android için mobil oyunlar','QUQUMAV: mobile games for iPhone and Android'),T(l,'Bağımsız oyun stüdyosu QUQUMAV\'ın ücretsiz mobil oyunları: Yeniçeri, Kızıl Zambak, Sledge Smash, Block Core ve Oyuncak Atölyesi. Oyun tanıtımları ve rehberler.','Free mobile games from independent studio QUQUMAV: Yeniçeri, Kızıl Zambak, Sledge Smash, Block Core and Toy Workshop. Game pages and guides.'),
f'''<section class="giris"><div class="wrap"><h1>{T(l,'Küçük ekranlar için büyük oyunlar.','Big games for small screens.')}</h1><p>{T(l,'QUQUMAV bağımsız bir mobil oyun stüdyosu. Bir gün kale kuşatıyor, ertesi gün oyuncak tamir ediyoruz. Oyunlarımızın hepsi ücretsiz.','QUQUMAV is an independent mobile game studio. One day we besiege castles, the next we repair toys. All our games are free.')}</p></div>
<div class="panolar">{pan}</div></section>
<section class="wrap" id="{T(l,'oyunlar','games')}"><h2 class="bas">{T(l,'Oyunlarımız','Our games')}</h2>{liste}</section>
<section class="wrap"><h2 class="bas">{T(l,'Oynamadan önce oku','Read before you play')}</h2><p class="alt">{T(l,'Bölüm taktikleri, blok tabloları ve oyunların arkasındaki gerçek tarih.','Level tactics, block tables and the real history behind the games.')}</p><div class="rgrid">{''.join(rkart(up,r,l) for r in R)}</div></section>
<section class="wrap son"><h2 class="bas">{T(l,'Bir şey mi bozuk, aklına bir fikir mi geldi?','Found a bug, or have an idea?')}</h2><p class="alt">{T(l,'Gelen her mesajı okuyoruz, düzeltmelerin çoğu oyuncuların yazdıklarından çıkıyor.','We read every message, and many of our fixes start with what players write to us.')}</p><div class="btns"><a class="btn dolu" href="{up}{YOL['contact'][l]}">{T(l,'Bize yaz','Write to us')}</a></div></section>''',
      ld={'@context':'https://schema.org','@type':'Organization','name':'QUQUMAV','url':SITE,'logo':SITE+'img/icon-192.png','email':'info@ququmav.com','sameAs':['https://www.instagram.com/ququmav']})
    # --- oyunlar
    for g in G:
        up=T(l,'../','../../')
        gal=''.join(f'<li>{im(up,g,i,g["ad"][l]+T(l," ekran görüntüsü "," screenshot ")+str(i))}</li>' for i in range(1,g['n']+1) if i!=g['kart'])
        bol=''.join('<section><h2>'+e(b[0][l])+'</h2>'+''.join(f'<p>{e(p[l])}</p>' for p in b[1:])+'</section>' for b in g['bolum'])
        dl=''.join(f'<div><dt>{e(a[l])}</dt><dd>{e(b[l])}</dd></div>' for a,b in g['kunye'])
        sss=''.join(f'<details><summary>{e(q[l])}</summary><p>{e(a[l])}</p></details>' for q,a in g['sss'])
        plat=[x for x,k in (('Android','android'),('iOS','ios')) if g[k]]
        yaz('g:'+g['id'],l,f"{g['ad'][l]}: {g['tur'][l]} | QUQUMAV",g['ozet'][l],
f'''<div class="oyun" style="--c:{g['renk']}">
<section class="ohero"><div class="wrap ohg {'' if g['land'] else 'dikey'}"><div><img class="ikon" src="{up}img/{g['id']}.webp" alt="" width="96" height="96"><h1>{e(g['ad'][l])}</h1><p class="slogan">{e(g['slogan'][l])}</p><p>{e(g['ozet'][l])}</p>{magaza(g)}</div><div class="kare">{im(up,g,g['kart'],g['ad'][l],'fetchpriority="high"')}</div></div></section>
<div class="wrap"><dl class="kunye">{dl}</dl></div>
<ul class="galeri {'' if g['land'] else 'dik'}" tabindex="0" aria-label="{T(l,'Ekran görüntüleri','Screenshots')}">{gal}</ul>
<div class="wrap metin">{bol}
<section><h2>{T(l,'Nasıl oynanır?','How to play')}</h2><ol>{''.join(f'<li>{e(a[l])}</li>' for a in g['adim'])}</ol></section>
<section><h2>{T(l,'Birkaç ipucu','A few tips')}</h2><ul>{''.join(f'<li>{e(a[l])}</li>' for a in g['ipucu'])}</ul></section>
<section><h2>{T(l,'Sık sorulanlar','Common questions')}</h2>{sss}</section></div>
<div class="wrap"><h2 class="bas">{T(l,'Bu oyunun rehberi','Guides for this game')}</h2><div class="rgrid">{''.join(rkart(up,RI[r],l) for r in g['rehber'])}</div>
<p class="alt gz"><a href="{up}gizlilik/{g['id']}.html{T(l,'','#en')}">{e(g['ad'][l])}: {T(l,'gizlilik politikası','privacy policy')}</a></p></div></div>''',
          img=f"img/oyun/{g['id']}-{g['kart']}.webp",
          ld={'@context':'https://schema.org','@type':'VideoGame','name':g['ad'][l],'description':g['ozet'][l],'genre':g['tur'][l],'operatingSystem':', '.join(plat),'applicationCategory':'Game','image':f"{SITE}img/{g['id']}.webp",'offers':{'@type':'Offer','price':'0','priceCurrency':'TRY'},'publisher':{'@type':'Organization','name':'QUQUMAV','url':SITE}})
    # --- rehberler
    up=T(l,'../','../../')
    yaz('guides',l,T(l,'Oyun rehberleri | QUQUMAV','Game guides | QUQUMAV'),T(l,'QUQUMAV oyunları için taktikler, tablolar ve arka plan yazıları.','Tactics, tables and background reading for QUQUMAV games.'),
f'''<section class="wrap sayfa"><h1>{T(l,'Rehberler','Guides')}</h1><p class="slogan">{T(l,'Takıldığın bölümü geçmek, altınını doğru yere harcamak ya da oyunun arkasındaki hikâyeyi öğrenmek için.','For getting past a tricky level, spending your gold wisely or learning the story behind a game.')}</p><div class="rgrid">{''.join(rkart(up,r,l) for r in R)}</div></section>''')
    for r in R:
        g=GI[r['oyun']]; diger=[x for x in R if x is not r][:3]
        yaz('r:'+r['id'],l,f"{r['ad'][l]} | QUQUMAV",r['oz'][l],
f'''<article class="wrap metin yazi" style="--c:{g['renk']}"><p class="tur"><a href="{up}{YOL['g:'+g['id']][l]}">{e(g['ad'][l])}</a></p><h1>{e(r['ad'][l])}</h1><p class="slogan">{e(r['oz'][l])}</p>
<figure class="{'' if g['land'] else 'dik'}"><img src="{up}img/oyun/{r['img']}.webp" alt="{e(g['ad'][l])}" width="{boyut(g)[0]}" height="{boyut(g)[1]}"></figure>
{md(r[T(l,'tr','en')])}
<aside class="oyna"><img src="{up}img/{g['id']}.webp" alt="" width="72" height="72" loading="lazy"><div><b>{e(g['ad'][l])}</b><p>{e(g['slogan'][l])}</p>{magaza(g)}</div></aside></article>
<section class="wrap"><h2 class="bas">{T(l,'Sıradaki rehberler','More guides')}</h2><div class="rgrid">{''.join(rkart(up,x,l) for x in diger)}</div></section>''',
          img=f"img/oyun/{r['img']}.webp",ld={'@context':'https://schema.org','@type':'Article','headline':r['ad'][l],'description':r['oz'][l],'inLanguage':T(l,'tr','en'),'datePublished':'2026-12-30','image':f"{SITE}img/oyun/{r['img']}.webp",'author':{'@type':'Organization','name':'QUQUMAV'},'publisher':{'@type':'Organization','name':'QUQUMAV'}})
    # --- hakkımızda, iletişim
    up=T(l,'','../'); gl=lambda i:f'<a href="{up}{YOL["g:"+i][l]}">{e(GI[i]["ad"][l])}</a>'
    yaz('about',l,T(l,'Hakkımızda | QUQUMAV','About | QUQUMAV'),T(l,'QUQUMAV kimdir, hangi oyunları yapıyor, reklam ve güncelleme konusunda nasıl çalışıyor?','Who QUQUMAV is, which games we make and how we handle ads and updates.'),
T(l,f'''<article class="wrap metin yazi"><h1>Hakkımızda</h1><p class="slogan">QUQUMAV, iPhone ve Android için oyun yapan bağımsız bir stüdyo.</p>
<p>Adımızın içinde bir baykuş saklı. Logomuzdaki iki göz ve gaga, adın ilk harflerinden çıkıyor.</p>
<h2>Ne tür oyunlar yapıyoruz?</h2><p>Tek bir türe bağlı kalmıyoruz. {gl('yeniceri')} çizgi film havasında bir Osmanlı macerası. {gl('kizil-zambak')} siluetlerle anlatılan karanlık bir samuray hikâyesi. {gl('sledge-smash')} ile {gl('block-core')} kısa molalara sığan bulmacalar. {gl('oyuncak-atolyesi')} ise çocuklar için.</p>
<p>Ortak noktaları şu: indirir indirmez oynanıyorlar, hesap açmanı istemiyorlar ve bir bölüm birkaç dakikada bitiyor.</p>
<h2>Oyunlar neden ücretsiz?</h2><p>Oyunlarımızı reklamlarla ayakta tutuyoruz. Ek altın, ipucu ya da yeniden doğma gibi ödüllü reklamları izlemek sana kalmış.</p>
<h2>Güncellemeler</h2><p>Mağaza yorumlarını ve gelen e-postaları okuyoruz. Yeniçeri\'nin çevrimiçi modları, rütbe sistemi ve pek çok dövüş ayarı yayından sonra eklendi. Bir hata bulduysan <a href="{YOL['contact'][0]}">bize yaz</a>, en hızlı yol bu.</p>
<h2>Verilerin</h2><p>Adını, telefonunu ya da e-postanı sormuyoruz. Her oyunun neyi neden kaydettiğini <a href="gizlilik/index.html">gizlilik sayfasında</a> tek tek yazdık.</p></article>''',
f'''<article class="wrap metin yazi"><h1>About us</h1><p class="slogan">QUQUMAV is an independent studio making games for iPhone and Android.</p>
<p>There is an owl hidden in our name. The two eyes and the beak in our logo come from its first letters.</p>
<h2>What kind of games do we make?</h2><p>We don\'t stick to one genre. {gl('yeniceri')} is an Ottoman adventure with a cartoon spirit. {gl('kizil-zambak')} is a dark samurai story told in silhouettes. {gl('sledge-smash')} and {gl('block-core')} are puzzles that fit into a short break. {gl('oyuncak-atolyesi')} is for kids.</p>
<p>What they share: you can play right after downloading, none of them asks you to open an account, and a level takes a few minutes.</p>
<h2>Why are the games free?</h2><p>Ads keep our games running. Rewarded ads for extra gold, hints or a revive are up to you.</p>
<h2>Updates</h2><p>We read store reviews and the e-mails we get. Yeniçeri\'s online modes, its rank system and many combat tweaks were added after release. If you find a bug, <a href="contact.html">write to us</a>. It is the quickest way to get it fixed.</p>
<h2>Your data</h2><p>We don\'t ask for your name, phone number or e-mail. Our <a href="../gizlilik/index.html#en">privacy page</a> explains what each game stores and why.</p></article>'''))
    konu=lambda s:'mailto:info@ququmav.com?subject='+__import__('urllib.parse').parse.quote(s)
    yaz('contact',l,T(l,'İletişim | QUQUMAV','Contact | QUQUMAV'),T(l,'QUQUMAV\'a hata bildirimi, öneri, iş birliği ve veri silme talepleri için ulaş.','Contact QUQUMAV about bugs, ideas, business or data deletion requests.'),
T(l,f'''<article class="wrap metin yazi"><h1>İletişim</h1><p class="slogan">Bütün konular için tek adres: <a href="mailto:info@ququmav.com">info@ququmav.com</a></p>
<h2>Hata bildirimi</h2><p>Sorunu hızlı bulabilmemiz için e-postana şunları ekle:</p><ul><li>Oyunun adı ve sürümü</li><li>Telefon modelin</li><li>Hangi bölümde, ne yaparken oldu?</li><li>Varsa ekran görüntüsü ya da kısa bir video</li></ul><div class="btns"><a class="btn dolu" href="{konu('Hata bildirimi')}">Hata bildir</a></div>
<h2>Öneri ve iş birliği</h2><p>Yeni bölüm fikri, çeviri düzeltmesi, basın ya da reklam konusu fark etmez, aynı adrese yaz. Instagram\'da <a href="https://www.instagram.com/ququmav">@ququmav</a> hesabından da bizi takip edebilirsin.</p>
<h2>Verilerimin silinmesini istiyorum</h2><p>Oyunun adını ve varsa kullanıcı adını yazman yeterli. Talebini en geç 30 gün içinde tamamlarız. Ayrıntılar <a href="gizlilik/index.html#veri-silme">gizlilik sayfasında</a>.</p></article>''',
f'''<article class="wrap metin yazi"><h1>Contact</h1><p class="slogan">One address for everything: <a href="mailto:info@ququmav.com">info@ququmav.com</a></p>
<h2>Reporting a bug</h2><p>These details help us find the problem quickly:</p><ul><li>The game and its version</li><li>Your phone model</li><li>Which level you were in and what you were doing</li><li>A screenshot or a short video, if you have one</li></ul><div class="btns"><a class="btn dolu" href="{konu('Bug report')}">Report a bug</a></div>
<h2>Ideas and business</h2><p>Level ideas, translation fixes, press and advertising all go to the same address. You can also follow us on Instagram at <a href="https://www.instagram.com/ququmav">@ququmav</a>.</p>
<h2>Deleting your data</h2><p>Tell us the game and your username, if you have one. We complete requests within 30 days. See the <a href="../gizlilik/index.html#data-deletion">privacy page</a> for details.</p></article>'''))

# --- gizlilik sayfaları: metne dokunmadan üst/alt menü yenilenir
for f in sorted(os.listdir(S+'/gizlilik')):
    p=f'{S}/gizlilik/{f}'; s=open(p).read()
    s=re.sub(r'(<a class="atla".*?</a>\s*)?<header class="top">.*?</header>',lambda m:nav('../',0,'home').replace('#icerik','#gizlilik-metni'),s,flags=re.S)
    s=re.sub(r'<footer class="foot">.*?</footer>',lambda m:foot('../',0),s,flags=re.S)
    s=re.sub(r'<main(?: id="gizlilik-metni")? class="wrap">','<main id="gizlilik-metni" class="wrap">',s)
    open(p,'w').write(s)
sm='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{temiz(YOL[k][l])}</loc></url>\n' for k,l in urls)+''.join(f'<url><loc>{SITE}gizlilik/{f if f!="index.html" else ""}</loc></url>\n' for f in sorted(os.listdir(S+'/gizlilik')))+'</urlset>\n'
open(S+'/sitemap.xml','w').write(sm);
rb=open(S+'/robots.txt').read()
if 'Sitemap:' not in rb: open(S+'/robots.txt','a').write(f'\nSitemap: {SITE}sitemap.xml\n')
open(S+'/404.html','w').write(f'''<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sayfa bulunamadı | QUQUMAV</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/style.css"></head><body>{nav('/',0,'home')}<main id="icerik" class="wrap metin yazi"><h1>Bu sayfa yıkılmış.</h1><p class="slogan">Aradığın adres taşınmış ya da hiç var olmamış olabilir. This page does not exist.</p><div class="btns"><a class="btn dolu" href="/">Ana sayfa</a><a class="btn" href="/en/">English</a></div></main>{foot('/',0)}</body></html>''')
print(len(urls),'sayfa')
