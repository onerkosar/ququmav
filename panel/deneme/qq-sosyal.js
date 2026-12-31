/* Ququmav sosyal modül (Yeniçeri): isteğe bağlı kullanıcı adı + 4 haneli şifre ile bulut kaydı,
 * enler listesi, duyuru panosu, hediye kutusu. Oyun döngüsünde hiçbir şey çalışmaz; ağ yoksa sessizce atlar.
 * Oyunla bağlantı yalnızca window.YC_SOC üzerinden (kaydı oku/yaz, hediye ver, istatistik). */
(function () {
  'use strict';
  var DB = 'https://ququmav-panel-default-rtdb.europe-west1.firebasedatabase.app';
  var R = '/g/yeniceri';
  var SV = { '.sv': 'timestamp' };
  function A() { return window.YC_SOC || null; }
  function Q() { return window.QQ || null; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem('qqs_' + k); if (v === null) localStorage.removeItem('qqs_' + k); else localStorage.setItem('qqs_' + k, v); } catch (e) {} return null; }
  var TR = (function () { try { var l = (localStorage.getItem('yeniceri_lang') || '').slice(0, 2); if (l && l !== 'au') return l === 'tr'; return String(navigator.language || '').slice(0, 2) === 'tr'; } catch (e) { return true; } })();
  // 8 dil: Türkçe asıl metin oyunun sözlüğünden (I18N) çevrilir; sözlükte yoksa İngilizcesi kullanılır
  function LG() { try { return (window.I18N && I18N.lang) || (TR ? 'tr' : 'en'); } catch (e) { return TR ? 'tr' : 'en'; } }
  function t(tr, en) { var l = LG(); if (l === 'tr') return tr; try { if (window.I18N && I18N.T) { var x = I18N.T(tr); if (x !== tr) return x; } } catch (e) {} return en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nf(n) { try { var l = LG(); return Number(n || 0).toLocaleString(l === 'tr' ? 'tr-TR' : l === 'en' ? 'en-US' : 'de-DE'); } catch (e) { return String(n | 0); } }

  // ---------- ağ ----------
  function req(method, path, body, q) {
    return new Promise(function (res) {
      try {
        var ctl = window.AbortController ? new AbortController() : null;
        var to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 10000);
        fetch(DB + path + '.json' + (q || (method === 'GET' ? '' : '?print=silent')), { method: method, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl ? ctl.signal : undefined, cache: 'no-store' })
          .then(function (r) { clearTimeout(to); return r.json().catch(function () { return null; }).then(function (j) { res({ ok: r.ok, st: r.status, j: j }); }); },
            function () { clearTimeout(to); res({ ok: false, st: 0, j: null }); });
      } catch (e) { res({ ok: false, st: 0, j: null }); }
    });
  }

  // ---------- ad ve filtre ----------
  var TRM = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function nkey(n) { return String(n || '').replace(/[çğıİöşüÇĞÖŞÜâîû]/g, function (c) { return TRM[c]; }).toLowerCase().replace(/[^a-z0-9_]/g, ''); }
  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '|': 'i' };
  function norm(s) { s = String(s || '').replace(/[çğıİöşüÇĞÖŞÜâîû]/g, function (c) { return TRM[c]; }).toLowerCase().replace(/[0-9@$!|]/g, function (c) { return LEET[c] || c; }).replace(/[^a-z]/g, ''); return s.replace(/(.)\1+/g, '$1'); }
  // parça geçerse reddedilir (küfür, dine/ırka hakaret, nefret, cinsellik, resmî kılık)
  var SUB = ['amkoy', 'amkc', 'amkk', 'anaskm', 'orospu', 'orosbu', 'orspu', 'amina', 'aminak', 'amcik', 'amck', 'amcuk', 'sikis', 'siktir', 'sikerim', 'sikim', 'sikik', 'sikiy', 'sikeyim', 'yarrak', 'yarak', 'yarag', 'pezevenk', 'kahpe', 'kaltak', 'gavat', 'ibne', 'pust', 'yavsak', 'serefsiz', 'fahise', 'surtuk', 'kancik', 'godos', 'tasak', 'tassak', 'anasini', 'avradini', 'bacini', 'allahini', 'allahsiz', 'peygamberini', 'dinini', 'dinsiz', 'kitabini', 'imanini', 'imansiz', 'kafir', 'gavur', 'zenci', 'cingene', 'yahudidolu', 'ermenidolu', 'kurdo', 'fuck', 'fuk', 'fck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'whore', 'slut', 'bastard', 'asshole', 'motherf', 'nigg', 'niga', 'nigr', 'faggot', 'retard', 'rape', 'porn', 'penis', 'vagina', 'hitler', 'nazi', 'isis', 'jihad', 'terorist', 'terrorist', 'pkk', 'deas', 'isid', 'sexy', 'seks', 'tits', 'boob', 'kike', 'chink', 'admin', 'ququmav', 'moderator', 'yetkili', 'resmi', 'official', 'support', 'destek'];
  var EQ = ['anal', 'amk', 'amq', 'aq', 'mk', 'oc', 'pic', 'sik', 'got', 'am', 'sex', 'kkk', 'cum', 'ass', 'fag', 'aw'];
  var SUBN = SUB.map(norm), EQN = EQ.map(norm);
  function badName(n) {
    var s = norm(n), raw = String(n || '').toLowerCase(), s2 = norm(String(n || '').replace(/[0-9_]/g, ''));
    if (/kkk/.test(raw)) return true;
    if (EQN.indexOf(s) >= 0 || EQN.indexOf(s2) >= 0) return true;
    var extra = []; try { var b = Q() && Q().cfg('banw', null); if (b) extra = (Array.isArray(b) ? b : String(b).split(/[,\n]/)).map(norm).filter(function (x) { return x.length >= 2; }); } catch (e) {}
    var L = SUBN.concat(extra);
    for (var i = 0; i < L.length; i++) if (L[i] && (s.indexOf(L[i]) >= 0 || s2.indexOf(L[i]) >= 0)) return true;
    return false;
  }
  function nameErr(n) {
    n = String(n || '').trim();
    if (n.length < 3 || n.length > 14) return t('Ad 3–14 harf olmalı.', 'Name must be 3–14 characters.');
    if (!/^[A-Za-zÇĞİÖŞÜçğıöşü0-9_]+$/.test(n)) return t('Sadece harf, rakam ve _ kullan.', 'Use only letters, digits and _.');
    if (nkey(n).length < 3) return t('Ad en az 3 harf/rakam içermeli.', 'Name needs at least 3 letters/digits.');
    if (badName(n)) return t('Bu ad uygun değil, başka bir ad seç.', 'This name is not allowed, pick another.');
    return '';
  }
  function sha(s) {
    try { var enc = new TextEncoder().encode(s); return crypto.subtle.digest('SHA-256', enc).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
    catch (e) { return Promise.reject(e); }
  }
  function pinHash(key, pin) { return sha('qqyc|' + key + '|' + pin); }

  // ---------- hesap ----------
  var ME = null; try { ME = JSON.parse(ls('me') || 'null'); } catch (e) { ME = null; }
  if (ME && !(ME.k && ME.h && ME.n)) ME = null;
  var BANNED = false, lastUp = ls('up') || '', lastLb = '';
  function setMe(m) { ME = m; ls('me', m ? JSON.stringify(m) : null); lastUp = ''; ls('up', null); refreshAcct(); }

  function claim(name, pin) {
    name = String(name || '').trim();
    var er = nameErr(name); if (er) return Promise.resolve(er);
    if (!/^\d{4}$/.test(pin)) return Promise.resolve(t('Şifre 4 rakam olmalı.', 'PIN must be 4 digits.'));
    var key = nkey(name);
    return req('GET', R + '/names/' + key).then(function (r) {
      if (!r.ok) return t('İnternet yok, sonra dene.', 'No connection, try later.');
      if (r.j) return t('Bu ad alınmış, başka bir ad seç.', 'This name is taken, pick another.');
      return pinHash(key, pin).then(function (h) {
        var up = {}; up['auth/' + key + '/' + h] = true; up['names/' + key] = { n: name, t: SV, d: (Q() && Q().did) || '', ok: 0 };
        return req('PATCH', R, up).then(function (w) {
          if (!w.ok) return t('Bu ad alınamadı, başka bir ad dene.', 'Could not take this name, try another.');
          setMe({ k: key, h: h, n: name }); BANNED = false; sync(true); return '';
        });
      });
    });
  }
  function restore(name, pin) {
    var key = nkey(name);
    if (key.length < 3 || !/^\d{4}$/.test(pin)) return Promise.resolve({ e: t('Ad veya şifre yanlış.', 'Wrong name or PIN.') });
    return pinHash(key, pin).then(function (h) {
      return req('GET', R + '/save/' + key + '/' + h).then(function (r) {
        if (!r.ok) return { e: t('İnternet yok, sonra dene.', 'No connection, try later.') };
        if (!r.j || typeof r.j.s !== 'string') return { e: t('Ad veya şifre yanlış.', 'Wrong name or PIN.') };
        return req('GET', R + '/names/' + key).then(function (nm) { return { k: key, h: h, n: (nm.j && nm.j.n) || name, s: r.j.s }; });
      });
    });
  }
  // kullanıcı adını değiştir: yeni ad + aynı şifre; kayıt, sıralama ve ilerleme yeni ada taşınır, eski ad serbest kalır
  function rename(name, pin) {
    if (!ME) return Promise.resolve(t('Önce kullanıcı adı al.', 'Get a username first.'));
    name = String(name || '').trim();
    var er = nameErr(name); if (er) return Promise.resolve(er);
    if (!/^\d{4}$/.test(pin)) return Promise.resolve(t('Şifre 4 rakam olmalı.', 'PIN must be 4 digits.'));
    var old = { k: ME.k, h: ME.h, n: ME.n }, key = nkey(name);
    return pinHash(old.k, pin).then(function (oh) {
      if (oh !== old.h) return t('Şifre yanlış.', 'Wrong PIN.');
      if (key === old.k) {
        if (name === old.n) return t('Bu zaten senin adın.', 'This is already your name.');
        return t('Bu ad şu anki adınla aynı sayılır, başka bir ad seç.', 'This counts as your current name, pick another.');
      }
      return req('GET', R + '/names/' + key).then(function (r) {
        if (!r.ok) return t('İnternet yok, sonra dene.', 'No connection, try later.');
        if (r.j) return t('Bu ad alınmış, başka bir ad seç.', 'This name is taken, pick another.');
        return pinHash(key, pin).then(function (h) {
          var up = {}; up['auth/' + key + '/' + h] = true; up['names/' + key] = { n: name, t: SV, d: (Q() && Q().did) || '', ok: 0 };
          return req('PATCH', R, up).then(function (w) {
            if (!w.ok) return t('Bu ad alınamadı, başka bir ad dene.', 'Could not take this name, try another.');
            var s = ''; try { s = A().saveStr(); } catch (e) {}
            return req('PUT', R + '/save/' + key + '/' + h, { s: s, t: SV, v: (Q() && Q().ver) || '' }).then(function (sv) {
              if (!sv.ok) { var bk = {}; bk['names/' + key] = null; bk['auth/' + key + '/' + h] = null; req('PATCH', R, bk); return t('Ad değiştirilemedi, internetini kontrol et.', 'Could not rename, check your connection.'); }
              setMe({ k: key, h: h, n: name }); BANNED = false; lastLb = ''; lbCache = {}; sync(true);
              var del = {}; del['save/' + old.k + '/' + old.h] = null; del['lb/' + old.k] = null; del['names/' + old.k] = null; del['auth/' + old.k + '/' + old.h] = null;
              req('PATCH', R, del);
              try { Q() && Q().ev('acct_rename'); } catch (e) {}
              return '';
            });
          });
        });
      });
    });
  }
  function delAccount() {
    if (!ME) return Promise.resolve(false);
    var up = {}; up['save/' + ME.k + '/' + ME.h] = null; up['lb/' + ME.k] = null; up['names/' + ME.k] = null; up['auth/' + ME.k + '/' + ME.h] = null;
    return req('PATCH', R, up).then(function (r) { if (r.ok) setMe(null); return r.ok; });
  }
  function stats() { try { return A().stats(); } catch (e) { return null; } }
  function sync(force) {
    if (!ME || !A()) return;
    try {
      var s = A().saveStr();
      if (s && (force || s !== lastUp)) {
        req('PUT', R + '/save/' + ME.k + '/' + ME.h, { s: s, t: SV, v: (Q() && Q().ver) || '' }).then(function (r) {
          if (r.ok) { lastUp = s; ls('up', String(s.length) + ':' + Date.now()); lastUp = s; }
          else if (r.st === 401 || r.st === 403) checkName();
        });
      }
      if (BANNED) return;
      var st = stats(); if (!st) return;
      var row = { n: ME.n, kz: st.kz | 0, lv: st.lv | 0, wv: st.wv | 0, wn: String(st.wn || '').slice(0, 30), gd: st.gd | 0, du: st.du | 0, rk: st.rk | 0, dm: st.dm | 0, dmk: String(st.dmk || ''), pm: st.pm | 0, pmk: String(st.pmk || ''), t: SV };
      var sig = JSON.stringify([row.kz, row.lv, row.wv, row.gd, row.du, row.n, row.rk, row.dm, row.dmk, row.pm, row.pmk]);
      if (force || sig !== lastLb) req('PUT', R + '/lb/' + ME.k, row).then(function (r) { if (r.ok) lastLb = sig; });
    } catch (e) {}
  }
  function checkName() {
    if (!ME) return;
    req('GET', R + '/names/' + ME.k).then(function (r) {
      if (!r.ok) return;
      BANNED = !r.j || r.j.b === 1 || r.j.b === true;
      refreshAcct(); updBar();
    });
  }

  // ---------- hediyeler ----------
  var GIFTS = {}, giftT = 0;
  function claimed() { try { var S = A().save(); return S.qg || (S.qg = {}); } catch (e) { return {}; } }
  function loadGifts(force) {
    if (!force && Date.now() - giftT < 120000) return Promise.resolve();
    giftT = Date.now();
    var did = (Q() && Q().did) || '';
    var ps = [req('GET', R + '/gift/d_' + did)];
    if (ME && !BANNED) ps.push(req('GET', R + '/gift/' + ME.k));
    return Promise.all(ps).then(function (rs) {
      var G = {};
      try { var all = Q() && Q().cfg('gifts', null); if (all) for (var k in all) G['a_' + k] = all[k]; } catch (e) {}
      rs.forEach(function (r, i) { if (r.ok && r.j) for (var k in r.j) G[(i ? 'n_' : 'd_') + k] = r.j[k]; });
      GIFTS = G; updBar();
    });
  }
  function pending() {
    var c = claimed(), now = Date.now(), L = [];
    for (var id in GIFTS) { var g = GIFTS[id]; if (!g || typeof g !== 'object' || c[id]) continue; if (g.to && now > g.to) continue; if (g.from && now < g.from) continue; L.push([id, g]); }
    return L.sort(function (a, b) { return (b[1].t || 0) - (a[1].t || 0); });
  }
  function allGifts() {
    var c = claimed(), now = Date.now(), L = [];
    for (var id in GIFTS) { var g = GIFTS[id]; if (!g || typeof g !== 'object') continue; if (g.from && now < g.from) continue; if (!c[id] && g.to && now > g.to) continue; L.push([id, g, !!c[id]]); }
    return L.sort(function (a, b) { return (a[2] - b[2]) || ((b[1].t || 0) - (a[1].t || 0)); });
  }
  function giftDesc(g) {
    var p = [];
    if (g.gold > 0) p.push(nf(g.gold) + ' ' + t('altın', 'gold'));
    var inv = g.inv || {}; for (var k in inv) if (inv[k] > 0) p.push(inv[k] + ' × ' + (k === 'serbet' ? t('Şifa Şerbeti', 'Healing Sherbet') : k === 'mehter' ? t('Mehter Marşı', 'Mehter March') : k));
    (g.it || []).forEach(function (x) { var nm = ''; try { nm = A().itemName(x.c, x.id); } catch (e) {} if (nm) p.push(nm); });
    return p;
  }
  function takeGift(id) {
    var g = GIFTS[id], c = claimed(); if (!g || c[id] || !A()) return false;
    try { A().give(g); c[id] = 1; A().write(); A().refresh(); } catch (e) { return false; }
    try { Q() && Q().ev('gift_take'); } catch (e) {}
    sync(); return true;
  }

  // ---------- duyuru panosu ----------
  function posts() { var b = null; try { b = Q() && Q().cfg('board', null); } catch (e) {} var L = []; if (b) for (var k in b) if (b[k] && typeof b[k] === 'object' && b[k].on !== false) { var p = Object.assign({}, b[k]); p.id = k; L.push(p); } return L.sort(function (a, b) { return (b.t || 0) - (a.t || 0); }); }
  function seenSet() { try { var S = A().save(); return S.qb || (S.qb = {}); } catch (e) { return {}; } }
  function pick(o) { if (!o) return ''; if (typeof o === 'string') return o; var l = LG(); return (l === 'tr' ? o.tr : (o[l] || o.en)) || o.tr || o.en || ''; }
  function unread() { var S = seenSet(); return posts().filter(function (p) { return !S[p.id]; }).length; }

  // ---------- arayüz ----------
  var css = false;
  function addCss() {
    if (css) return; css = true;
    var s = document.createElement('style');
    s.textContent =
      '#qsBar{position:fixed;z-index:15;display:none;gap:8px}#qsBar.on{display:flex}' +
      '#qsBar button{position:relative;border-radius:50%;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#f3ead6,#d8c7a0);border:1px solid rgba(0,0,0,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 3px 10px rgba(0,0,0,.35)}' +
      '#qsBar svg{width:62%;height:62%}#qsBar i{position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;border-radius:9px;background:#c1272d;color:#fff;font:800 10px/16px system-ui,sans-serif;font-style:normal;padding:0 4px;border:2px solid #fff3d6;display:none}#qsBar i.on{display:block}' +
      '#qsOv{position:fixed;inset:0;z-index:2147482000;background:rgba(4,10,18,.66);display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif}' +
      '#qsOv .qsW{width:min(94vw,760px);height:min(90vh,calc(var(--vh,1vh)*90));background:linear-gradient(180deg,#183a52,#0d2233);color:#f3e6c8;border:2px solid #c9a24a;outline:1px solid rgba(201,162,74,.35);outline-offset:-7px;border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden}' +
      '#qsOv .qsH{display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(5,16,26,.45);border-bottom:1.5px solid rgba(201,162,74,.6)}#qsOv .qsH h3{margin:0;font:400 22px Oyun,system-ui,sans-serif;color:#f6d27a;text-shadow:0 2px 0 #2a1810;flex:1}' +
      '#qsOv .qsX{width:40px;height:40px;border-radius:50%;border:2px solid #c9a24a;background:#173247;font:800 18px system-ui;cursor:pointer;color:#f3e6c8}' +
      '#qsOv .qsB{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 14px;scrollbar-width:none}#qsOv .qsB::-webkit-scrollbar{display:none}' +
      '#qsOv .qsT{display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px 0}#qsOv .qsT button{border:1.5px solid #c9a24a;background:#173247;border-radius:11px;padding:7px 11px;font:700 13px system-ui;cursor:pointer;color:#f3e6c8}#qsOv .qsT button.on{background:linear-gradient(180deg,#f8d98a,#d9a441);color:#2a1810;border-color:#7a5418}' +
      '#qsOv table{width:100%;border-collapse:collapse;font-size:15px}#qsOv td{padding:7px 6px;border-bottom:1px solid rgba(201,162,74,.25)}#qsOv td.r{text-align:right;font-weight:800;white-space:nowrap;color:#f6d27a}#qsOv td.k{width:34px;color:#c9a24a;font-weight:800}#qsOv tr.me td{background:rgba(242,193,78,.18)}' +
      '#qsOv .rp{border:0;background:none;color:#9fb3c2;font-size:12px;cursor:pointer;text-decoration:underline;padding:2px}' +
      '#qsOv .post{border:1px solid rgba(201,162,74,.45);border-radius:12px;padding:12px;margin:0 0 12px;background:rgba(5,16,26,.45)}#qsOv .post h4{margin:0 0 4px;font-size:17px;color:#f6d27a}#qsOv .post small{color:#9fb3c2}#qsOv .post p{margin:8px 0 0;white-space:pre-wrap;line-height:1.45}#qsOv .post img{max-width:100%;border-radius:10px;margin-top:8px;display:block}#qsOv .post b{color:#f6d27a}#qsOv .pl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;width:100%;text-align:left;border:1px solid rgba(201,162,74,.45);border-radius:12px;padding:12px 34px 12px 12px;margin:0 0 10px;background:rgba(5,16,26,.45);color:#f3e6c8;cursor:pointer;position:relative;font:inherit}#qsOv .pl:active{background:rgba(5,16,26,.75)}#qsOv .pl .pt{font:800 17px system-ui,sans-serif;flex:0 1 auto;color:#f6d27a}#qsOv .pl small{flex:1 0 100%;color:#9fb3c2;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#qsOv .pl .pa{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:26px;color:#c9a24a}#qsOv .post.big h4{font-size:22px}#qsOv .post.big p{font-size:17px;line-height:1.55}' +
      '#qsOv .gift{display:flex;gap:10px;align-items:center;border:1px solid rgba(201,162,74,.45);border-radius:12px;padding:10px 12px;margin:0 0 10px;background:rgba(5,16,26,.45)}#qsOv .gift div{flex:1}#qsOv .gift b{display:block;color:#f6d27a}#qsOv .gift em{display:block;font-style:normal;color:#c7d3dc;font-size:14px;margin-top:3px;white-space:pre-wrap}' +
      '#qsOv .btn{font:400 16px Oyun,system-ui,sans-serif;border:2px solid #7a5418;border-radius:11px;padding:9px 14px;min-height:44px;background:linear-gradient(180deg,#f8d98a,#d9a441);color:#2a1810;cursor:pointer;box-shadow:0 3px 0 #7a5418}#qsOv .btn:disabled{opacity:.5}#qsOv .btn.s{background:#173247;color:#f3e6c8;border-color:#c9a24a;box-shadow:0 3px 0 #0a1824}#qsOv .btn.d{background:#8e1b22;color:#fff;border-color:#4a0c10;box-shadow:0 3px 0 #4a0c10}' +
      '#qsOv .emp{text-align:center;color:#9fb3c2;padding:30px 10px;line-height:1.5}#qsOv label{display:block;font-weight:700;margin:0 0 10px;color:#f3e6c8}#qsOv input{display:block;width:100%;box-sizing:border-box;font:600 18px system-ui;padding:10px 12px;border:1.5px solid #c9a24a;border-radius:11px;margin-top:4px;background:#0a1a27;color:#fff4d6}#qsOv input::placeholder{color:#6f8494}' +
      '#qsOv .msg{min-height:20px;color:#ff8a8a;font-weight:700;margin:4px 0 8px}#qsOv .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}#qsOv .row.col{flex-direction:column;flex-wrap:nowrap;align-items:center}#qsOv .row.col .btn{width:min(300px,100%);margin:0}#qsOv .note{font-size:13px;color:#c7d3dc;line-height:1.45}#qsOv .note b{color:#f6d27a}' +
      '#qsOv .tag{display:inline-block;font:700 12px system-ui;padding:3px 8px;border-radius:99px;background:rgba(201,162,74,.22);color:#f3d27a;vertical-align:middle;white-space:nowrap}#qsOv .tag.new{background:#b3122e;color:#fff}#qsOv .gift.done{opacity:.6}' +
      '#qsAcctRow button{font:700 13px system-ui;border:2px solid #7a5418;border-radius:10px;padding:6px 10px;background:linear-gradient(180deg,#f8d98a,#d9a441);color:#2a1810;cursor:pointer}';
    document.head.appendChild(s);
  }
  var IC = {
    duel: '<svg viewBox="0 0 32 32" fill="none" stroke="#2a1810" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M6 4l15 15-2 2L4 6V4z" fill="#dfe6ee"/><path d="M26 4L11 19l2 2L28 6V4z" fill="#dfe6ee"/><path d="M8 21l3 3M24 21l-3 3" stroke-width="3" stroke="#c1272d"/><path d="M5 25l3 3M27 25l-3 3" stroke-width="2.6" stroke="#f2c14e"/></svg>',
    cup: '<svg viewBox="0 0 32 32" fill="none" stroke="#2a1810" stroke-width="2" stroke-linejoin="round"><path d="M9 4h14v7a7 7 0 0 1-14 0z" fill="#f2c14e"/><path d="M9 7H4q0 7 6 8M23 7h5q0 7-6 8"/><path d="M16 18v5M11 28h10l-1-5h-8z" fill="#c9961a"/></svg>',
    board: '<svg viewBox="0 0 32 32" fill="none" stroke="#2a1810" stroke-width="2" stroke-linejoin="round"><rect x="5" y="5" width="22" height="20" rx="2" fill="#c98a4a"/><rect x="8" y="8" width="16" height="14" fill="#fff4d6"/><path d="M11 12h10M11 15h10M11 18h6" stroke-width="1.6"/><path d="M10 25l-2 4M22 25l2 4"/></svg>',
    inv: '<svg viewBox="0 0 32 32" fill="none" stroke="#2a1810" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="11" r="5" fill="#f2c14e"/><path d="M3 27c0-5 4-9 9-9s9 4 9 9z" fill="#c1272d"/><path d="M25 9v10M20 14h10" stroke-width="3"/></svg>',
    gift: '<svg viewBox="0 0 32 32" fill="none" stroke="#2a1810" stroke-width="2" stroke-linejoin="round"><rect x="5" y="13" width="22" height="15" rx="1.5" fill="#c1272d"/><rect x="3.5" y="9" width="25" height="5" rx="1.5" fill="#e04a4a"/><path d="M16 9v19" stroke="#f2c14e" stroke-width="3.4"/><path d="M16 9q-7-8-9-2 0 3 9 2zM16 9q7-8 9-2 0 3-9 2z" fill="#f2c14e"/></svg>'
  };
  var bar = null;
  function mkBar() {
    if (bar || !document.body) return;
    addCss();
    bar = document.createElement('div'); bar.id = 'qsBar';
    [['inv', t('Arkadaşını davet et', 'Invite friends'), openInv], ['gift', t('Hediye kutusu', 'Gift box'), openGifts], ['board', t('Duyuru panosu', 'Notice board'), openBoard], ['cup', t('Enler', 'Leaderboards'), openLb]].forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', x[1]); b.dataset.k = x[0]; b.innerHTML = IC[x[0]] + '<i></i>';
      b.addEventListener('click', function (e) { e.stopPropagation(); try { window.sfx && 0; } catch (_) {} x[2](); });
      ['pointerdown', 'touchstart'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
      bar.appendChild(b);
    });
    (document.getElementById('menu') || document.body).appendChild(bar);
  }
  function vis(id) { try { var e = document.getElementById(id); if (!e) return false; var c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.05; } catch (x) { return false; } }
  function menuOn() { var ib = document.getElementById('intro'); if (ib && ib.parentNode && !ib.classList.contains('hide') && vis('intro')) return false; var m = document.getElementById('menu'); return !!(m && m.classList.contains('show')) && !vis('boot'); }
  function place() {
    return; // konum CSS ile sabit (ana menünün parçası)
    if (!bar) return;
    var m = document.getElementById('mute'); if (!m) return;
    var r = m.getBoundingClientRect(); if (!r.width) return;
    var sz = Math.round(r.width);
    bar.style.top = Math.round(r.top) + 'px';
    bar.style.right = Math.round(innerWidth - r.left + 8) + 'px';
    [].forEach.call(bar.children, function (b) { b.style.width = b.style.height = sz + 'px'; });
  }
  function updBar() {
    if (!bar) return;
    var on = menuOn();
    bar.classList.toggle('on', on);
    if (on) place();
    var n = pending().length, gi = bar.querySelector('[data-k=gift] i'), bi = bar.querySelector('[data-k=board] i');
    gi.textContent = n > 9 ? '9+' : String(n); gi.classList.toggle('on', n > 0);
    var u = unread(); bi.textContent = u > 9 ? '9+' : String(u); bi.classList.toggle('on', u > 0);
    var ii = bar.querySelector('[data-k=inv] i'); if (ii) { var ie = ivCanEnter() && !ls('ivseen'); ii.textContent = '!'; ii.classList.toggle('on', ie); }
  }

  function overlay(title, tabs) {
    addCss(); close();
    var o = document.createElement('div'); o.id = 'qsOv'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = '<div class="qsW"><div class="qsH"><h3></h3><button type="button" class="qsX" aria-label="' + t('Kapat', 'Close') + '">✕</button></div>' + (tabs ? '<div class="qsT"></div>' : '') + '<div class="qsB"></div></div>';
    o.querySelector('h3').textContent = title;
    o.querySelector('.qsX').onclick = close;
    o.addEventListener('click', function (e) { if (e.target === o) close(); });
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { o.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: ev !== 'keydown' }); });
    document.body.appendChild(o); updBar();
    CUR = { o: o, b: o.querySelector('.qsB'), t: o.querySelector('.qsT') };
    return CUR;
  }
  var CUR = null;
  function close() { var o = document.getElementById('qsOv'); if (CUR && CUR.onClose) { try { CUR.onClose(); } catch (e) {} } CUR = null; if (o) o.remove(); updBar(); }


  // --- arkadaşını davet et: arkadaş kodu girince o 1000, davet eden 3000 altın alır; arkadaş 10. bölüme gelince davet edene 2000 daha (yalnız yeni kurulumlarda, telefon başına bir kez)
  var IVD = { a: 1000, j: 3000, b: 2000, lv: 10, max: 20, days: 7 };
  function ivCfg() { var c = null; try { c = Q() && Q().cfg('inv', null); } catch (e) {} c = c || {}; return { on: c.on !== false, a: +c.a || IVD.a, j: +c.j || IVD.j, b: +c.b || IVD.b, lv: +c.lv || IVD.lv, max: +c.max || IVD.max, days: +c.days || IVD.days }; }
  function did() { try { return Q().did || ''; } catch (e) { return ''; } }
  function sv() { try { return A().save(); } catch (e) { return null; } }
  var IVA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function ivMk(h, o) { var c = ''; for (var i = 0; i < 6; i++) c += IVA[parseInt(h.substr((i + o) * 2, 2), 16) % 32]; return c; }
  var ivP = null;
  function myCode() {
    var c = ls('ivc'); if (c) return Promise.resolve(c);
    if (ivP) return ivP;
    var D = did(); if (!D) return Promise.resolve('');
    ivP = sha('ivc|' + D).then(function (h) {
      var tryN = function (o) {
        if (o > 6) return '';
        var k = ivMk(h, o);
        return req('GET', R + '/inv/c/' + k).then(function (r) {
          if (!r.ok) return '';
          if (r.j === D) { ls('ivc', k); return k; }
          if (r.j) return tryN(o + 1);
          return req('PUT', R + '/inv/c/' + k, D).then(function (w) { if (w.ok) { ls('ivc', k); return k; } return tryN(o + 1); });
        });
      };
      return tryN(0);
    }).catch(function () { return ''; }).then(function (k) { ivP = null; return k; });
    return ivP;
  }
  function ivIn() { var S = sv(); return (S && S.qin) || ls('ivin') || ''; }
  function ivCanEnter() { if (!ivCfg().on || ivIn()) return false; var f = 0; try { f = +Q().first || 0; } catch (e) {} return !!f && Date.now() - f < ivCfg().days * 864e5; }
  function curLv() { var s = stats(); return (s && s.lv) | 0; }
  function enterCode(code) {
    var C = ivCfg(); code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!ivCanEnter()) return Promise.resolve(t('Davet kodu yalnızca oyunu yeni kuranlar içindir ve bir kez girilebilir.', 'Invite codes are only for new players and can be entered once.'));
    if (!/^[A-Z2-9]{6}$/.test(code)) return Promise.resolve(t('Kod 6 karakter olmalı.', 'The code must be 6 characters.'));
    if (code === ls('ivc')) return Promise.resolve(t('Kendi kodunu giremezsin.', 'You can\'t use your own code.'));
    var D = did();
    return req('GET', R + '/inv/c/' + code).then(function (r) {
      if (!r.ok) return t('İnternet yok, sonra dene.', 'No connection, try later.');
      if (!r.j) return t('Bu kod bulunamadı.', 'Code not found.');
      if (r.j === D) return t('Kendi kodunu giremezsin.', 'You can\'t use your own code.');
      return req('PUT', R + '/inv/u/' + D, { c: code, t: Date.now() }).then(function (u) {
        if (!u.ok) return t('Bu telefonda zaten bir davet kodu kullanılmış.', 'An invite code was already used on this phone.');
        var lv = curLv();
        return req('PUT', R + '/inv/k/' + code + '/' + D, { lv: lv, t: Date.now(), n: ME ? ME.n : '' }).then(function () {
          ls('ivin', code); ls('ivlv', String(lv)); if (lv >= C.lv) ls('ivdone', '1');
          var S = sv(); if (S) S.qin = code;
          try { A().give({ gold: C.a }); } catch (e) {}
          try { Q() && Q().ev('invite_used'); } catch (e) {}
          return '';
        });
      });
    });
  }
  function ivLvSync() {
    var c = ivIn(); if (!c || ls('ivdone')) return;
    var lv = curLv(); if (lv <= (+ls('ivlv') || 0) && (!ME || ls('ivnm') === ME.n)) return; if (ME) ls('ivnm', ME.n);
    req('PUT', R + '/inv/k/' + c + '/' + did(), { lv: lv, t: Date.now(), n: ME ? ME.n : '' }).then(function (r) { if (r.ok) { ls('ivlv', String(lv)); if (lv >= ivCfg().lv) ls('ivdone', '1'); } });
  }
  function ivPaid() { var S = sv(); if (!S) return {}; return S.qiv || (S.qiv = {}); }
  var ivList = null;
  function ivCheck(cb) {
    var c = ls('ivc'); if (!c) { cb && cb(); return; }
    req('GET', R + '/inv/k/' + c).then(function (r) {
      if (!r.ok) { cb && cb(); return; }
      var L = r.j || {}, C = ivCfg(), P = ivPaid(), paidN = Object.keys(P).length, add = 0;
      ivList = L;
      var aj = 0;
      if (C.on && menuOn()) for (var k in L) { if (!L[k]) continue; if (!P[k]) { if (paidN >= C.max) continue; P[k] = 1; paidN++; aj++; } if (P[k] === 1 && (L[k].lv | 0) >= C.lv) { P[k] = 2; add++; } }
      if (aj) { try { A().give({ gold: aj * C.j }); } catch (e) {} ivToast(t(aj + ' arkadaşın kodunla katıldı: +' + nf(aj * C.j) + ' altın!', aj + ' friend' + (aj > 1 ? 's' : '') + ' joined with your code: +' + nf(aj * C.j) + ' gold!')); try { Q() && Q().ev('invite_join_reward'); } catch (e) {} }
      if (add) { try { A().give({ gold: add * C.b }); } catch (e) {} setTimeout(function () { ivToast(t(add + ' arkadaşın ' + C.lv + '. bölüme geldi: +' + nf(add * C.b) + ' altın!', add + ' invited friend' + (add > 1 ? 's' : '') + ' reached level ' + C.lv + ': +' + nf(add * C.b) + ' gold!')); }, aj ? 4500 : 0); try { Q() && Q().ev('invite_reward'); } catch (e) {} }
      ivName();
      cb && cb();
    });
  }
  function ivName() { var c = ls('ivc'), D = did(); if (!c || !D || !ME || ls('ivon') === c + ME.n) return; req('PUT', R + '/inv/n/' + c, { n: ME.n, d: D, t: Date.now() }).then(function (r) { if (r.ok) ls('ivon', c + ME.n); }); }
  function ivToast(m) {
    var d = document.createElement('div'); d.textContent = m;
    d.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:2147482500;background:linear-gradient(180deg,#183a52,#0d2233);color:#f6d27a;border:2px solid #c9a24a;border-radius:14px;padding:12px 18px;font:800 16px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45);max-width:86vw;text-align:center;pointer-events:none';
    document.body.appendChild(d); setTimeout(function () { d.style.transition = 'opacity .5s'; d.style.opacity = '0'; }, 3800); setTimeout(function () { d.remove(); }, 4400);
  }
  function shareInv(code) {
    var url = 'https://ququmav.com/yeniceri/';
    var txt = t('Yeniçeri: Kale Fethi\'nde benimle sefere çık! ⚔️ Oyunu indir, ana menüdeki davet düğmesine kodumu yaz: #KOD# — sen hemen ' + ivCfg().a + ' altın kazan.', 'Join me in Janissary: Castle Conquest! ⚔️ Download the game, tap the invite button on the main menu and enter my code: #KOD# — you get ' + ivCfg().a + ' gold right away.').replace('#KOD#', code);
    try { Q() && Q().ev('invite_share'); } catch (e) {}
    var Sh = null; try { Sh = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Share; } catch (e) {}
    if (Sh && Sh.share) return Sh.share({ title: 'Yeniçeri: Kale Fethi', text: txt, url: url, dialogTitle: t('Davet et', 'Invite') }).then(function () { return ''; }, function () { return ''; });
    if (navigator.share) return navigator.share({ title: 'Yeniçeri: Kale Fethi', text: txt, url: url }).then(function () { return ''; }, function () { return ''; });
    return copyTxt(txt + ' ' + url);
  }
  function copyTxt(s) {
    return new Promise(function (res) {
      var ok = function () { res(t('Kopyalandı, istediğin yere yapıştır.', 'Copied, paste it anywhere.')); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(s).then(ok, fb); return; } } catch (e) {}
      fb();
      function fb() { try { var a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); ok(); } catch (e) { res(''); } }
    });
  }
  function openInv() {
    ls('ivseen', '1');
    var w = overlay(t('Arkadaşını davet et', 'Invite friends')), C = ivCfg();
    if (!C.on) { w.b.innerHTML = '<div class="emp">' + t('Davet şu an kapalı.', 'Invites are closed right now.') + '</div>'; return; }
    function draw(code, msg) {
      var P = ivPaid(), paid = Object.keys(P).length, L = ivList || {}, wait = 0, p2 = 0;
      for (var k in L) if (!P[k]) wait++; for (var k2 in P) if (P[k2] === 2) p2++;
      var h = '<div class="post" style="text-align:center"><h4>' + t('Davet et, altın kazan!', 'Invite friends, earn gold!') + '</h4>' +
        '<p class="note" style="margin:6px 0 10px">' + t('Kodunu paylaş. Arkadaşın oyunu indirip kodunu girince o <b>' + nf(C.a) + ' altın</b>, sen <b>' + nf(C.j) + ' altın</b> kazanırsın. Arkadaşın ' + C.lv + '. bölüme gelince sana <b>' + nf(C.b) + ' altın</b> daha. En fazla ' + C.max + ' arkadaş.', 'Share your code. When your friend enters it they get <b>' + nf(C.a) + ' gold</b> and you get <b>' + nf(C.j) + ' gold</b>. When they reach level ' + C.lv + ' you get <b>' + nf(C.b) + ' gold</b> more. Up to ' + C.max + ' friends.') + '</p>' +
        '<div style="font:900 34px/1.1 ui-monospace,Menlo,monospace;letter-spacing:6px;margin:4px 0 10px">' + (code ? esc(code) : '······') + '</div>' +
        '<div class="row" style="justify-content:center"><button type="button" class="btn" id="ivSh"' + (code ? '' : ' disabled') + '>' + t('Paylaş', 'Share') + '</button><button type="button" class="btn s" id="ivCp"' + (code ? '' : ' disabled') + '>' + t('Kodu kopyala', 'Copy code') + '</button></div>' +
        '<div class="msg" id="ivM" style="color:#9fe08a">' + esc(msg || (code ? '' : t('Kod hazırlanıyor… İnternet gerekli.', 'Preparing your code… Internet needed.'))) + '</div>' +
        '<p class="note" style="margin:0">' + t('Davet ettiğin: <b>' + nf(paid + wait) + '</b> · ' + C.lv + '. bölüme gelen: <b>' + nf(p2) + '</b> · Kazandığın: <b>' + nf(paid * C.j + p2 * C.b) + ' altın</b>', 'Invited: <b>' + nf(paid + wait) + '</b> · Reached level ' + C.lv + ': <b>' + nf(p2) + '</b> · Earned: <b>' + nf(paid * C.j + p2 * C.b) + ' gold</b>') + '</p></div>';
      if (ivCanEnter()) h += '<div class="post"><h4>' + t('Davet kodun var mı?', 'Got an invite code?') + '</h4><p class="note" style="margin:4px 0 8px">' + t('Seni davet eden arkadaşının kodunu yaz, hemen ' + nf(C.a) + ' altın kazan. Yalnızca bir kez girilebilir.', 'Enter your friend\'s code and get ' + nf(C.a) + ' gold now. Can be used once.') + '</p><input id="ivIn" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase;letter-spacing:4px;font-weight:800;text-align:center" placeholder="ABC234"><div class="msg" id="ivEm"></div><div class="row"><button type="button" class="btn" id="ivGo">' + t('Kodu gir', 'Enter code') + '</button></div></div>';
      else if (ivIn()) h += '<p class="note" style="text-align:center">' + t('Davet kodunu kullandın: ', 'Invite code used: ') + '<b>' + esc(ivIn()) + '</b></p>';
      w.b.innerHTML = h;
      var sh = w.b.querySelector('#ivSh'), cp = w.b.querySelector('#ivCp'), M = w.b.querySelector('#ivM');
      if (sh) sh.onclick = function () { shareInv(code).then(function (m) { if (m) M.textContent = m; }); };
      if (cp) cp.onclick = function () { copyTxt(code).then(function (m) { if (m) M.textContent = m; }); };
      var go = w.b.querySelector('#ivGo');
      if (go) {
        var I = w.b.querySelector('#ivIn'), E = w.b.querySelector('#ivEm');
        I.addEventListener('input', function () { I.value = I.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); });
        go.onclick = function () { go.disabled = true; E.style.color = ''; E.textContent = '…'; enterCode(I.value).then(function (er) { go.disabled = false; if (er) { E.textContent = er; return; } draw(code, t('Kod kabul edildi: +' + nf(C.a) + ' altın!', 'Code accepted: +' + nf(C.a) + ' gold!')); updBar(); }); };
      }
    }
    draw(ls('ivc') || '', '');
    myCode().then(function (code) { if (CUR && CUR.o === w.o) { if (code) ivCheck(function () { if (CUR && CUR.o === w.o) draw(code, ''); }); else draw('', t('Kod alınamadı, internetini kontrol et.', 'Could not get a code, check your connection.')); } });
  }

  // --- enler
  function LBK() { return [['du', t('Er Meydanı', 'Arena')], ['kz', t('Kızıl Elma', 'Red Apple')], ['lv', t('En yüksek bölüm', 'Highest level')]]; }
  function rkI(r) { r = (r | 0) - 1; return r >= 0 && window.YC_RK ? '<img src="' + YC_RK.img(r) + '" alt="" title="' + esc(YC_RK.name(r)) + '" style="width:22px;height:22px;vertical-align:-6px;margin-right:5px">' : ''; }
  var lbCache = {}, lbTab = 'du';
  function openLb() {
    var w = overlay(t('Enler', 'Leaderboards'), true);
    LBK().forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x[1]; b.dataset.k = x[0]; b.onclick = function () { lbTab = x[0]; drawLb(w); }; w.t.appendChild(b); });
    drawLb(w); sync();
  }
  function lbVal(k, r) { return k === 'kz' ? t('Dalga ', 'Wave ') + nf(r.kz) : k === 'lv' ? t('Bölüm ', 'Level ') + nf(r.lv) : k === 'wv' ? (r.wn || '—') : k === 'du' ? nf(r.du) + ' ' + t('galibiyet', 'wins') : nf(r.gd) + ' ' + t('altın', 'gold'); }
  function drawLb(w) {
    [].forEach.call(w.t.children, function (b) { b.classList.toggle('on', b.dataset.k === lbTab); });
    var k = lbTab, c = lbCache[k];
    var head = ME ? '' : '<p class="note" style="margin:0 0 10px">' + t('Listeye girmek için Ayarlar\'dan kullanıcı adı al.', 'Pick a username in Settings to join the list.') + ' <button type="button" class="btn s" id="qsGoAcct" style="min-height:34px;padding:5px 10px;font-size:13px">' + t('Kullanıcı adı al', 'Get a username') + '</button></p>';
    if (ME && BANNED) head = '<p class="note" style="margin:0 0 10px;color:#ff8a8a">' + t('Adın uygun bulunmadı; listede görünmüyorsun. Ayarlar\'dan yeni ad alabilirsin.', 'Your name was not approved; you are hidden. Pick a new one in Settings.') + '</p>';
    if (!c || Date.now() - c.t > 60000) {
      w.b.innerHTML = head + '<div class="emp">' + t('Yükleniyor…', 'Loading…') + '</div>'; bindGo(w);
      req('GET', R + '/lb', undefined, '?orderBy=' + encodeURIComponent('"' + k + '"') + '&limitToLast=50').then(function (r) {
        var L = []; if (r.ok && r.j) for (var id in r.j) { var x = r.j[id]; if (x && (x[k] | 0) > 0) L.push([id, x]); }
        L.sort(function (a, b) { return (b[1][k] | 0) - (a[1][k] | 0); });
        lbCache[k] = { t: Date.now(), L: L, ok: r.ok };
        if (document.getElementById('qsOv') === w.o && lbTab === k) drawLb(w);
      });
      return;
    }
    if (!c.ok) { w.b.innerHTML = head + '<div class="emp">' + t('İnternet yok.', 'No connection.') + '</div>'; bindGo(w); lbCache[k] = null; return; }
    if (!c.L.length) { w.b.innerHTML = head + '<div class="emp">' + t('Henüz kimse yok. İlk sen ol!', 'No one yet. Be the first!') + '</div>'; bindGo(w); return; }
    var rep = {}; try { rep = JSON.parse(ls('rep') || '{}'); } catch (e) {}
    w.b.innerHTML = head + '<table>' + c.L.map(function (e, i) {
      var me = ME && e[0] === ME.k;
      return '<tr' + (me ? ' class="me"' : '') + '><td class="k">' + (i + 1) + '</td><td>' + rkI(e[1].rk) + esc(e[1].n) + (me || rep[e[0]] ? '' : ' <button type="button" class="rp" data-rp="' + esc(e[0]) + '">' + t('bildir', 'report') + '</button>') + '</td><td class="r">' + esc(lbVal(k, e[1])) + '</td></tr>';
    }).join('') + '</table>';
    bindGo(w);
    w.b.onclick = function (ev) {
      var b = ev.target.closest('[data-rp]'); if (!b) return;
      if (!confirm(t('Bu kullanıcı adını uygunsuz diye bildirmek istiyor musun?', 'Report this username as inappropriate?'))) return;
      var id = b.dataset.rp; req('PUT', R + '/rep/' + id + '/' + ((Q() && Q().did) || 'x'), SV);
      rep[id] = 1; ls('rep', JSON.stringify(rep)); b.textContent = t('bildirildi', 'reported'); b.disabled = true;
    };
  }
  function bindGo(w) { var g = w.b.querySelector('#qsGoAcct'); if (g) g.onclick = function () { openAcct(); }; }

  // --- duyuru panosu
  function openBoard() {
    var w = overlay(t('Duyuru panosu', 'Notice board'));
    var L = posts();
    function dt(p) { return p.t ? new Date(p.t).toLocaleDateString({ tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', pt: 'pt-PT', it: 'it-IT', ru: 'ru-RU' }[LG()] || 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; }
    function list() {
      var S = seenSet();
      w.o.querySelector('h3').textContent = t('Duyuru panosu', 'Notice board');
      w.b.innerHTML = L.length ? L.map(function (p) {
        var x = String(pick(p.text) || '').replace(/\s+/g, ' ');
        return '<button type="button" class="pl" data-p="' + esc(p.id) + '"><span class="pt">' + esc(pick(p.title)) + '</span>' + (S[p.id] ? '<span class="tag">' + t('Okundu', 'Read') + '</span>' : '<span class="tag new">' + t('Yeni', 'New') + '</span>') + '<small>' + esc(dt(p)) + (x ? ' · ' + esc(x.slice(0, 70)) + (x.length > 70 ? '…' : '') : '') + '</small><b class="pa">›</b></button>';
      }).join('') : '<div class="emp">' + t('Şimdilik duyuru yok.', 'No notices yet.') + '</div>';
      w.b.scrollTop = 0;
    }
    function show(id) {
      var p = null; L.forEach(function (x) { if (x.id === id) p = x; }); if (!p) return list();
      var S = seenSet(); if (!S[p.id]) { S[p.id] = 1; try { A().write(); } catch (e) {} updBar(); }
      w.o.querySelector('h3').textContent = pick(p.title);
      w.b.innerHTML = '<button type="button" class="btn s" data-back="1" style="min-height:38px;padding:6px 12px;margin:0 0 10px">‹ ' + t('Tüm duyurular', 'All notices') + '</button>' +
        '<div class="post big"><h4>' + esc(pick(p.title)) + '</h4><small>' + esc(dt(p)) + '</small>' + (p.img && /^https:\/\//.test(p.img) ? '<img alt="" src="' + esc(p.img) + '">' : '') + '<p>' + esc(pick(p.text)) + '</p>' + (p.link && /^https:\/\//.test(p.link) ? '<div class="row"><button type="button" class="btn" data-l="' + esc(p.link) + '">' + esc(pick(p.linkText) || t('Aç', 'Open')) + '</button></div>' : '') + '</div>';
      w.b.scrollTop = 0;
    }
    w.b.onclick = function (e) {
      var l = e.target.closest('[data-l]'); if (l) { try { window.open(l.dataset.l, '_system') || window.open(l.dataset.l, '_blank'); } catch (x) {} return; }
      if (e.target.closest('[data-back]')) { list(); return; }
      var q = e.target.closest('[data-p]'); if (q) show(q.dataset.p);
    };
    list();
    try { Q() && Q().ev('board_open'); } catch (e) {}
    updBar();
  }


  // --- hediye kutusu
  function openGifts() {
    var w = overlay(t('Hediye kutusu', 'Gift box'));
    function draw() {
      var L = allGifts(), np = pending().length;
      w.b.innerHTML = L.length ? (np > 1 ? '<div class="row" style="margin:0 0 10px"><button type="button" class="btn" data-all="1">' + t('Hepsini al', 'Take all') + '</button></div>' : '') + L.map(function (e) {
        var g = e[1], p = giftDesc(g), done = e[2];
        return '<div class="gift' + (done ? ' done' : '') + '">' + IC.gift.replace('<svg ', '<svg width="40" height="40" ') + '<div><b>' + esc(p.join(' · ') || t('Mesaj', 'Message')) + '</b>' + (g.note ? '<em>' + esc(pick(g.note)) + '</em>' : '') + '</div>' + (done ? '<span class="tag">' + (p.length ? t('Alındı', 'Taken') : t('Okundu', 'Read')) + '</span>' : '<button type="button" class="btn" data-g="' + esc(e[0]) + '">' + (p.length ? t('Al', 'Take') : t('Tamam', 'OK')) + '</button>') + '</div>';
      }).join('') : '<div class="emp">' + t('Hediye kutun boş. Ara sıra hediye dağıtıyoruz, takipte kal!', 'Your gift box is empty. We send gifts from time to time!') + '</div>';
    }
    w.b.onclick = function (e) {
      var b = e.target.closest('[data-g],[data-all]'); if (!b) return;
      if (b.dataset.all) pending().forEach(function (x) { takeGift(x[0]); }); else takeGift(b.dataset.g);
      draw(); updBar();
    };
    draw(); loadGifts(true).then(function () { if (document.getElementById('qsOv') === w.o) draw(); });
  }

  // --- hesap (Ayarlar'dan)
  function openAcct(why, done) {
    var w = overlay(t('Kullanıcı adı', 'Username'));
    function home() {
      if (ME && done) { var cb = done; done = null; close(); setTimeout(cb, 30); return; }
      if (ME) {
        w.b.innerHTML = '<p style="font-size:18px;margin:0 0 6px">' + t('Adın: ', 'Your name: ') + '<b>' + esc(ME.n) + '</b></p>' +
          (BANNED ? '<p class="msg">' + t('Bu ad uygun bulunmadı, enler listesinde görünmüyorsun. Kaydın yine de bulutta saklanıyor. İstersen hesabını silip yeni bir ad alabilirsin.', 'This name was not approved, so you are hidden from leaderboards. Your save is still kept in the cloud.') + '</p>' : '') +
          '<p class="note">' + t('İlerlemen bulutta saklanıyor. Oyunu silsen ya da telefon değiştirsen bile adını ve 4 haneli şifreni girerek geri yükleyebilirsin. Şifreni unutma, kimseye söyleme.', 'Your progress is saved in the cloud. Restore it on any phone with your name and 4-digit PIN. Keep your PIN secret.') + '</p>' +
          '<div class="row col"><button type="button" class="btn" id="qsRen">' + t('Adımı değiştir', 'Change my name') + '</button>' +
          '<button type="button" class="btn s" id="qsOut">' + t('Bu telefonda çıkış yap', 'Sign out on this phone') + '</button><button type="button" class="btn d" id="qsDel">' + t('Hesabımı sil', 'Delete my account') + '</button></div><div class="msg" id="qsM"></div>';
        w.b.querySelector('#qsRen').onclick = renForm;
        w.b.querySelector('#qsOut').onclick = function () { if (confirm(t('Çıkış yapılsın mı? İlerlemen bu telefonda kalır; buluttaki kaydı adın ve şifrenle geri alabilirsin.', 'Sign out? Your progress stays on this phone.'))) { setMe(null); home(); } };
        w.b.querySelector('#qsDel').onclick = function () {
          if (!confirm(t('Hesabın silinsin mi? Kullanıcı adın, buluttaki kaydın ve enler listesindeki yerin kalıcı olarak silinir. Bu telefondaki ilerleme kalır.', 'Delete your account? Your username, cloud save and leaderboard entries are permanently deleted. Progress on this phone stays.'))) return;
          var m = w.b.querySelector('#qsM'); m.textContent = '…';
          delAccount().then(function (ok) { if (ok) home(); else m.textContent = t('Silinemedi, internetini kontrol et.', 'Could not delete, check your connection.'); });
        };
        return;
      }
      w.b.innerHTML = (why === 'duel' ? '<p style="font-size:17px;margin:0 0 6px"><b>' + t('Düelloya girmek için kullanıcı adı gerekiyor.', 'You need a username to enter duels.') + '</b></p><p class="note" style="margin-top:0">' + t('Adın rakiplerine ve düello sıralamasında görünür. Kullanıcı adı alınca ilerlemen buluta kaydedilir: oyunu silsen ya da telefon değiştirsen bile adını ve 4 haneli şifreni girerek kaldığın yerden devam edersin.', 'Your name is shown to opponents and on the duel leaderboard. With a username your progress is saved in the cloud: even if you delete the game or change phones, enter your name and 4-digit PIN to continue where you left off.') + '</p>' : '<p class="note" style="margin-top:0">' + t('İstersen bir kullanıcı adı al: ilerlemen bulutta saklanır, oyunu silsen bile geri yüklenir ve enler listesine girersin. Zorunlu değil.', 'Optionally pick a username: your progress is saved in the cloud and you join the leaderboards.') + '</p>') +
        '<div class="row"><button type="button" class="btn" id="qsNew">' + t('Kullanıcı adı al', 'Get a username') + '</button><button type="button" class="btn s" id="qsRes">' + t('Kaydımı geri yükle', 'Restore my save') + '</button></div>';
      w.b.querySelector('#qsNew').onclick = function () { form(true); };
      w.b.querySelector('#qsRes').onclick = function () { form(false); };
    }
    function renForm() {
      w.b.innerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap"><label style="flex:2 1 180px;margin-top:0">' + t('Yeni kullanıcı adı', 'New username') + '<input id="qsN" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(ME.n) + '"></label>' +
        '<label style="flex:1 1 110px;margin-top:0">' + t('Şifren', 'Your PIN') + '<input id="qsP" inputmode="numeric" pattern="[0-9]*" maxlength="4" type="password" autocomplete="off"></label></div>' +
        '<p class="note" style="margin:6px 0">' + t('İlerlemen ve sıralamadaki yerin yeni adına taşınır, şifren aynı kalır.', 'Your progress and leaderboard place move to the new name; your PIN stays the same.') + '</p>' +
        '<div class="msg" id="qsM"></div><div class="row col"><button type="button" class="btn" id="qsGo">' + t('Adı değiştir', 'Change name') + '</button><button type="button" class="btn s" id="qsBack">' + t('Geri', 'Back') + '</button></div>';
      var N = w.b.querySelector('#qsN'), P = w.b.querySelector('#qsP'), M = w.b.querySelector('#qsM'), go = w.b.querySelector('#qsGo');
      P.addEventListener('input', function () { P.value = P.value.replace(/\D/g, '').slice(0, 4); });
      w.b.querySelector('#qsBack').onclick = home;
      go.onclick = function () {
        var n = N.value.trim(), p = P.value, er = nameErr(n);
        if (er) { M.textContent = er; return; }
        if (!/^\d{4}$/.test(p)) { M.textContent = t('Şifre 4 rakam olmalı.', 'PIN must be 4 digits.'); return; }
        go.disabled = true; M.style.color = '#2a1810'; M.textContent = '…';
        rename(n, p).then(function (e) { go.disabled = false; M.style.color = ''; if (e) { M.textContent = e; return; } home(); });
      };
      setTimeout(function () { try { N.focus(); } catch (e) {} }, 50);
    }
    function form(isNew) {
      w.b.innerHTML = '<label>' + t('Kullanıcı adı', 'Username') + '<input id="qsN" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
        '<label>' + t('4 haneli şifre', '4-digit PIN') + '<input id="qsP" inputmode="numeric" pattern="[0-9]*" maxlength="4" type="password" autocomplete="off"></label>' +
        (isNew ? '<p class="note">' + t('Ad 3–14 harf, rakam ya da _ olabilir. Küfür, hakaret, dine ya da ırka saldıran adlar kabul edilmez; uygunsuz adlar silinir. Şifreni unutursan kaydını geri alamazsın.', '3–14 letters, digits or _. Offensive names are not allowed and will be removed. If you forget your PIN you cannot restore your save.') + '</p>' : '') +
        '<div class="msg" id="qsM"></div><div class="row"><button type="button" class="btn" id="qsGo">' + (isNew ? t('Adı al', 'Take name') : t('Geri yükle', 'Restore')) + '</button><button type="button" class="btn s" id="qsBack">' + t('Geri', 'Back') + '</button></div>';
      var N = w.b.querySelector('#qsN'), P = w.b.querySelector('#qsP'), M = w.b.querySelector('#qsM'), go = w.b.querySelector('#qsGo');
      P.addEventListener('input', function () { P.value = P.value.replace(/\D/g, '').slice(0, 4); });
      w.b.querySelector('#qsBack').onclick = home;
      go.onclick = function () {
        var n = N.value.trim(), p = P.value;
        if (isNew) { var er = nameErr(n); if (er) { M.textContent = er; return; } }
        if (!/^\d{4}$/.test(p)) { M.textContent = t('Şifre 4 rakam olmalı.', 'PIN must be 4 digits.'); return; }
        go.disabled = true; M.style.color = '#2a1810'; M.textContent = '…';
        if (isNew) {
          claim(n, p).then(function (er) { go.disabled = false; M.style.color = ''; if (er) { M.textContent = er; return; } home(); try { Q() && Q().ev('acct_new'); } catch (e) {} });
        } else {
          restore(n, p).then(function (r) {
            go.disabled = false; M.style.color = '';
            if (r.e) { M.textContent = r.e; return; }
            if (!confirm(t('Buluttaki kayıt bu telefona yüklenecek ve buradaki ilerlemenin yerine geçecek. Devam edilsin mi?', 'The cloud save will replace progress on this phone. Continue?'))) return;
            setMe({ k: r.k, h: r.h, n: r.n }); lastUp = r.s;
            try { Q() && Q().ev('acct_restore'); } catch (e) {}
            try { A().restore(r.s); } catch (e) { M.textContent = t('Yüklenemedi.', 'Could not restore.'); }
          });
        }
      };
      setTimeout(function () { try { N.focus(); } catch (e) {} }, 50);
    }
    home();
  }
  function refreshAcct() {
    var b = document.getElementById('qsAcctBtn'); if (!b) return;
    if (ME) { var rk = (window.YC_RK && YC_RK.me()) | 0; b.innerHTML = (rk >= 0 && window.YC_RK ? '<img src="' + YC_RK.img(rk) + '" alt="" style="width:22px;height:22px;vertical-align:-6px;margin-right:5px">' : '') + esc(ME.n); } else b.textContent = t('Al / geri yükle', 'Get / restore');
  }
  function mkAcctRow() {
    var set = document.querySelector('#settings .set'); if (!set || document.getElementById('qsAcctRow')) return;
    addCss();
    var l = document.createElement('label'); l.id = 'qsAcctRow';
    l.innerHTML = '<span>' + t('Kullanıcı adı', 'Username') + '</span><button type="button" id="qsAcctBtn"></button>';
    l.querySelector('button').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openAcct(); });
    set.insertBefore(l, set.firstChild); refreshAcct();
  }

  // ---------- başlangıç ----------
  function start() {
    try {
      mkBar(); mkAcctRow(); updBar();
      // dil değişince (Ayarlar → Dil) düğme adlarını ve ayar satırını yeni dille yeniden kur
      var lastL = LG();
      window.addEventListener('resize', function () { var l = LG(); if (l === lastL) return; lastL = l; try { var row = document.getElementById('qsAcctRow'); if (row) row.remove(); mkAcctRow(); if (bar) { bar.remove(); bar = null; mkBar(); updBar(); } } catch (e) {} });
      var m = document.getElementById('menu');
      if (m && window.MutationObserver) new MutationObserver(updBar).observe(m, { attributes: true, attributeFilter: ['class'] });
      setInterval(updBar, 1500);
      window.addEventListener('resize', function () { setTimeout(updBar, 80); });
      if (ME) { checkName(); setTimeout(function () { sync(true); }, 3000); }
      setTimeout(function () { loadGifts(true); }, 4000);
      setTimeout(function () { ivLvSync(); if (ls('ivc')) ivCheck(); }, 7000);
      setInterval(function () { ivLvSync(); if (ls('ivc') && menuOn()) ivCheck(); }, 120000);
      setInterval(function () { sync(false); }, 60000);
      setInterval(function () { if (menuOn()) loadGifts(false); }, 30000);
      document.addEventListener('visibilitychange', function () { if (document.hidden) sync(false); else setTimeout(function () { loadGifts(true); }, 2000); });
      document.addEventListener('pause', function () { sync(false); });
    } catch (e) {}
  }
  // oyun her kaydettiğinde (bölüm sonu, satın alma, hediye…) birkaç saniye içinde buluta da gider
  var dT = 0, lastS = 0;
  function dirty() { if (!ME) return; clearTimeout(dT); var w = Math.max(3000, 10000 - (Date.now() - lastS)); dT = setTimeout(function () { lastS = Date.now(); sync(false); }, w); }
  // ---------- Er Meydanı aylık sıralama (ana sayfa tablosu ve ay sonu ödülü) ----------
  // Satırda bu ayın galibiyeti dm/dmk (ay anahtarı 'YYYY-MM', UTC), geçen ayınki pm/pmk. Sıralama: bu ay en çok kazanan.
  function mbList(key, cb) { var mk = key, out = {}, n = 0;
    function add(r, f, fk) { if (r.ok && r.j) for (var id in r.j) { var x = r.j[id]; if (!x || x[fk] !== mk) continue; var w = x[f] | 0; if (w <= 0) continue; if (!out[id] || out[id].w < w) out[id] = { k: id, n: String(x.n || '?'), w: w, rk: x.rk | 0 }; } }
    var okAny = false;
    function done() { if (++n < 2) return; var L = Object.keys(out).map(function (k) { return out[k]; }); L.sort(function (a, b) { return b.w - a.w || (a.n < b.n ? -1 : 1); }); cb({ ok: okAny, L: L }); }
    ['dm', 'pm'].forEach(function (f) { req('GET', R + '/lb', undefined, '?orderBy=' + encodeURIComponent('"' + f + '"') + '&limitToLast=60').then(function (r) { if (r.ok) okAny = true; add(r, f, f + 'k'); done(); }); });
  }
  window.QQS_MB = { list: mbList, me: function () { return ME ? ME.k : null; } };
  window.QQS = { bar: function () { try { updBar(); } catch (e) {} }, dirty: dirty, open: { lb: openLb, board: openBoard, gifts: openGifts, acct: openAcct, inv: openInv }, _iv: { sync: ivLvSync, check: ivCheck, code: myCode }, me: function () { return ME; }, badName: badName, nameErr: nameErr, nkey: nkey, sync: sync, rk: function () { try { refreshAcct(); } catch (e) {} lbCache = {}; try { if (ME) sync(true); } catch (e) {} }, _gifts: function () { return GIFTS; } };
  var go = function () { try { mkBar(); updBar(); } catch (e) {} setTimeout(start, 2600); }; // düğmeler hemen, ağ işleri biraz sonra
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
