/* Ququmav oyun içi modül: anonim kullanım istatistiği, duyurular, uzaktan ayar.
 * - Oyunu yavaşlatmaz: hiçbir şey oyun döngüsünde çalışmaz; ağ istekleri 60 sn'de bir, arka planda ve zaman aşımlı.
 * - Hiçbir zaman hata fırlatmaz (her şey try/catch içinde); internet yoksa sessizce atlar.
 * - Kişisel bilgi toplamaz: yalnızca cihazda üretilen rastgele bir kimlik, oturum süresi, reklam/bölüm sayıları, dil, platform, sürüm.
 * - Ayarlardan kapatılabilir (QQ.setEnabled(false)); kapalıyken hiçbir veri gönderilmez.
 * Uzaktan ayar yalnızca VERİ'dir (reklam ağı seçimi, duyuru metni, güncelleme uyarısı); uzaktan kod indirilmez/çalıştırılmaz.
 */
(function () {
  'use strict';
  var DB = 'https://ququmav-panel-default-rtdb.europe-west1.firebasedatabase.app';
  var B = window.QQ_BUILD || {};
  var GAME = B.game || 'game';
  var VER = String(B.ver || 'dev');
  var BUILD = String(B.build || '0');
  var LS = 'qq_' + GAME + '_';
  var noop = function () {};
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(LS + k); if (v === null) localStorage.removeItem(LS + k); else localStorage.setItem(LS + k, v); } catch (e) {} return null; }
  function J(k, d) { try { var v = ls(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function plat() { try { var C = window.Capacitor; return (C && C.getPlatform && C.getPlatform()) || 'web'; } catch (e) { return 'web'; } }
  var P = plat();
  var ON = ls('off') !== '1';
  function rid() { var a = 'abcdefghijklmnopqrstuvwxyz0123456789', s = ''; try { var r = new Uint8Array(24); crypto.getRandomValues(r); for (var i = 0; i < 24; i++) s += a[r[i] % 36]; } catch (e) { for (var j = 0; j < 24; j++) s += a[Math.floor(Math.random() * 36)]; } return s; }
  var DID = ls('id'); if (!DID || !/^[a-z0-9]{24}$/.test(DID)) { DID = rid(); ls('id', DID); }
  var FIRST = +ls('first') || 0; if (!FIRST) { FIRST = Date.now(); ls('first', String(FIRST)); }
  function day(t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function lang() { try { return String((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 5); } catch (e) { return ''; } }
  function osv() { try { var u = navigator.userAgent || ''; var m = u.match(/OS (\d+)[_\d]* like Mac/) || u.match(/Android (\d+)/); return m ? m[1] : ''; } catch (e) { return ''; } }

  // ---------- ağ (asla beklemez, asla hata fırlatmaz) ----------
  function req(method, path, body, cb) {
    try {
      if (!window.fetch) return;
      var ctl = window.AbortController ? new AbortController() : null;
      var to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 8000);
      fetch(DB + path + '.json' + (method === 'GET' ? '' : '?print=silent'), { method: method, body: body == null ? undefined : JSON.stringify(body), signal: ctl ? ctl.signal : undefined, keepalive: method !== 'GET' && body && JSON.stringify(body).length < 60000, cache: 'no-store' })
        .then(function (r) { clearTimeout(to); return r.ok && r.status !== 204 ? r.json() : null; })
        .then(function (j) { try { cb && cb(j); } catch (e) {} }, function () { clearTimeout(to); });
    } catch (e) {}
  }
  var SV = { '.sv': 'timestamp' };

  // ---------- uzaktan ayar (önce önbellek, sonra arka planda yenile) ----------
  var CFG = J('cfg', {}) || {};
  var cfgWait = [];
  function cfgGet(path, def) { try { var o = CFG; var p = String(path).split('.'); for (var i = 0; i < p.length; i++) { if (o == null) return def; o = o[p[i]]; } return o == null ? def : o; } catch (e) { return def; } }
  var cfgT = 0;
  function loadCfg(soft) {
    if (soft && Date.now() - cfgT < 5 * 60000) return;
    cfgT = Date.now();
    req('GET', '/g/' + GAME + '/cfg', null, function (j) {
      if (j && typeof j === 'object') { CFG = j; ls('cfg', JSON.stringify(j)); }
      var w = cfgWait; cfgWait = []; w.forEach(function (f) { try { f(); } catch (e) {} });
      maybeShow();
    });
  }

  // ---------- günlük sayaçlar (bellekte; 60 sn'de bir gönderilir) ----------
  // kişisel şans: bu cihazda izlenen toplam reklam (ödüllü tamamlanan + geçiş gösterimi)
  var ADN = Math.max(0, +ls('adn') || 0);
  var D = J('d', null);
  function fresh() { return { day: day(), sec: 0, ses: 0, ad: {}, lv: {}, ev: {}, bs: {} }; }
  if (!D || D.day !== day()) D = fresh();
  var dirty = true, sesStart = Date.now(), lastTick = Date.now(), visible = true, scene = 'menu';
  function roll() { if (D.day !== day()) { flush(true); D = fresh(); dirty = true; } }
  function tick() {
    var now = Date.now();
    if (visible) { var dt = Math.min(90, Math.max(0, (now - lastTick) / 1000)); D.sec = Math.round((D.sec + dt) * 10) / 10; dirty = true; }
    lastTick = now;
  }
  function bump(map, key, f) { key = String(key).replace(/[.#$\/\[\]]/g, '_').slice(0, 40); var o = map[key] || (map[key] = {}); o[f] = (o[f] | 0) + 1; dirty = true; }

  function flush(force) {
    if (!ON) return;
    try {
      tick();
      var t = day();
      if (dirty || force) {
        var rec = { sec: Math.round(D.sec), ses: D.ses, ad: D.ad, lv: D.lv, ev: D.ev, bs: D.bs || {}, an: ADN, p: P, v: VER, b: BUILD, l: lang(), n: D.day === day(FIRST) ? 1 : 0, t: SV };
        req('PUT', '/g/' + GAME + '/day/' + D.day + '/' + DID, rec);
        ls('d', JSON.stringify(D)); dirty = false;
      }
      if (visible) req('PUT', '/g/' + GAME + '/on/' + DID, { t: SV, p: P, v: VER, s: String(scene).slice(0, 20) });
      req('PATCH', '/g/' + GAME + '/dev/' + DID, { f: FIRST, l: SV, p: P, v: VER, b: BUILD, o: osv(), lg: lang(), src: ls('src') || '', ref: ls('ref') || '' });
      void t;
    } catch (e) {}
  }
  function offline() { if (ON) req('DELETE', '/g/' + GAME + '/on/' + DID); }

  // ---------- hata kaydı (oturum başına en fazla 5) ----------
  var errN = 0, LASTG = '';
  function logErr(msg, src, line, stk) {
    try {
      if (!ON || errN >= 5) return; errN++;
      req('POST', '/g/' + GAME + '/err/' + day(), { t: SV, m: String(msg || '').slice(0, 300), s: String(src || '').split('/').pop().slice(0, 60), ln: line | 0, v: VER, p: P, d: DID, g: String(LASTG).slice(0, 12), sc: String(scene).slice(0, 20), k: String(stk || '').slice(0, 300) });
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { logErr(e && e.message, e && e.filename, e && e.lineno, e && e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function (e) { try { var r = e && e.reason; logErr('promise: ' + (r && (r.message || r)), '', 0, r && r.stack); } catch (x) {} });

  // ---------- duyuru / güncelleme penceresi ----------
  var css = false, menuOpen = false, shown = false, retry = 0;
  function addCss() {
    if (css) return; css = true;
    var s = document.createElement('style');
    s.textContent = '#qqov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(4,10,18,.66);padding:16px;font-family:system-ui,-apple-system,sans-serif}' +
      '#qqov .qb{background:linear-gradient(180deg,#183a52,#0d2233);color:#f3e6c8;border-radius:16px;max-width:430px;width:100%;max-height:86vh;overflow:auto;scrollbar-width:none;padding:16px 18px 14px;box-shadow:0 14px 40px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08);border:2px solid #c9a24a;outline:1px solid rgba(201,162,74,.35);outline-offset:-7px;text-align:center}#qqov .qb::-webkit-scrollbar{display:none}' +
      '#qqov h3{margin:0 0 8px;font:400 22px/1.2 Oyun,system-ui,sans-serif;color:#f6d27a;text-shadow:0 2px 0 #2a1810}#qqov p{margin:0 0 14px;font-size:15px;line-height:1.45;white-space:pre-wrap;text-align:left}' +
      '#qqov .qr{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}#qqov button{font:400 17px Oyun,system-ui,sans-serif;border-radius:11px;padding:9px 18px;min-height:44px;cursor:pointer}' +
      '#qqov .qp{background:linear-gradient(180deg,#f8d98a,#d9a441);color:#2a1810;border:2px solid #7a5418;box-shadow:0 3px 0 #7a5418}#qqov .qs{background:#173247;color:#f3e6c8;border:2px solid #c9a24a;box-shadow:0 3px 0 #0a1824}#qqov img{max-width:100%;border-radius:10px;margin:0 0 10px;display:block;border:1px solid rgba(201,162,74,.45)}';
    document.head.appendChild(s);
  }
  function L(tr, en) { try { var l = (window.I18N && I18N.lang) || lang().slice(0, 2); if (l === 'tr') return tr; if (window.I18N && I18N.T) { var x = I18N.T(tr); if (x !== tr) return x; } } catch (e) {} return en; }
  function pick(o) { if (!o) return ''; if (typeof o === 'string') return o; var l = ((window.I18N && I18N.lang) || lang()).slice(0, 2); return o[l] || (l === 'tr' ? o.tr : o.en) || o.tr || ''; }
  function cmpVer(a, b) { a = String(a || '0').split('.'); b = String(b || '0').split('.'); for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = +a[i] || 0, y = +b[i] || 0; if (x !== y) return x < y ? -1 : 1; } return 0; }
  function modal(title, body, img, btns) {
    try {
      addCss(); var old = document.getElementById('qqov'); if (old) old.remove();
      var o = document.createElement('div'); o.id = 'qqov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
      var b = document.createElement('div'); b.className = 'qb';
      if (img && /^https:\/\//.test(img)) { var im = document.createElement('img'); im.src = img; im.alt = ''; b.appendChild(im); }
      var h = document.createElement('h3'); h.textContent = title; b.appendChild(h);
      var p = document.createElement('p'); p.textContent = body; b.appendChild(p);
      var r = document.createElement('div'); r.className = 'qr';
      btns.forEach(function (x) { var k = document.createElement('button'); k.className = x.primary ? 'qp' : 'qs'; k.textContent = x.t; k.onclick = function () { try { x.f && x.f(); } catch (e) {} if (!x.keep) o.remove(); }; r.appendChild(k); });
      b.appendChild(r); o.appendChild(b); document.body.appendChild(o);
      ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { o.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    } catch (e) {}
  }
  function storeUrl() { var u = cfgGet('update.url.' + P, ''); return /^(https:|itms-apps:|market:)/.test(u) ? u : ''; }
  function openUrl(u) { try { window.open(u, '_system') || window.open(u, '_blank'); } catch (e) {} }
  function vis(id) { try { var e = document.getElementById(id); if (!e || e.hidden) return false; var c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.05; } catch (x) { return false; } }
  function menuVisible() { var ib = document.getElementById('intro'); if (ib && !ib.classList.contains('hide')) return false; return vis('menu') && !vis('boot'); }
  function maybeShow() {
    try {
      if (!menuOpen && menuVisible()) menuOpen = true;
      if (!menuOpen || !menuVisible() || shown || document.getElementById('qqov')) { if (!shown && (retry++) < 20) setTimeout(maybeShow, 1500); return; }
      var tr = lang().slice(0, 2) === 'tr';
      // 1) güncelleme uyarısı
      var mv = cfgGet('update.min.' + P, '') || cfgGet('update.min.all', '');
      if (mv && VER !== 'dev' && cmpVer(VER, mv) < 0 && storeUrl()) {
        var force = !!cfgGet('update.force', false);
        var key = 'upd_' + mv; if (!force && ls(key) === day()) return;
        shown = true; ls(key, day());
        var btn = [{ t: L('Güncelle', 'Update'), primary: true, keep: force, f: function () { openUrl(storeUrl()); } }];
        if (!force) btn.unshift({ t: L('Sonra', 'Later') });
        modal(pick(cfgGet('update.title', '')) || L('Yeni sürüm hazır', 'New version available'), pick(cfgGet('update.text', '')) || L('Oyunun yeni sürümü mağazada. Güncelleyerek yenilikleri alabilirsin.', 'A new version of the game is in the store.'), '', btn);
        ev('update_prompt'); return;
      }
      // 2) duyuru
      var a = null; // açılış duyurusu kaldırıldı (duyuru panosu kullanılıyor)
      if (!a || !a.on || !a.id) return;
      if (a.p && a.p !== 'all' && a.p !== P) return;
      var now = Date.now(); if (a.from && now < a.from) return; if (a.to && now > a.to) return;
      var seen = 'ann_' + a.id; if (a.once !== false && ls(seen)) return;
      if (a.once === false && ls(seen) === day()) return;
      shown = true; ls(seen, a.once === false ? day() : '1');
      var bt = [{ t: pick(a.ok) || L('Tamam', 'OK'), primary: !a.link }];
      if (a.link && /^https:\/\//.test(a.link)) bt.push({ t: pick(a.linkText) || L('Aç', 'Open'), primary: true, f: function () { openUrl(a.link); ev('ann_click'); } });
      modal(pick(a.title), pick(a.text), a.img || '', bt);
      ev('ann_view');
    } catch (e) {}
  }

  // ---------- olaylar ----------
  function ev(name) { try { roll(); bump(D.ev, name, 'n'); } catch (e) {} }
  var QQ = {
    game: GAME, ver: VER, did: DID, first: FIRST, plat: P,
    cfg: cfgGet,
    onCfg: function (f) { cfgWait.push(f); },
    enabled: function () { return ON; },
    setEnabled: function (v) { ON = !!v; ls('off', ON ? null : '1'); if (!ON) { req('DELETE', '/g/' + GAME + '/on/' + DID); } },
    scene: function (s) { scene = s || ''; },
    ev: ev,
    ad: function (kind, place, state) { try { roll(); bump(D.ad, kind + '_' + (place || 'x'), state || 's'); if ((kind === 'rw' && state === 'c') || (kind === 'it' && (state || 's') === 's')) { ADN++; ls('adn', String(ADN)); } } catch (e) {} },
    adCount: function () { return ADN; },
    level: function (n, state) { try { if (typeof n === 'string' && /^(g\d+|etk|kizil)$/.test(n)) LASTG = n; roll(); bump(D.lv, n, state || 's'); } catch (e) {} },
    // paneldeki etkinlik: belirli tarihler arasında altın çarpanı (1–5)
    goldMul: function () { try { var e = cfgGet('event', null); if (!e || !e.on) return 1; var n = Date.now(); if (e.from && n < e.from) return 1; if (e.to && n > e.to) return 1; return Math.max(1, Math.min(5, +e.goldMul || 1)); } catch (x) { return 1; } },
    // kişisel şans (panelde aç/kapa): izlenen reklama göre ganimet düşme çarpanı; 0 reklam = oyunun normal oranı, 30 ve üzeri = 5 kat
    dropMul: function () { try { var b = cfgGet('boost', null); if (!b || !b.on) return 1; if (b.auto) return QQ.luck(); var m = b.ids ? (+b.ids[DID] || 1) : 1; return Math.max(1, Math.min(5, m)); } catch (x) { return 1; } },
    luck: function (n) { n = n == null ? ADN : +n || 0; return Math.round((1 + 4 * Math.min(30, Math.max(0, n)) / 30) * 100) / 100; },
    best: function (k, v) { try { roll(); D.bs = D.bs || {}; k = String(k).slice(0, 20); if ((+v || 0) > (D.bs[k] | 0)) { D.bs[k] = +v | 0; dirty = true; } } catch (e) {} },
    logErr: logErr,
    // oyuncunun 'Bölümü bildir' formu: hata kaydıyla aynı yere r:1 işaretiyle gider (panelde Hatalar > Oyuncu bildirimleri)
    report: function (o) { try { o = o || {}; var ty = String(o.ty || '').slice(0, 40), tx = String(o.tx || '').slice(0, 240);
      req('POST', '/g/' + GAME + '/err/' + day(), { t: SV, r: 1, m: ('[Bildirim] ' + ty + (tx ? ': ' + tx : '')).slice(0, 300), ty: ty, tx: tx, s: 'bildir', ln: 0, v: VER, p: P, d: DID, g: String(o.g || LASTG).slice(0, 12), sc: String(o.yer || '').slice(0, 40), k: 'x:' + (o.x | 0) + ' hp:' + (o.hp | 0) + ' os:' + osv() + ' dil:' + lang() }); } catch (e) {} },
    menu: function (open) { menuOpen = open !== false; retry = 0; if (menuOpen) setTimeout(maybeShow, 600); },
    // reklamdan mı organik mi (Android: Google Play kurulum yönlendiricisi)
    ref: function (s) { try { s = String(s || '').replace(/[^a-z0-9_.-]/gi, '').slice(0, 30); if (s && ls('ref') !== s) { ls('ref', s); dirty = true; } } catch (e) {} },
    src: function (s) { try { s = String(s || '').slice(0, 30); if (s && ls('src') !== s) { ls('src', s); dirty = true; } } catch (e) {} }
  };
  window.QQ = QQ;
  // iOS'ta uygulama yalnızca App Store / TestFlight'tan kurulabilir
  if (P === 'ios' && !ls('src')) QQ.src('appstore');

  // ---------- başlangıç (oyun yüklendikten sonra, boşta) ----------
  function start() {
    try {
      D.ses = (D.ses | 0) + 1; dirty = true; sesStart = Date.now(); lastTick = Date.now();
      loadCfg();
      setTimeout(maybeShow, 1200);
      setTimeout(function () { flush(true); }, 4000);
      setInterval(function () { roll(); flush(false); }, 60000);
      setInterval(loadCfg, 15 * 60000);
      document.addEventListener('visibilitychange', function () {
        try {
          if (document.hidden) { tick(); visible = false; flush(true); offline(); }
          else { visible = true; lastTick = Date.now(); D.ses = (D.ses | 0) + 1; dirty = true; setTimeout(function () { flush(true); loadCfg(true); }, 1500); }
        } catch (e) {}
      });
      document.addEventListener('pause', function () { try { tick(); visible = false; flush(true); offline(); } catch (e) {} });
      document.addEventListener('resume', function () { try { visible = true; lastTick = Date.now(); } catch (e) {} });
      window.addEventListener('pagehide', function () { try { tick(); flush(true); offline(); } catch (e) {} });
    } catch (e) {}
  }
  var go = function () { setTimeout(start, 2500); };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  void noop;
})();
