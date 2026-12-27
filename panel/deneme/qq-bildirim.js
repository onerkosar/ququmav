// Yeniçeri · oyun kapalıyken giden hatırlatma bildirimleri (telefonun kendi bildirimi, sunucu yok)
// Racon: günde en çok bir, akşam 19:00–20:30 arası, oyuncu son oynadıktan 1, 3, 7 ve 14 gün sonra; sonra susar.
// Oyuna her girişte sayaç sıfırlanır. İzin, oyuncu 3. bölümü geçtikten sonra menüde nazikçe bir kez sorulur.
// Panel: g/yeniceri/cfg/notif = {on:false, d:{1:false}} — on:false hepsini, d tek tek günleri kapatır; hiçbir bildirim kurulmaz, kurulmuş olanlar silinir.
(function () {
  'use strict';
  var IDS = [7101, 7102, 7103, 7104], DAYS = [1, 3, 7, 14];
  function LN() { try { return window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications || null; } catch (e) { return null; } }
  function plat() { try { return window.Capacitor && Capacitor.getPlatform ? Capacitor.getPlatform() : 'web'; } catch (e) { return 'web'; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem('ycn_' + k); localStorage.setItem('ycn_' + k, v); } catch (e) {} return null; }
  function tr() { var l = ''; try { l = (localStorage.getItem('yeniceri_lang') || document.documentElement.lang || navigator.language || 'tr').slice(0, 2); } catch (e) {} if (l === 'au') l = (navigator.language || 'tr').slice(0, 2); return l === 'tr'; }
  var LGS = ['tr', 'en', 'de', 'es', 'fr', 'pt', 'it', 'ru'];
  function lc() { var l = ''; try { l = (window.I18N && I18N.lang) || (localStorage.getItem('yeniceri_lang') || '').slice(0, 2); if (!l || l === 'au') l = (navigator.language || 'tr').slice(0, 2); } catch (e) { l = 'tr'; } l = String(l).toLowerCase(); return LGS.indexOf(l) >= 0 ? l : 'en'; }
  var ASK = {
    tr: ['Mehter haber versin mi?', 'Ara sıra köylülerin başı sıkışınca ya da Ocak seni özleyince haber verelim. Günde en fazla bir kez, akşamları; sen oynadıkça susar.', 'Haber versin', 'Şimdi değil', 'Hatırlatmalar', 'Ocak seni özleyince'],
    en: ['Want a drum roll now and then?', 'We\'ll let you know now and then when the villagers need you. At most once a day, in the evening, and quiet while you\'re playing.', 'Yes, please', 'Not now', 'Reminders', 'When the barracks miss you'],
    de: ['Soll die Mehter-Kapelle dich rufen?', 'Wir melden uns ab und zu, wenn die Dorfbewohner dich brauchen. Höchstens einmal am Tag, abends – und still, solange du spielst.', 'Ja, gerne', 'Jetzt nicht', 'Erinnerungen', 'Wenn die Kaserne dich vermisst'],
    es: ['¿Quieres que la banda mehter te avise?', 'Te avisaremos de vez en cuando si los aldeanos te necesitan. Como mucho una vez al día, por la tarde, y en silencio mientras juegas.', 'Sí, por favor', 'Ahora no', 'Recordatorios', 'Cuando el cuartel te echa de menos'],
    fr: ['La fanfare mehter peut te prévenir ?', 'On te préviendra de temps en temps quand les villageois ont besoin de toi. Au plus une fois par jour, le soir, et silence pendant que tu joues.', 'Oui, avec plaisir', 'Pas maintenant', 'Rappels', 'Quand la caserne s’ennuie de toi'],
    pt: ['Queres que a banda mehter te avise?', 'Avisamos-te de vez em quando quando os aldeões precisarem de ti. No máximo uma vez por dia, à noite, e em silêncio enquanto jogas.', 'Sim, por favor', 'Agora não', 'Lembretes', 'Quando o quartel sente a tua falta'],
    it: ['Vuoi che la banda mehter ti avvisi?', 'Ti avviseremo ogni tanto quando gli abitanti del villaggio hanno bisogno di te. Al massimo una volta al giorno, di sera, e in silenzio mentre giochi.', 'Sì, grazie', 'Non ora', 'Promemoria', 'Quando la caserma sente la tua mancanza'],
    ru: ['Пусть мехтеры зовут тебя?', 'Иногда напомним, когда жителям деревни нужна твоя помощь. Не чаще раза в день, вечером, и молчим, пока ты играешь.', 'Да, давай', 'Не сейчас', 'Напоминания', 'Когда казарма скучает по тебе']
  };
  function on() { try { var c = window.QQ && QQ.cfg('notif', null); return !(c && c.on === false); } catch (e) { return true; } }
  // panelden tek tek kapatılan günler: cfg.notif.d = {1:false, 3:true, ...}
  function dayOn(d) { try { var c = window.QQ && QQ.cfg('notif', null); return !(c && c.d && c.d[d] === false); } catch (e) { return true; } }
  function stats() { try { return window.YC_SOC && YC_SOC.stats() || null; } catch (e) { return null; } }

  // [başlık, metin] · {n} = sıradaki bölüm
  var M = {
    tr: [
      [ // 1. gün
        ['Takvim ödülün hazır 🎁', 'Ocak bugünün ödülünü ayırdı. 7. gün özel kıyafet seni bekliyor!'],
        ['Ağam, kazan soğuyor! 🍲', 'Ocakta pilav hazır, bir tek senin kaşığın eksik. Gel de soğumadan yetiş.'],
        ['Yoklamada adın okundu… 📜', 'Çavuş üç kere seslendi, ses yok. "Hasta" dedik ama bir dahakine kurtaramayız!'],
        ['Köylüler kapıda bekliyor 🏘️', 'Bizans askerleri yine köyün tavuklarını sayıyor. Yiğidim, köylünün imdadına yetiş!'],
        ['{n}. bölüm seni bekliyor ⚔️', 'Düşman surda nöbette, sen yorganın altında. Bu iş böyle olmaz yiğidim!']
      ],
      [ // 3. gün
        ['Ocakta dedikodu var 👀', '"O yiğit firar mı etti?" diye fısıldaşıyorlar. Gel de ağızlarının payını ver.'],
        ['Bizans bayram ediyor 🎉', 'Sen yokken surlara bayrak asıp göbek atıyorlar. Bunu sineye mi çekeceğiz?'],
        ['Kılıcın kınında küstü 🗡️', '"Üç gündür yüzüme bakan yok" diyor. Gönlünü al, iki düşman devir.'],
        ['Mehter seni soruyor 🥁', 'Davullar "Yiğit nerde?" diye çalıyor. Gelmezsen marşın sözünü değiştireceğiz.']
      ],
      [ // 7. gün
        ['Ağalar kazan kaldırmak üzere! 🍲', '"Yiğit gelmedi, pilav yenmez" diyorlar. Bu isyanı bir tek sen bastırırsın.'],
        ['Atın göbek bağladı 🐎', 'Bir haftadır yiyip yatıyor, ahırdan çıkmıyor. Hadi bir sefere çıkıp eritelim.'],
        ['Serdar Paşa bıyığını buruyor 😤', '"Bir haftalık izin mi olurmuş?" diye homurdanıyor. Gel de gönlünü al.']
      ],
      [ // 14. gün (son)
        ['Kızıl Elma seni bekliyor 🍎', 'Sefer yarım kaldı yiğidim. Hazır olduğunda kapı açık; Ocak seni unutmadı.'],
        ['Ocağın kapısı sana hep açık 🚪', 'Yerin hazır, pilavın sıcak. Ne zaman dönersen kaldığın yerden devam.']
      ]
    ],
    de: [
      [
        ['Deine Kalenderbelohnung wartet 🎁', 'Die heutige Belohnung liegt bereit. Am 7. Tag gibt es ein besonderes Outfit!'],
        ['Der Eintopf wird kalt! 🍲', 'In der Kaserne ist der Pilaw fertig, nur dein Löffel fehlt. Komm, bevor er kalt wird.'],
        ['Beim Appell wurdest du aufgerufen… 📜', 'Der Feldwebel rief dreimal. Wir sagten, du seist krank – ein zweites Mal klappt das nicht!'],
        ['Die Dorfbewohner warten 🏘️', 'Feindliche Soldaten zählen schon wieder die Hühner im Dorf. Held, komm zu Hilfe!'],
        ['Level {n} wartet auf dich ⚔️', 'Der Feind hält Wache auf der Mauer und du liegst unter der Decke. So geht das nicht, Held!']
      ],
      [
        ['Gerüchte in der Kaserne 👀', '„Ist unser Held desertiert?“, flüstern sie. Komm und beweis ihnen das Gegenteil.'],
        ['Der Feind feiert 🎉', 'Während du weg bist, tanzen sie auf den Mauern. Lassen wir uns das gefallen?'],
        ['Dein Schwert schmollt 🗡️', '„Seit drei Tagen schaut mich keiner an“, sagt es. Schwing es ein bisschen.'],
        ['Die Mehter-Kapelle fragt nach dir 🥁', 'Die Trommeln schlagen „Wo ist unser Held?“ Komm, sonst ändern wir den Marsch.']
      ],
      [
        ['Die Agas stehen kurz vor dem Aufstand! 🍲', '„Kein Held, kein Pilaw“, sagen sie. Nur du kannst diese Meuterei beenden.'],
        ['Dein Pferd ist rund geworden 🐎', 'Eine ganze Woche nur fressen und schlafen. Reiten wir los und trainieren es ab.'],
        ['Der Pascha zwirbelt seinen Schnurrbart 😤', '„Eine Woche Urlaub? Unerhört!“, brummt er. Komm und muntere ihn auf.']
      ],
      [
        ['Der Rote Apfel wartet 🍎', 'Der Feldzug ist noch nicht vorbei, Held. Wann immer du bereit bist, das Tor ist offen.'],
        ['Die Tür der Kaserne steht dir immer offen 🚪', 'Dein Platz ist frei und der Pilaw warm. Mach genau dort weiter, wo du aufgehört hast.']
      ]
    ],
    es: [
      [
        ['Tu premio del calendario está listo 🎁', 'El premio de hoy te espera. ¡El día 7 hay un atuendo especial!'],
        ['¡El guiso se enfría! 🍲', 'El pilaf está listo en el cuartel, solo falta tu cuchara. Ven antes de que se enfríe.'],
        ['Te llamaron en la lista… 📜', 'El sargento te llamó tres veces. Dijimos que estabas enfermo, ¡pero no podremos cubrirte otra vez!'],
        ['Los aldeanos te esperan 🏘️', 'Los soldados enemigos vuelven a contar las gallinas del pueblo. ¡Héroe, ven al rescate!'],
        ['Te espera el nivel {n} ⚔️', 'El enemigo vigila en la muralla y tú bajo la manta. ¡Así no, héroe!']
      ],
      [
        ['Hay rumores en el cuartel 👀', '«¿Nuestro héroe desertó?», susurran. Ven y demuéstrales lo contrario.'],
        ['El enemigo está de fiesta 🎉', 'Mientras no estás, bailan sobre las murallas. ¿Vamos a permitirlo?'],
        ['Tu espada está de morros 🗡️', '«Hace tres días que nadie me mira», dice. Ve a blandirla un poco.'],
        ['La banda mehter pregunta por ti 🥁', 'Los tambores tocan «¿Dónde está nuestro héroe?». Ven o cambiaremos la marcha.']
      ],
      [
        ['¡Los agás están a punto de amotinarse! 🍲', '«Sin héroe no hay pilaf», dicen. Solo tú puedes calmar este motín.'],
        ['Tu caballo ha engordado 🐎', 'Una semana entera comiendo y durmiendo. Salgamos a cabalgar para quemarlo.'],
        ['El Pachá se retuerce el bigote 😤', '«¿Una semana de permiso? ¡Inaudito!», refunfuña. Ven a animarlo.']
      ],
      [
        ['La Manzana Roja te espera 🍎', 'La campaña está a medias, héroe. Cuando estés listo, la puerta está abierta.'],
        ['La puerta del cuartel siempre está abierta 🚪', 'Tu sitio te espera y el pilaf está caliente. Sigue justo donde lo dejaste.']
      ]
    ],
    fr: [
      [
        ['Ta récompense du calendrier t’attend 🎁', 'La récompense du jour est prête. Au 7e jour, une tenue spéciale !'],
        ['Le ragoût refroidit ! 🍲', 'Le pilaf est prêt à la caserne, il ne manque que ta cuillère. Viens avant qu’il refroidisse.'],
        ['On a appelé ton nom à l’appel… 📜', 'Le sergent a appelé trois fois. On a dit que tu étais malade, mais on ne pourra pas te couvrir deux fois !'],
        ['Les villageois t’attendent 🏘️', 'Les soldats ennemis recomptent les poules du village. Héros, viens à la rescousse !'],
        ['Le niveau {n} t’attend ⚔️', 'L’ennemi monte la garde sur les remparts et toi, tu es sous la couette. Ça ne va pas, héros !']
      ],
      [
        ['Des rumeurs à la caserne 👀', '« Notre héros a déserté ? » chuchotent-ils. Viens leur prouver le contraire.'],
        ['L’ennemi fait la fête 🎉', 'Pendant ton absence, ils dansent sur les remparts. On va laisser passer ça ?'],
        ['Ton épée boude 🗡️', '« Personne ne m’a regardée depuis trois jours », dit-elle. Va la faire tournoyer un peu.'],
        ['La fanfare mehter te réclame 🥁', 'Les tambours battent « Où est notre héros ? » Viens, ou on change la marche.']
      ],
      [
        ['Les agas sont au bord de la révolte ! 🍲', '« Pas de héros, pas de pilaf », disent-ils. Toi seul peux calmer cette mutinerie.'],
        ['Ton cheval a pris du ventre 🐎', 'Une semaine entière à manger et dormir. Partons en campagne pour le dégourdir.'],
        ['Le Pacha tortille sa moustache 😤', '« Une semaine de permission ? Du jamais vu ! » grogne-t-il. Viens lui remonter le moral.']
      ],
      [
        ['La Pomme Rouge t’attend 🍎', 'La campagne n’est pas finie, héros. Quand tu seras prêt, la porte est ouverte.'],
        ['La porte de la caserne t’est toujours ouverte 🚪', 'Ta place est gardée et le pilaf est chaud. Reprends là où tu t’étais arrêté.']
      ]
    ],
    pt: [
      [
        ['Seu prêmio do calendário está pronto 🎁', 'O prêmio de hoje te espera. No 7º dia tem uma roupa especial!'],
        ['O guisado está a esfriar! 🍲', 'O pilaf está pronto no quartel, só falta a tua colher. Vem antes que esfrie.'],
        ['Chamaram o teu nome na chamada… 📜', 'O sargento chamou três vezes. Dissemos que estavas doente, mas não te vamos cobrir outra vez!'],
        ['Os aldeões estão à espera 🏘️', 'Os soldados inimigos voltam a contar as galinhas da aldeia. Herói, vem salvá-los!'],
        ['O nível {n} espera por ti ⚔️', 'O inimigo está de guarda na muralha e tu debaixo do cobertor. Assim não dá, herói!']
      ],
      [
        ['Há boatos no quartel 👀', '«O nosso herói desertou?», sussurram. Vem provar que estão enganados.'],
        ['O inimigo está em festa 🎉', 'Enquanto estás fora, eles dançam nas muralhas. Vamos deixar passar?'],
        ['A tua espada está amuada 🗡️', '«Há três dias que ninguém olha para mim», diz ela. Vai dar-lhe uns golpes.'],
        ['A banda mehter pergunta por ti 🥁', 'Os tambores tocam «Onde está o nosso herói?». Aparece ou mudamos a marcha.']
      ],
      [
        ['Os agás estão prestes a revoltar-se! 🍲', '«Sem herói não há pilaf», dizem. Só tu podes acalmar este motim.'],
        ['O teu cavalo engordou 🐎', 'Uma semana inteira a comer e a dormir. Vamos cavalgar para queimar isso.'],
        ['O Paxá está a torcer o bigode 😤', '«Uma semana de licença? Inédito!», resmunga. Vem animá-lo.']
      ],
      [
        ['A Maçã Vermelha espera por ti 🍎', 'A campanha ficou a meio, herói. Quando estiveres pronto, a porta está aberta.'],
        ['A porta do quartel está sempre aberta 🚪', 'O teu lugar está guardado e o pilaf está quente. Continua de onde paraste.']
      ]
    ],
    it: [
      [
        ['Il premio del calendario è pronto 🎁', 'Il premio di oggi ti aspetta. Il 7° giorno c’è un abito speciale!'],
        ['Lo stufato si raffredda! 🍲', 'In caserma il pilaf è pronto, manca solo il tuo cucchiaio. Vieni prima che si freddi.'],
        ['Ti hanno chiamato all’appello… 📜', 'Il sergente ha chiamato tre volte. Abbiamo detto che eri malato, ma la prossima volta non ti copriamo!'],
        ['Gli abitanti del villaggio ti aspettano 🏘️', 'I soldati nemici contano di nuovo le galline del villaggio. Eroe, corri in aiuto!'],
        ['Il livello {n} ti aspetta ⚔️', 'Il nemico è di guardia sulle mura e tu sei sotto le coperte. Così non va, eroe!']
      ],
      [
        ['Pettegolezzi in caserma 👀', '«Il nostro eroe ha disertato?» sussurrano. Vieni a smentirli.'],
        ['Il nemico fa festa 🎉', 'Mentre sei via ballano sulle mura. Lasciamo correre?'],
        ['La tua spada tiene il broncio 🗡️', '«Da tre giorni nessuno mi guarda», dice. Vai a farla roteare un po’.'],
        ['La banda mehter chiede di te 🥁', 'I tamburi suonano «Dov’è il nostro eroe?». Vieni o cambiamo la marcia.']
      ],
      [
        ['Gli agà stanno per ribellarsi! 🍲', '«Niente eroe, niente pilaf», dicono. Solo tu puoi sedare questo ammutinamento.'],
        ['Il tuo cavallo è ingrassato 🐎', 'Una settimana intera a mangiare e dormire. Partiamo a cavallo per smaltire.'],
        ['Il Pascià si attorciglia i baffi 😤', '«Una settimana di licenza? Mai sentita!» brontola. Vieni a tirarlo su.']
      ],
      [
        ['La Mela Rossa ti aspetta 🍎', 'La campagna è a metà, eroe. Quando sei pronto, la porta è aperta.'],
        ['La porta della caserma è sempre aperta 🚪', 'Il tuo posto ti aspetta e il pilaf è caldo. Riprendi da dove avevi lasciato.']
      ]
    ],
    ru: [
      [
        ['Награда календаря ждёт 🎁', 'Сегодняшняя награда готова. На 7-й день — особый наряд!'],
        ['Похлёбка остывает! 🍲', 'В казарме готов плов, не хватает только твоей ложки. Приходи, пока не остыл.'],
        ['Тебя вызвали на перекличке… 📜', 'Сержант звал трижды. Мы сказали, что ты болен, но второй раз прикрыть не сможем!'],
        ['Жители деревни ждут 🏘️', 'Вражеские солдаты снова пересчитывают деревенских кур. Герой, спеши на помощь!'],
        ['Тебя ждёт уровень {n} ⚔️', 'Враг на страже на стене, а ты под одеялом. Так не пойдёт, герой!']
      ],
      [
        ['В казарме ходят слухи 👀', '«Наш герой дезертировал?» — шепчутся они. Приходи и докажи обратное.'],
        ['Враг празднует 🎉', 'Пока тебя нет, они пляшут на стенах. Неужели мы это стерпим?'],
        ['Твой меч обиделся 🗡️', '«Три дня на меня никто не смотрит», — говорит он. Помаши им немного.'],
        ['Мехтеры спрашивают о тебе 🥁', 'Барабаны выстукивают «Где наш герой?». Приходи, а то поменяем марш.']
      ],
      [
        ['Аги вот-вот взбунтуются! 🍲', '«Нет героя — нет плова», — говорят они. Только ты можешь усмирить этот бунт.'],
        ['Твой конь растолстел 🐎', 'Целую неделю ел да спал. Поехали в поход, сгоним лишнее.'],
        ['Паша крутит ус 😤', '«Неделя отпуска? Неслыханно!» — ворчит он. Приходи, подними ему настроение.']
      ],
      [
        ['Красное Яблоко ждёт тебя 🍎', 'Поход не окончен, герой. Когда будешь готов, ворота открыты.'],
        ['Двери казармы всегда открыты 🚪', 'Твоё место ждёт, плов горячий. Продолжай с того места, где остановился.']
      ]
    ],
    en: [
      [
        ['Your calendar reward is ready 🎁', 'Today\'s reward is waiting. Day 7 brings a special outfit!'],
        ['The stew is getting cold! 🍲', 'Pilaf is ready at the barracks, only your spoon is missing. Come before it cools.'],
        ['Your name was called at roll call… 📜', 'The sergeant called three times. We said you were sick, but we can\'t cover you twice!'],
        ['The villagers are waiting 🏘️', 'Enemy soldiers are counting the village chickens again. Hero, ride to the rescue!'],
        ['Level {n} awaits ⚔️', 'The enemy is on guard at the walls and you\'re under the blanket. That won\'t do, hero!']
      ],
      [
        ['Gossip at the barracks 👀', '"Did our hero desert?" they whisper. Come and prove them wrong.'],
        ['The enemy is celebrating 🎉', 'While you\'re away they\'re dancing on the walls. Are we letting that slide?'],
        ['Your sword is sulking 🗡️', '"Nobody has looked at me in three days," it says. Go swing it a little.'],
        ['The war band is asking for you 🥁', 'The drums keep beating "Where\'s our hero?" Show up or we\'ll change the march.']
      ],
      [
        ['The aghas are about to riot! 🍲', '"No hero, no pilaf," they say. Only you can calm this mutiny.'],
        ['Your horse got chubby 🐎', 'A whole week of eating and napping. Let\'s ride out and burn it off.'],
        ['The Pasha is twirling his moustache 😤', '"A week of leave? Unheard of!" he grumbles. Come cheer him up.']
      ],
      [
        ['The Red Apple awaits 🍎', 'The campaign is unfinished, hero. Whenever you\'re ready, the gate is open.'],
        ['The barracks door is always open 🚪', 'Your seat is saved and the pilaf is warm. Pick up right where you left off.']
      ]
    ]
  };

  function pick(slot) {
    var L = (M[lc()] || M.en)[slot], k = 'last' + slot, last = +ls(k), i = Math.floor(Math.random() * L.length);
    if (L.length > 1 && i === last) i = (i + 1) % L.length;
    ls(k, String(i));
    var s = stats(), n = Math.max(1, ((s && s.lv) | 0) + 1);
    return [L[i][0].replace('{n}', n), L[i][1].replace('{n}', n)];
  }
  // d gün sonra, akşam 19:00–20:30 arası (en az 20 saat sonra)
  function when(d) {
    var now = Date.now(), t = new Date(now + d * 864e5);
    t.setHours(19, Math.floor(Math.random() * 90), 0, 0);
    if (t.getTime() - now < 20 * 36e5) t = new Date(t.getTime() + 864e5);
    return t;
  }

  var busy = false;
  function cancelAll(N) { return N.cancel({ notifications: IDS.map(function (id) { return { id: id }; }) }).catch(function () {}); }
  function plan() {
    var N = LN(); if (!N || busy) return; busy = true;
    N.checkPermissions().then(function (p) {
      return cancelAll(N).then(function () {
        if (!p || p.display !== 'granted' || !on()) return;
        var list = DAYS.map(function (d, i) { if (!dayOn(d)) return null; var m = pick(i); return { id: IDS[i], title: m[0], body: m[1], schedule: { at: when(d), allowWhileIdle: true }, channelId: 'hatirlatma', smallIcon: 'ic_stat_yeniceri', iconColor: '#B3122E', autoCancel: true }; }).filter(Boolean);
        if (!list.length) return;
        return N.schedule({ notifications: list });
      });
    }).catch(function () {}).then(function () { busy = false; });
  }

  // --- izin: 3. bölümden sonra menüde, bir kez, oyunun kendi kartıyla
  function menuOn() { var m = document.getElementById('menu'), s = document.getElementById('sefer'), map = document.getElementById('map'); return !!((m && m.classList.contains('show')) || (s && s.classList.contains('show')) || (map && map.classList.contains('show'))) && !document.getElementById('qsOv') && !document.getElementById('rvov') && !document.getElementById('ycnAsk'); }
  function ask() {
    var N = LN(); if (!N || ls('asked')) return;
    var s = stats(); if (!s || (s.lv | 0) < 3 || !menuOn()) return;
    N.checkPermissions().then(function (p) {
      if (!p || p.display === 'granted') { ls('asked', '1'); plan(); return; }
      if (p.display === 'denied') { ls('asked', '1'); return; }
      if (!menuOn()) return;
      ls('asked', '1');
      var A = ASK[lc()] || ASK.en, o = document.createElement('div'); o.id = 'ycnAsk'; o.setAttribute('role', 'dialog');
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);padding:16px;font-family:system-ui,-apple-system,sans-serif';
      o.innerHTML = '<div style="background:linear-gradient(180deg,#183a52,#0d2233);color:#f3e6c8;border:2px solid #c9a24a;border-radius:16px;max-width:420px;width:100%;max-height:88vh;overflow:auto;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.5);text-align:center"><div style="font-size:34px;margin-bottom:2px">🥁</div><h3 style="margin:0 0 8px;font:400 22px Oyun,system-ui,sans-serif;color:#f6d27a;text-shadow:0 2px 0 #2a1810"></h3><p style="margin:0 0 14px;font-size:15px;line-height:1.45"></p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button data-k="n" style="font:600 15px system-ui,sans-serif;border:0;border-radius:12px;padding:11px 16px;min-height:44px;background:#173247;color:#f3e6c8;border:2px solid #c9a24a;box-shadow:0 3px 0 #0a1824"></button><button data-k="y" style="font:700 16px system-ui,sans-serif;border:0;border-radius:12px;padding:11px 20px;min-height:44px;background:linear-gradient(180deg,#f8d98a,#d9a441);color:#2a1810;border:2px solid #7a5418;box-shadow:0 3px 0 #7a5418"></button></div></div>';
      o.querySelector('h3').textContent = A[0];
      o.querySelector('p').textContent = A[1];
      o.querySelector('[data-k=y]').textContent = A[2];
      o.querySelector('[data-k=n]').textContent = A[3];
      ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'keydown', 'click'].forEach(function (ev) { o.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      o.querySelector('[data-k=n]').onclick = function () { o.remove(); try { window.QQ && QQ.ev('notif_no'); } catch (e) {} };
      o.querySelector('[data-k=y]').onclick = function () { o.remove(); try { window.QQ && QQ.ev('notif_yes'); } catch (e) {} N.requestPermissions().then(function (r) { if (r && r.display === 'granted') { try { window.QQ && QQ.ev('notif_on'); } catch (e) {} plan(); } }).catch(function () {}); };
      document.body.appendChild(o);
    }).catch(function () {});
  }

  function start() {
    var N = LN(); if (!N || plat() === 'web') return;
    if (plat() === 'android') { try { N.createChannel({ id: 'hatirlatma', name: (ASK[lc()] || ASK.en)[4], description: (ASK[lc()] || ASK.en)[5], importance: 3, visibility: 1 }).catch(function () {}); } catch (e) {} }
    plan();
    setInterval(ask, 4000);
    document.addEventListener('pause', plan);
    document.addEventListener('visibilitychange', function () { if (document.hidden) plan(); });
    try { N.addListener('localNotificationActionPerformed', function () { try { window.QQ && QQ.ev('notif_open'); } catch (e) {} }); } catch (e) {}
  }
  if (document.readyState === 'complete') setTimeout(start, 3000); else window.addEventListener('load', function () { setTimeout(start, 3000); });
  window.YCN = { plan: plan, _M: M };
})();
