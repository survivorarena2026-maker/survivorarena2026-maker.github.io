'use strict';
const UI = (() => {
  const S = () => State.s;
  const $ = id => document.getElementById(id);
  let view = 'board';

  /* ---------- top bar ---------- */
  function refresh() {
    const s = S(); State.tickEnergy();
    const left = State.tickEnergy();
    $('valEnergy').textContent = fmt(s.energy);
    $('valCoins').textContent = fmtShort(s.coins);
    $('valStars').textContent = fmtShort(s.stars);
    $('valOlives').textContent = fmtShort(s.olives);
    const qb = $('questBtn'); if (qb) qb.style.display = s.tut >= 6 ? '' : 'none';
    const et = $('eTimer');
    if (left > 0) { const m = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60; et.textContent = fmt(m) + ':' + (sec < 10 ? fmt(0) : '') + fmt(sec); et.style.display = ''; }
    else et.style.display = 'none';
    $('lvlNum').textContent = fmt(s.lvl);
    const pct = Math.min(1, s.xp / State.xpNeed(s.lvl));
    $('xpRing').style.strokeDashoffset = (106.8 * (1 - pct)).toFixed(1);
    updateDots();
  }
  function updateDots() {
    $('dotPlace').classList.toggle('on', Place.canDo() || MapView.hasNew()); const dm = $('dotMap'); if (dm) dm.classList.toggle('on', MapView.hasNew());
    $('dotShop').classList.toggle('on', S().daily !== today());
    if (window.Quests) Quests.updateDot();
  }
  const today = () => new Date().toISOString().slice(0, 10);

  /* ---------- navigation ---------- */
  function show(v) {
    if (v === 'board' || v === 'place' || v === 'map') {
      view = v === 'map' ? 'place' : v;
      document.querySelectorAll('.view').forEach(e => e.classList.toggle('active', e.id === 'view-' + v));
      if (v === 'map') MapView.render();
      if (v === 'board') { Board.layout(); Orders.render(); }
      if (v === 'place') Place.render();
    }
    document.querySelectorAll('.nav').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  }
  function nav(n) {
    if (n === 'board' || n === 'place') { SFX.tap(); if (n === 'place') Place.visit(null); show(n); Tut.event('nav-' + n); return; }
    if (n === 'storage') storage();
    if (n === 'shop') shop();
    if (n === 'book') book();
    if (n === 'settings') settings();
  }

  /* ---------- info bar ---------- */
  function info(it, i) {
    const bar = $('infoBar');
    if (!it || it.k === 'x') { bar.innerHTML = `<div class="hint">${t(S().tut < 3 ? 'tut1' : 'tapGen')}</div>`; return; }
    if (it.k === 'g') {
      const ch = GENS[it.g].chain;
      bar.innerHTML = `<img class="ib-img" src="${Board.itemImg(it)}" alt=""><div class="ib-txt"><div class="ib-name">${Board.itemName(it)}</div>
        <div class="ib-sub">${t('genInfo')}: <img src="assets/items/${ch}_1.webp" alt="">${it.l > 1 ? `<img src="assets/items/${ch}_2.webp" alt="">` : ''} · <img src="assets/icons/icon_energy.webp" alt="">1</div></div>`;
      return;
    }
    if (it.w) {
      const sec = Math.ceil(Weather.dryLeft(it) / 1000), mm = Math.floor(sec / 60), ss = sec % 60;
      bar.innerHTML = `<img class="ib-img" src="${Board.itemImg(it)}" alt=""><div class="ib-txt"><div class="ib-name">${Board.itemName(it)} <small>· ${t('wxWet')}</small></div>
        <div class="ib-sub">${t('wxDryIn')} ${fmt(mm)}:${ss < 10 ? fmt(0) : ''}${fmt(ss)} · ${t('wxMergeDry')}</div></div>
        <div class="ib-actions"><button class="btn btn-orange btn-sm" id="ibDry">${t('wxDryAll')} ${fmt(Weather.DRY_COST)}<img src="assets/icons/icon_olive.webp" alt=""></button></div>`;
      $('ibDry').onclick = () => Weather.dryAll();
      return;
    }
    const disc = S().discovered[it.c] || [];
    let chain = ''; for (let l = 1; l <= MAX_LVL; l++) chain += `<img src="assets/items/${it.c}_${l}.webp" class="${l === it.l ? 'on' : disc.includes(l) ? '' : 'unk'}" alt="">`;
    bar.innerHTML = `<img class="ib-img" src="${Board.itemImg(it)}" alt=""><div class="ib-txt"><div class="ib-name">${Board.itemName(it)} <small>· ${t('lvl')} ${fmt(it.l)}</small></div>
      <div class="ib-chain">${chain}</div></div>
      <div class="ib-actions"><button class="btn btn-teal btn-sm" id="ibStore"><img src="assets/icons/icon_storage.webp" alt=""></button>
      <button class="btn btn-orange btn-sm" id="ibSell">${fmt(Board.sellPrice(it))}<img src="assets/icons/icon_coin.webp" alt=""></button></div>`;
    $('ibSell').onclick = async () => {
      if (it.l >= 5 || Orders.isWanted(it)) { if (!(await confirm(t('sellConfirm')))) return; }
      Board.sell(i);
    };
    $('ibStore').onclick = () => Board.store(i);
  }

  /* ---------- modal helpers ---------- */
  let modalResolve = null;
  function modal(html, opts = {}) {
    const m = $('modal'), p = $('modalPanel');
    p.className = 'panel' + (opts.title ? ' has-title' : '') + (opts.cls ? ' ' + opts.cls : '');
    p.innerHTML = (opts.title ? `<div class="ribbon">${opts.title}</div>` : '') + (opts.noClose ? '' : `<button class="close" id="mClose" aria-label="${t('close')}"><img src="assets/icons/icon_close.webp" alt=""></button>`) + `<div class="pnl-body">${html}</div>`;
    m.classList.add('active'); SFX.open();
    return new Promise(res => {
      modalResolve = res;
      const c = $('mClose'); if (c) c.onclick = () => closeModal(null);
      m.onclick = e => { if (e.target === m && !opts.noClose) closeModal(null); };
    });
  }
  function closeModal(v) { $('modal').classList.remove('active'); SFX.close(); const r = modalResolve; modalResolve = null; if (r) r(v); }
  const modalOpen = () => $('modal').classList.contains('active');

  /* ---------- energy ---------- */
  async function noEnergy() {
    const left = State.tickEnergy();
    const p = modal(`<img class="big-ic" src="assets/icons/icon_energy.webp" alt=""><p>${t('noEnergyMsg')}</p>
      <p class="muted" style="color:var(--ink2)">${t('freeIn')} ${fmt(Math.ceil(left / 1000 / 60))} ${LANG === 'ar' ? 'د' : 'min'}</p>
      <div class="row"><button class="btn btn-teal" id="eAd"><img src="assets/icons/icon_ad.webp" alt="">${t('plus30')}</button>
      <button class="btn btn-green" id="eOl">${t('refill')} · ${fmt(10)}<img src="assets/icons/icon_olive.webp" alt=""></button></div>`, { title: t('noEnergy') });
    $('eAd').onclick = async () => { closeModal(); if (await Native.rewarded()) { State.addEnergy(30); refresh(); FX.toast('+30'); SFX.star(); } else FX.toast(t('adFail')); };
    $('eOl').onclick = () => { if (S().olives < 10) { SFX.error(); FX.toast(t('notEnough')); return; } S().olives -= 10; S().energy = Math.max(S().energy, ENERGY_MAX); State.save(); refresh(); closeModal(); SFX.star(); };
    return p;
  }

  /* ---------- level up ---------- */
  async function levelUp(n) {
    const s = S(), ol = 2 * n, co = 15 * n, en = 30 * n;
    s.olives += ol; s.coins += co; State.addEnergy(en); State.save();
    SFX.levelup(); Native.vibrate(30);
    await modal(`<img class="big-ic" src="assets/icons/icon_xp.webp" alt=""><h2>${t('level')} ${fmt(s.lvl)}</h2>
      <div class="rewards"><div><img src="assets/icons/icon_olive.webp">+${fmt(ol)}</div><div><img src="assets/icons/icon_coin.webp">+${fmt(co)}</div><div><img src="assets/icons/icon_energy.webp">+${fmt(en)}</div></div>
      <div class="row"><button class="btn btn-green" id="luOk">${t('collect')}</button></div>`, { title: t('levelUp'), noClose: true }).catch(() => { });
    refresh();
  }
  document.addEventListener('click', e => { if (e.target && e.target.id === 'luOk') closeModal(true); });

  /* ---------- shop ---------- */
  function shop() {
    const s = S(), daily = s.daily !== today(), storagePrice = 60 * (s.storageSize - 3), stFull = s.storageSize >= Weather.STORAGE_MAX;
    modal(`
      <div class="shop-item"><img class="si" src="assets/icons/${daily ? 'icon_chest_closed' : 'icon_chest_open'}.webp" alt=""><div class="si-t"><b>${t('daily')}</b><small>${daily ? t('dailyMsg') : t('dailyTaken')}</small></div>
        <button class="btn ${daily ? 'btn-green' : 'btn-grey'}" id="shDaily" ${daily ? '' : 'disabled'}>${t('collect')}</button></div>
      <div class="shop-item"><img class="si" src="assets/icons/icon_gift.webp" alt=""><div class="si-t"><b>${t('mysteryBox')}</b><small>${t('mysteryDesc')}</small></div>
        <button class="btn btn-orange" id="shBox">${fmt(120)}<img src="assets/icons/icon_coin.webp" alt=""></button></div>
      <div class="shop-item"><img class="si" src="assets/icons/icon_energy.webp" alt=""><div class="si-t"><b>${t('energyPack')}</b><small>${t('energyDesc')}</small></div>
        <button class="btn btn-orange" id="shEn">${fmt(6)}<img src="assets/icons/icon_olive.webp" alt=""></button></div>
      ${Weather.shopHtml()}
      <div class="shop-item"><img class="si" src="assets/storm/${Weather.storageStage(s.storageSize + (stFull ? 0 : 1))}.webp" alt=""><div class="si-t"><b>${t('expandStorage')}</b><small>${stFull ? t('storageMax') : `${fmt(s.storageSize)} → ${fmt(s.storageSize + 1)} · ${t('storageSafe')}`}</small></div>
        ${stFull ? '' : `<button class="btn btn-orange" id="shSt">${fmt(storagePrice)}<img src="assets/icons/icon_coin.webp" alt=""></button>`}</div>
      <div class="shop-item"><img class="si" src="assets/icons/icon_olive.webp" alt=""><div class="si-t"><b>${t('freeOlives')}</b><small>${t('freeOlivesDesc')}</small></div>
        <button class="btn btn-teal" id="shOl"><img src="assets/icons/icon_ad.webp" alt="">${t('watchAd')}</button></div>`, { title: t('shopTitle') });
    const pay = (cur, n) => { if (s[cur] < n) { SFX.error(); FX.toast(t('notEnough')); return false; } s[cur] -= n; State.save(); refresh(); return true; };
    $('shDaily').onclick = async () => { closeModal(); await dailyGift(); };
    $('shBox').onclick = () => {
      if (!s.board.filter(x => !x).length) { FX.toast(t('boardFull')); return; }
      if (!pay('coins', 120)) return; closeModal(); show('board');
      for (let k = 0; k < 3; k++) { const c = s.chains[Math.floor(Math.random() * s.chains.length)]; const l = 2 + Math.floor(Math.random() * Math.min(3, 1 + s.lvl / 3)); Board.placeItem({ k: 'i', c, l }); }
      SFX.star(); Orders.refreshMarks();
    };
    $('shEn').onclick = () => { if (!pay('olives', 6)) return; State.addEnergy(50); refresh(); SFX.star(); FX.toast('+50'); };
    if ($('shSt')) $('shSt').onclick = () => { if (stFull || !pay('coins', storagePrice)) return; s.storageSize++; State.save(); SFX.build(); closeModal(); shop(); };
    Weather.bindShop(pay);
    $('shOl').onclick = async () => { closeModal(); if (await Native.rewarded()) { s.olives += 3; State.save(); refresh(); SFX.star(); FX.toast('+3'); } else FX.toast(t('adFail')); };
  }
  async function dailyGift() {
    const s = S(); const coins = 30 + s.lvl * 5, en = 20;
    const p = modal(`<img class="big-ic" src="assets/icons/icon_chest_open.webp" alt="">
      <div class="rewards"><div><img src="assets/icons/icon_coin.webp">+${fmt(coins)}</div><div><img src="assets/icons/icon_energy.webp">+${fmt(en)}</div><div><img src="assets/icons/icon_olive.webp">+1</div></div>
      <div class="row"><button class="btn btn-green" id="dgOk">${t('collect')}</button><button class="btn btn-teal" id="dgAd"><img src="assets/icons/icon_ad.webp" alt="">${t('double')}</button></div>`, { title: t('daily'), noClose: true });
    const give = m => { s.daily = today(); s.coins += coins * m; s.olives += m; State.addEnergy(en * m); State.save(); refresh(); SFX.star(); closeModal(); };
    $('dgOk').onclick = () => give(1);
    $('dgAd').onclick = async () => { const ok = await Native.rewarded(); give(ok ? 2 : 1); };
    return p;
  }

  /* ---------- storage ---------- */
  function storage() {
    const s = S(); let html = `<div class="st-head"><img src="assets/storm/${Weather.storageStage(s.storageSize)}.webp" alt=""><span>${t('storageSafe')}</span></div><div class="storage-grid">`;
    for (let k = 0; k < s.storageSize; k++) { const it = s.storage[k]; html += `<button class="st-slot ${it ? '' : 'empty'}" data-k="${k}">${it ? `<img src="${Board.itemImg(it)}" alt="">` : ''}</button>`; }
    html += '</div>' + (s.storage.length ? '' : `<p>${t('storageEmpty')}</p>`);
    modal(html, { title: t('storage') });
    document.querySelectorAll('.st-slot').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, it = s.storage[k]; if (!it) return;
      if (!Board.hasEmpty()) { SFX.error(); FX.toast(t('boardFull')); return; }
      s.storage.splice(k, 1); Board.placeItem(it); SFX.drop(); State.save(); closeModal(); show('board'); Orders.refreshMarks();
    });
  }

  /* ---------- notebook ---------- */
  function book(tab = 'col') {
    const s = S();
    let body = `<div class="tabs"><button class="tab ${tab === 'col' ? 'on' : ''}" id="tbCol">${t('collection')}</button><button class="tab ${tab === 'pg' ? 'on' : ''}" id="tbPg">${t('recipes')}</button></div>`;
    if (tab === 'col') {
      CHAIN_ORDER.forEach(c => {
        const d = s.discovered[c] || [];
        body += `<div class="coll-chain"><div class="cc-name">${tr(CHAIN_TITLES[c])} · ${fmt(d.length)}/${fmt(7)}</div><div class="coll-row">`;
        for (let l = 1; l <= 7; l++) body += `<img src="assets/items/${c}_${l}.webp" class="${d.includes(l) ? '' : 'unk'}" alt="">`;
        body += '</div></div>';
      });
    } else {
      RECIPE_PAGES.forEach(p => {
        const have = s.pages.includes(p.id);
        body += `<div class="page ${have ? '' : 'locked'}"><h3>${have ? tr(p.title) : '؟'}</h3><p>${have ? tr(p.text) : t('lockedPage')}</p></div>`;
      });
    }
    if (modalOpen() && $('tbCol')) {
      $('modalPanel').querySelector('.pnl-body').innerHTML = body;
      SFX.tap();
    } else {
      modal(body, { title: t('book') });
    }
    $('tbCol').onclick = () => book('col');
    $('tbPg').onclick = () => book('pg');
  }

  /* ---------- settings ---------- */
  function settings() {
    const s = S();
    modal(`
      <div class="set-row"><span>${t('sound')}</span><button class="btn btn-sm toggle ${s.settings.sound ? 'btn-green' : 'btn-grey'}" id="stSound">${t(s.settings.sound ? 'on' : 'off')}</button></div>
      <div class="set-row"><span id="stMusicLabel">${t('music')}</span><button class="btn btn-sm toggle ${s.settings.music ? 'btn-green' : 'btn-grey'}" id="stMusic" aria-labelledby="stMusicLabel" aria-pressed="${s.settings.music}">${t(s.settings.music ? 'on' : 'off')}</button></div>
      <div class="set-row"><span>${t('vibration')}</span><button class="btn btn-sm toggle ${s.settings.vib ? 'btn-green' : 'btn-grey'}" id="stVib">${t(s.settings.vib ? 'on' : 'off')}</button></div>
      <div class="set-row"><span>${t('language')}</span><button class="btn btn-sm btn-teal toggle" id="stLang">${LANG === 'ar' ? 'English' : 'العربية'}</button></div>
      <div class="set-row"><span>${t('howto')}</span><button class="btn btn-sm btn-teal toggle" id="stHow">${t('read')}</button></div>
      <div class="set-row"><span>${t('about')}</span><button class="btn btn-sm btn-teal toggle" id="stAbout">${t('read')}</button></div>
      <div class="set-row"><span>${t('privacy')}</span><button class="btn btn-sm btn-teal toggle" id="stPriv">${t('open')}</button></div>
      ${DEV_TOOLS ? `<div class="set-row"><span>🧪 أدوات الاختبار / Test tools</span><button class="btn btn-sm btn-orange toggle" id="stDev">${t('open')}</button></div>` : ''}
      <div class="row"><button class="btn btn-orange btn-sm" id="stReset">${t('reset')}</button></div>`, { title: t('settings') });
    $('stSound').onclick = () => { s.settings.sound = !s.settings.sound; SFX.set(s.settings.sound); State.save(); closeModal(); settings(); };
    const musicButton = $('stMusic');
    musicButton.onclick = () => {
      const on = s.settings.music = !s.settings.music;
      Music.set(on);
      State.save(true);
      musicButton.textContent = t(on ? 'on' : 'off');
      musicButton.setAttribute('aria-pressed', on);
      musicButton.classList.toggle('btn-green', on);
      musicButton.classList.toggle('btn-grey', !on);
      SFX.tap();
    };
    $('stVib').onclick = () => { s.settings.vib = !s.settings.vib; State.save(); closeModal(); settings(); };
    $('stLang').onclick = () => { switchLang(); closeModal(); settings(); };
    $('stAbout').onclick = () => { closeModal(); modal(`<img class="big-ic" src="assets/icon-192.png" style="border-radius:24px"><p style="white-space:pre-line">${t('aboutText')}</p><p class="muted" style="color:var(--ink2)">${t('version')} ${fmt(1)}.${fmt(9)}.${fmt(0)}</p>`, { title: t('gameTitle') }); };
    $('stHow').onclick = () => { closeModal(); howTo(); };
    $('stPriv').onclick = () => { window.open(`../privacy.html?lang=${LANG}`, '_blank', 'noopener'); };
    if (DEV_TOOLS) $('stDev').onclick = () => { closeModal(); devTools(); };
    $('stReset').onclick = async () => {
      closeModal();
      const ok = await confirm(t('resetConfirm'));
      if (ok) { State.reset(); location.reload(); }
    };
  }
  /* ---------- test tools (DEV_TOOLS builds only) ---------- */
  function applyTask(tk) {
    const s = S();
    if (tk.gen) { Board.addGenerator(tk.gen); const c = GENS[tk.gen].chain; if (!s.chains.includes(c)) s.chains.push(c); }
    if (tk.chain && !s.chains.includes(tk.chain)) s.chains.push(tk.chain);
    if (tk.upgrade) Board.upgradeGenerator(tk.upgrade);
    if (tk.customer && !s.customers.includes(tk.customer)) s.customers.push(tk.customer);
    if (tk.spot && SPOTS[tk.spot] && SPOTS[tk.spot].deco && s.chosen[tk.spot] === undefined) s.chosen[tk.spot] = 0;
  }
  function finishChapterData(ci) {
    const s = S(), ch = CHAPTERS[ci];
    ch.tasks.forEach(applyTask);
    const pg = RECIPE_PAGES.find(p => p.ch === ch.id); if (pg && !s.pages.includes(pg.id)) s.pages.push(pg.id);
  }
  function devAfter(msg) {
    const s = S(); s.tut = Math.max(s.tut, 6); s.introDone = true;
    State.save(true); Board.renderAll(); Orders.ensure(); Orders.render(); refresh(); updateDots();
    if (view === 'place') Place.render(); FX.toast(msg); SFX.star();
  }
  function jumpTo(ci) {
    const s = S();
    for (let k = 0; k < ci; k++) finishChapterData(k);
    for (let k = 0; k < s.taskIdx && s.chapter === ci; k++) applyTask(CHAPTERS[ci].tasks[k]);
    s.chapter = ci; s.taskIdx = 0; s.chapterDone = false; s.mapSeen = Math.max(s.mapSeen || 0, ci);
    Place.visit(null);
  }
  function devTools() {
    const s = S();
    const chBtns = CHAPTERS.map((c, i) => `<button class="btn btn-sm btn-teal" data-ch="${i}">${fmt(i + 1)}</button>`).join(' ');
    modal(`<p class="muted" style="color:var(--ink2)">نسخة اختبار فقط — Test build only</p>
      <div class="set-row"><span>+٥٠٠ نجمة · ٥٠٠٠ قرش · ٢٠٠ زيتون · طاقة ٩٩٩</span><button class="btn btn-sm btn-green toggle" id="dvRich">+</button></div>
      <div class="set-row"><span>خلّص الفصل الحالي فورًا</span><button class="btn btn-sm btn-green toggle" id="dvFinish">✓</button></div>
      <div class="set-row"><span>خلّص المهمة الحالية بس</span><button class="btn btn-sm btn-green toggle" id="dvTask">✓</button></div>
      <div class="set-row"><span>اقفز لبداية فصل</span><span class="row" style="gap:6px;margin:0">${chBtns}</span></div>
      <div class="set-row"><span>افتح كل الفصول (كلها مخلّصة)</span><button class="btn btn-sm btn-green toggle" id="dvAll">✓</button></div>
      <div class="set-row"><span>افتح كل السلاسل والدفتر</span><button class="btn btn-sm btn-green toggle" id="dvChains">✓</button></div>
      <div class="set-row"><span>+٥ مستويات</span><button class="btn btn-sm btn-green toggle" id="dvLvl">+</button></div>
      <div class="set-row"><span>منخفض بعد ١٠ ثواني</span><span class="row" style="gap:6px;margin:0"><button class="btn btn-sm btn-teal" data-wx="light">خفيف</button><button class="btn btn-sm btn-teal" data-wx="normal">عادي</button><button class="btn btn-sm btn-teal" data-wx="strong">قوي</button><button class="btn btn-sm btn-teal" data-wx="wind">ريح</button></span></div>
      <div class="set-row"><span>عبّي برميل المطر (بيطلع بعد شوي)</span><button class="btn btn-sm btn-green toggle" id="dvBarrel">✓</button></div>
      <div class="set-row"><span>+٣ شوادر و+٢ أكياس رمل</span><button class="btn btn-sm btn-green toggle" id="dvCover">+</button></div>`, { title: 'أدوات الاختبار' });
    document.querySelectorAll('[data-wx]').forEach(b => b.onclick = () => { closeModal(); show('board'); Weather.devStorm(b.dataset.wx); });
    $('dvBarrel').onclick = () => { Weather.devBarrel(); devAfter('✓'); };
    $('dvCover').onclick = () => { s.inv = s.inv || { tarp: 0, sand: 0 }; s.inv.tarp += 3; s.inv.sand += 2; devAfter('+'); };
    $('dvRich').onclick = () => { s.stars += 500; s.coins += 5000; s.olives += 200; s.energy = 999; devAfter('+'); };
    $('dvTask').onclick = () => { const ch = CHAPTERS[s.chapter], tk = ch.tasks[s.taskIdx]; if (!tk || s.chapterDone) return FX.toast(t('chapterDone')); applyTask(tk); s.taskIdx++; if (s.taskIdx >= ch.tasks.length) { finishChapterData(s.chapter); if (s.chapter + 1 < CHAPTERS.length) { s.chapter++; s.taskIdx = 0; } else s.chapterDone = true; } devAfter('✓'); };
    $('dvFinish').onclick = () => { finishChapterData(s.chapter); if (s.chapter + 1 < CHAPTERS.length) { s.chapter++; s.taskIdx = 0; s.chapterDone = false; } else { s.taskIdx = CHAPTERS[s.chapter].tasks.length; s.chapterDone = true; } closeModal(); devAfter(tr(CHAPTERS[s.chapter].title)); };
    document.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { jumpTo(+b.dataset.ch); closeModal(); devAfter(tr(CHAPTERS[s.chapter].title)); });
    $('dvAll').onclick = () => { CHAPTERS.forEach((c, i) => finishChapterData(i)); s.chapter = CHAPTERS.length - 1; s.taskIdx = CHAPTERS[s.chapter].tasks.length; s.chapterDone = true; s.mapSeen = s.chapter; closeModal(); devAfter('✓'); };
    $('dvChains').onclick = () => { CHAIN_ORDER.forEach(c => { if (!s.chains.includes(c)) s.chains.push(c); s.discovered[c] = [1, 2, 3, 4, 5, 6, 7]; }); RECIPE_PAGES.forEach(p => { if (!s.pages.includes(p.id)) s.pages.push(p.id); }); Object.keys(GENS).forEach(g => Board.addGenerator(g, 2)); devAfter('✓'); };
    $('dvLvl').onclick = () => { s.lvl += 5; s.xp = 0; devAfter(`${t('level')} ${fmt(s.lvl)}`); };
  }
  function howTo() {
    const rows = [['h1', 'assets/items/gen_flour_1.webp'], ['h2', 'assets/items/bread_3.webp'], ['h3', 'assets/chars/yousef_happy.webp'], ['h4', 'assets/place/spot_oven_after.webp'], ['h5', 'assets/icons/icon_energy.webp']]
      .map(([k, img]) => `<div class="howto"><img src="${img}" alt=""><div><b>${t(k + 't')}</b>${t(k)}</div></div>`).join('');
    return modal(rows, { title: t('howto') });
  }
  async function topItem(it) {
    const s = S(); s.olives += 2; State.save(); SFX.levelup();
    const p = modal(`<img class="big-ic" src="${Board.itemImg(it)}" alt=""><h2>${Board.itemName(it)}</h2><p>${t('topItemMsg')}</p>
      <div class="rewards"><div><img src="assets/icons/icon_olive.webp">+${fmt(2)}</div></div><div class="row"><button class="btn btn-green" id="tiOk">${t('collect')}</button></div>`, { title: t('topItem'), noClose: true });
    $('tiOk').onclick = () => closeModal(true); await p; refresh();
  }
  function confirm(msg) {
    const p = modal(`<p>${msg}</p><div class="row"><button class="btn btn-orange" id="cfY">${t('yes')}</button><button class="btn btn-grey" id="cfN">${t('no')}</button></div>`, { noClose: true });
    $('cfY').onclick = () => closeModal(true); $('cfN').onclick = () => closeModal(false);
    return p;
  }
  function switchLang() {
    setLang(LANG === 'ar' ? 'en' : 'ar'); S().lang = LANG; State.save(); applyTexts(); refresh();
    Orders.render(); Board.renderAll(); info(null); if (view === 'place') Place.render();
  }
  function applyTexts() {
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    document.title = t('gameTitle');
    const pb = $('btnPlay'); if (pb) pb.textContent = S().introDone ? t('continue') : t('play');
    document.querySelectorAll('.lang-badge').forEach(e => e.textContent = LANG === 'ar' ? 'EN' : 'ع');
  }

  /* ---------- order info ---------- */
  function orderInfo(o) {
    const html = `<img class="big-ic" style="object-fit:cover;object-position:top;border-radius:50%;background:var(--cream)" src="${charImg(o.cust, 'neutral')}" alt="">
      <h2>${tr(CHARS[o.cust].name)}</h2>
      <div class="rewards">${o.needs.map(n => `<div><img src="assets/items/${n.c}_${n.l}.webp" style="width:56px;height:56px">${tr({ ar: CHAINS[n.c].names.ar[n.l - 1], en: CHAINS[n.c].names.en[n.l - 1] })}</div>`).join('')}</div>
      <div class="rewards"><div><img src="assets/icons/icon_coin.webp">${fmt(o.coins)}</div><div><img src="assets/icons/icon_star.webp">${fmt(o.stars)}</div><div><img src="assets/icons/icon_xp.webp">${fmt(o.xp)}</div></div>`;
    modal(html, { title: t('orders') });
  }

  /* ---------- deco choice, unlocks, pages ---------- */
  function chooseDeco(list) {
    const p = modal(`<p>${t('choose')}</p><div class="choices">${list.map((d, k) => `<button class="choice" data-k="${k}"><img src="assets/place/${d}.webp" alt=""></button>`).join('')}</div>`, { title: t('choose'), noClose: true });
    document.querySelectorAll('.choice').forEach(b => b.onclick = () => { SFX.tap(); closeModal(+b.dataset.k); });
    return p.then(v => v || 0);
  }
  function unlockPopup(key, img, name, round) {
    SFX.star();
    const p = modal(`<img class="big-ic" src="${img}" style="${round ? 'object-fit:cover;object-position:top;border-radius:50%;background:var(--cream)' : ''}" alt=""><h2>${name}</h2><div class="row"><button class="btn btn-green" id="unOk">${t('ok')}</button></div>`, { title: t(key), noClose: true });
    $('unOk').onclick = () => closeModal(true);
    return p;
  }
  function pagePopup(page) {
    SFX.page();
    const p = modal(`<div class="page"><h3>${tr(page.title)}</h3><p>${tr(page.text)}</p></div><div class="row"><button class="btn btn-green" id="pgOk">${t('ok')}</button></div>`, { title: t('newPage'), noClose: true });
    $('pgOk').onclick = () => closeModal(true);
    return p;
  }
  function chapterIntro() {
    const ch = CHAPTERS[S().chapter];
    const p = modal(`<img class="big-ic" src="assets/icons/icon_book.webp" alt=""><h2>${tr(ch.title)}</h2><div class="row"><button class="btn btn-green" id="chOk">${t('ok')}</button></div>`, { noClose: true });
    $('chOk').onclick = () => closeModal(true); SFX.levelup();
    return p.then(r => ch.intro ? dialogue(ch.intro).then(() => r) : r);
  }

  /* ---------- dialogue ---------- */
  function typeText(el, text, done) {
    el.textContent = ''; let k = 0; const step = () => { k += 2; el.textContent = text.slice(0, k); if (k < text.length) el._tt = setTimeout(step, 22); else if (done) done(); };
    clearTimeout(el._tt); step();
    return () => { clearTimeout(el._tt); el.textContent = text; };
  }
  function dialogue(lines) {
    return new Promise(res => {
      const ov = $('dialog'); ov.classList.add('active'); let k = 0, finish = null, typing = false;
      const next = () => {
        if (typing && finish) { finish(); typing = false; return; }
        if (k >= lines.length) { ov.classList.remove('active'); ov.onclick = null; res(); return; }
        const L = lines[k++];
        const img = $('dlgImg');
        if (L.s === 'n') { img.style.display = 'none'; $('dlgName').textContent = ''; $('dlgName').style.visibility = 'hidden'; }
        else { img.style.display = ''; img.src = charImg(L.s, L.m); img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; $('dlgName').style.visibility = ''; $('dlgName').textContent = tr(CHARS[L.s].name); }
        typing = true; finish = typeText($('dlgText'), LANG === 'ar' ? L.ar : L.en, () => { typing = false; });
        SFX.tap();
      };
      ov.onclick = next; next();
    });
  }
  function story(panels) {
    return new Promise(res => {
      const ov = $('story'); ov.classList.add('active'); let pi = 0, li = 0, finish = null, typing = false;
      const end = () => { ov.classList.remove('active'); ov.onclick = null; $('storySkip').onclick = null; res(); };
      const next = () => {
        if (typing && finish) { finish(); typing = false; return; }
        if (pi >= panels.length) { end(); return; }
        const P = panels[pi];
        if (li === 0) { const im = $('storyImg'); im.style.backgroundImage = `url(${P.img})`; im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; SFX.page(); }
        const L = P.lines[li];
        $('storyName').textContent = L.s === 'n' ? '' : tr(CHARS[L.s].name);
        typing = true; finish = typeText($('storyText'), LANG === 'ar' ? L.ar : L.en, () => { typing = false; });
        li++; if (li >= P.lines.length) { li = 0; pi++; }
      };
      ov.onclick = next; $('storySkip').onclick = e => { e.stopPropagation(); end(); };
      next();
    });
  }

  return { howTo, topItem, modalRaw: modal, refresh, updateDots, show, nav, info, noEnergy, levelUp, shop, storage, book, settings, orderInfo, chooseDeco, unlockPopup, pagePopup, chapterIntro, dialogue, story, applyTexts, switchLang, closeModal, modalOpen, confirm, dailyGift, get view() { return view; } };
})();
