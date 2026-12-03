'use strict';
/* المنخفض: weather events (rain storms + wind), protection (tarp, sandbags, gutter),
   wet items that dry over time or with olives, and the rain barrel that fills while away.
   Storms only happen while the game is open and in use — never while the player is away. */
const Weather = (() => {
  const S = () => State.s;
  const $ = id => document.getElementById(id);
  const MIN = 60000;
  const WARN = 2 * MIN, WARN_STRONG = 3 * MIN, WARN_TUT = MIN;
  const MIN_SESSION = 3 * MIN;            // never right after opening the game
  const DRY_COST = 5;                      // olives to dry the whole board
  const PRICES = { tarp: 40, sand: 80, gutter: 250 };
  const SAND_STORMS = 3;                   // a sandbag row protects for 3 storms
  const BARREL_MS = 8 * 60 * MIN;          // full after 8 hours
  const BARREL_EN = 15, BARREL_COINS = 20;
  const MAX_WET_LVL = 5;                   // level 6 and up never get wet
  const STORAGE_MAX = 14;

  let sessionMs = 0, last = 0, placing = null, barrelChecked = false, busy = false;

  // wet items per storm + drying time, by chapter (index 0 = chapter 1)
  function band(ch) { if (ch <= 0) return [2, 3, MIN]; if (ch <= 2) return [3, 5, 3 * MIN]; if (ch <= 5) return [5, 7, 5 * MIN]; return [6, 9, 7 * MIN]; }
  // chance of light / normal / strong, by chapter
  function odds(ch) { if (ch <= 2) return [.6, .4, 0]; if (ch <= 5) return [.3, .5, .2]; return [.2, .5, .3]; }
  const gap = () => (20 + Math.random() * 10) * MIN;   // play time between storms

  function w() {
    const s = S();
    if (!s.wx) s.wx = { play: 0, next: gap(), phase: 'idle', left: 0, kind: '', tutDone: false };
    if (!s.inv) s.inv = { tarp: 0, sand: 0 };
    if (!s.cover) s.cover = { tarps: [], rows: {} };
    if (s.barrelTs === undefined) s.barrelTs = Date.now();
    return s.wx;
  }
  const gameOn = () => $('game') && $('game').classList.contains('active') && !document.hidden;
  const blocked = () => UI.modalOpen() || $('dialog').classList.contains('active') || $('story').classList.contains('active');

  /* ---------- protection ---------- */
  function tarpAt(i) {
    const r = Math.floor(i / COLS), c = i % COLS;
    for (const a of S().cover.tarps) { const ar = Math.floor(a / COLS), ac = a % COLS; if (r >= ar && r <= ar + 1 && c >= ac && c <= ac + 1) return (r - ar) * 2 + (c - ac) + 1; }
    return 0; // 1..4 = quadrant
  }
  const sandRow = r => (S().cover.rows[r] || 0) > 0;
  function isProtected(i) { w(); return tarpAt(i) > 0 || sandRow(Math.floor(i / COLS)); }
  /* decoration for a board cell: tarp quadrant + sandbag strip */
  function coverHtml(i) {
    w(); let h = '';
    if (S().cover.tarps.includes(i)) h += '<div class="tarp-big"></div>';
    const r = Math.floor(i / COLS); if (sandRow(r)) h += `<div class="sand" style="background-position:${(i % COLS) / (COLS - 1) * 100}% 100%"></div>`;
    return h;
  }

  /* ---------- placing a tarp / sandbags ---------- */
  function startPlace(type) {
    w(); if ((S().inv[type] || 0) < 1) return;
    placing = { type }; UI.show('board'); banner(); FX.toast(t(type === 'tarp' ? 'wxPlaceTarp' : 'wxPlaceSand'));
  }
  function cancelPlace() { placing = null; banner(); }
  function place(i) {
    const s = S(), type = placing && placing.type; if (!type) return false;
    const r = Math.floor(i / COLS), c = i % COLS;
    if (type === 'tarp') {
      const a = State.idx(Math.min(r, ROWS - 2), Math.min(c, COLS - 2));
      if (!s.cover.tarps.includes(a)) s.cover.tarps.push(a);
    } else s.cover.rows[r] = SAND_STORMS;
    s.inv[type]--; placing = null;
    Board.renderAll(); SFX.build(); Native.vibrate(12); banner(); State.save();
    return true;
  }

  /* ---------- wet items ---------- */
  const isWet = it => !!(it && it.w);
  function dryLeft(it) { return Math.max(0, (it.w || 0) - Date.now()); }
  function dryTick() {
    const B = S().board, now = Date.now(); let ch = false;
    for (let i = 0; i < CELLS; i++) { const it = B[i]; if (it && it.w && it.w <= now) { delete it.w; Board.renderCell(i, true); ch = true; } }
    if (ch) { Orders.refreshMarks(); State.save(); }
    const sel = Board.sel; if (sel >= 0 && isWet(B[sel])) UI.info(B[sel], sel);
  }
  function dryAll() {
    const s = S();
    if (s.olives < DRY_COST) { SFX.error(); FX.toast(t('notEnough')); return; }
    s.olives -= DRY_COST;
    s.board.forEach((it, i) => { if (it && it.w) { delete it.w; Board.renderCell(i, true); } });
    SFX.star(); FX.toast(t('wxDried')); UI.refresh(); Orders.refreshMarks(); State.save();
    const sel = Board.sel; UI.info(sel >= 0 ? s.board[sel] : null, sel);
  }
  const wetCount = () => S().board.filter(isWet).length;

  /* ---------- the event ---------- */
  function pickKind(ch) {
    if (ch >= 2 && Math.random() < .25) return 'wind';
    const o = odds(ch), x = Math.random();
    return x < o[0] ? 'light' : x < o[0] + o[1] ? 'normal' : 'strong';
  }
  function begin(kind) {
    const x = w(); x.phase = 'warn'; x.kind = kind;
    x.left = kind === 'tutorial' ? WARN_TUT : kind === 'strong' ? WARN_STRONG : WARN;
    SFX.open(); Native.vibrate(20); banner(); State.save();
  }
  async function startTutorial() {
    const x = w(); busy = true; x.tutDone = true; State.save();
    await UI.story([{ img: 'assets/story/story_storm_ch1.webp', lines: STORY.wxTut1 }]);
    S().inv.tarp += 1; begin('tutorial'); busy = false;
    startPlace('tarp');
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function applyRain(kind) {
    const s = S(), B = s.board, now = Date.now();
    const [mn, mx, dry] = band(kind === 'tutorial' ? 0 : s.chapter);
    const mult = kind === 'light' ? .5 : kind === 'strong' ? 1.5 : 1;
    let n = Math.round((mn + Math.floor(Math.random() * (mx - mn + 1))) * mult) - (s.gutter ? 1 : 0);
    n = Math.max(kind === 'tutorial' ? 1 : 0, n);
    const cand = [];
    for (let i = 0; i < CELLS; i++) { const it = B[i]; if (it && it.k === 'i' && it.l <= MAX_WET_LVL && !it.w && !isProtected(i)) cand.push(i); }
    const hit = shuffle(cand).slice(0, n);
    hit.forEach(i => { B[i].w = now + dry * mult; Board.renderCell(i, true); });
    return hit.length;
  }
  function applyWind() {
    const B = S().board, cand = [];
    for (let i = 0; i < CELLS; i++) { const it = B[i]; if (it && it.k === 'i' && it.l <= MAX_WET_LVL && !it.w && !sandRow(Math.floor(i / COLS))) cand.push(i); }
    const n = 2 + Math.floor(Math.random() * 3); let moved = 0;
    shuffle(cand).slice(0, n).forEach(i => {
      const empty = []; for (let j = 0; j < CELLS; j++) if (!B[j]) empty.push(j);
      if (!empty.length) return;
      const j = empty[Math.floor(Math.random() * empty.length)];
      B[j] = B[i]; B[i] = null; Board.renderCell(i); Board.renderCell(j, true); moved++;
    });
    return moved;
  }
  function strike() {
    const s = S(), x = w(), kind = x.kind;
    let n;
    if (kind === 'wind') { $('boardWrap').classList.add('windy'); n = applyWind(); }
    else { $('boardWrap').classList.add('raining', 'r-' + (kind === 'tutorial' ? 'light' : kind)); n = applyRain(kind); }
    // tarps are used up by a rain storm; sandbag rows count down
    if (kind !== 'wind') s.cover.tarps = [];
    Object.keys(s.cover.rows).forEach(r => { s.cover.rows[r]--; if (s.cover.rows[r] <= 0) delete s.cover.rows[r]; });
    x.phase = 'idle'; x.kind = ''; x.play = 0; x.next = gap();
    Board.deselect(); Orders.refreshMarks(); State.save(); banner();
    Native.vibrate(30);
    setTimeout(() => {
      $('boardWrap').classList.remove('raining', 'windy', 'r-light', 'r-normal', 'r-strong');
      Board.renderAll();
      FX.toast(kind === 'wind' ? t('wxWindDone').replace('{n}', fmt(n)) : n ? t('wxRainDone').replace('{n}', fmt(n)) : t('wxSafe'));
      if (kind === 'tutorial') UI.dialogue(STORY.wxTut2);
    }, kind === 'wind' ? 2500 : 5000);
  }

  /* ---------- rain barrel (fills only with time, gives a gift on return) ---------- */
  async function barrel() {
    const s = S(); barrelChecked = true;
    const fill = Math.min(1, (Date.now() - s.barrelTs) / BARREL_MS);
    if (fill < .25) return;
    const en = Math.max(1, Math.round(BARREL_EN * fill)), co = Math.max(1, Math.round(BARREL_COINS * fill));
    await UI.modalRaw(`<img class="big-ic" src="assets/storm/${fill >= 1 ? 'barrel_full' : 'barrel_empty'}.webp" alt="">
      <p>${t('barrelMsg')}</p>
      <div class="rewards"><div><img src="assets/icons/icon_energy.webp">+${fmt(en)}</div><div><img src="assets/icons/icon_coin.webp">+${fmt(co)}</div></div>
      <div class="row"><button class="btn btn-green" id="brOk">${t('collect')}</button></div>`, { title: t('barrel'), noClose: true }).catch(() => { });
    s.barrelTs = Date.now(); s.coins += co; State.addEnergy(en); State.save(); UI.refresh();
  }
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#brOk')) { SFX.star(); UI.closeModal(true); } });

  /* ---------- banner above the board ---------- */
  function banner() {
    const b = $('wxBanner'); if (!b) return;
    const s = S(), x = w(); let html = '';
    if (placing) {
      html = `<img src="assets/storm/${placing.type === 'tarp' ? 'tarp_item' : 'sandbags_item'}.webp" alt=""><span class="wx-t">${t(placing.type === 'tarp' ? 'wxPlaceTarp' : 'wxPlaceSand')}</span>
        <button class="btn btn-sm btn-grey" id="wxCancel">${t('cancel')}</button>`;
    } else if (x.phase === 'warn') {
      const sec = Math.ceil(x.left / 1000), mm = Math.floor(sec / 60), ss = sec % 60;
      const title = x.kind === 'wind' ? t('wxWindComing') : x.kind === 'strong' ? t('wxStrongComing') : t('wxComing');
      html = `<img src="assets/storm/icon_storm.webp" alt=""><span class="wx-t"><b>${title}</b> <em>${fmt(mm)}:${ss < 10 ? fmt(0) : ''}${fmt(ss)}</em><small>${t(x.kind === 'wind' ? 'wxWindHint' : 'wxHint')}</small></span>
        <span class="wx-b">${s.inv.tarp > 0 && x.kind !== 'wind' ? `<button class="btn btn-sm btn-teal" id="wxTarp"><img src="assets/storm/tarp_item.webp" alt="">${fmt(s.inv.tarp)}</button>` : ''}${s.inv.sand > 0 ? `<button class="btn btn-sm btn-teal" id="wxSand"><img src="assets/storm/sandbags_item.webp" alt="">${fmt(s.inv.sand)}</button>` : ''}
        <button class="btn btn-sm btn-orange" id="wxShop">${t('shop')}</button></span>`;
    } else if (wetCount() > 0) {
      html = `<img src="assets/storm/icon_storm.webp" alt=""><span class="wx-t">${t('wxWetBar').replace('{n}', fmt(wetCount()))}</span>
        <button class="btn btn-sm btn-orange" id="wxDry">${fmt(DRY_COST)}<img src="assets/icons/icon_olive.webp" alt=""></button>`;
    }
    if (b._h === html) return;
    const was = b.classList.contains('on');
    b._h = html; b.innerHTML = html; b.classList.toggle('on', !!html);
    if (was !== !!html) Board.layout();
    const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
    on('wxCancel', () => { SFX.tap(); cancelPlace(); });
    on('wxTarp', () => { SFX.tap(); startPlace('tarp'); });
    on('wxSand', () => { SFX.tap(); startPlace('sand'); });
    on('wxShop', () => UI.shop());
    on('wxDry', () => dryAll());
  }

  /* ---------- main tick (every second, from main.js) ---------- */
  function tick() {
    const now = Date.now(), dt = last ? Math.min(5000, now - last) : 1000; last = now;
    const s = S(), x = w();
    if (!gameOn() || window.__noWeather) return; // __noWeather: set only by automated tests
    sessionMs += dt;
    dryTick();
    if (s.tut < 6 || busy) { banner(); return; }
    if (!barrelChecked && sessionMs > 2500 && !blocked()) { barrel(); return; }
    if (x.phase === 'warn') {
      if (x.kind === 'tutorial' && (placing || blocked())) { banner(); return; } // wait for the tarp
      x.left -= dt; if (x.left <= 0) strike(); else banner();
      if (Math.floor(x.left / 1000) % 10 === 0) State.save();
      return;
    }
    if (x.phase === 'rain') { x.phase = 'warn'; x.left = 0; return; } // old saves
    if (!x.tutDone) {
      if ((s.chapter > 0 || s.taskIdx >= 5) && UI.view === 'board' && !blocked() && !placing) startTutorial();
      banner(); return;
    }
    if (s.chapter < 1) { banner(); return; }
    x.play += dt;
    if (x.play >= x.next && sessionMs >= MIN_SESSION && UI.view === 'board' && !blocked() && !placing) begin(pickKind(s.chapter));
    banner();
  }

  /* ---------- shop rows + storage look ---------- */
  function shopHtml() {
    const s = S(); w();
    const row = (id, img, name, desc, price) => `<div class="shop-item"><img class="si" src="assets/storm/${img}.webp" alt=""><div class="si-t"><b>${t(name)}</b><small>${t(desc)}</small></div>
      <button class="btn btn-orange" id="${id}">${fmt(price)}<img src="assets/icons/icon_coin.webp" alt=""></button></div>`;
    return row('shTarp', 'tarp_item', 'tarp', 'tarpDesc', PRICES.tarp) + row('shSand', 'sandbags_item', 'sandbags', 'sandDesc', PRICES.sand)
      + (s.gutter ? '' : row('shGutter', 'gutter_item', 'gutter', 'gutterDesc', PRICES.gutter));
  }
  function bindShop(pay) {
    const s = S(), on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
    on('shTarp', () => { if (!pay('coins', PRICES.tarp)) return; s.inv.tarp++; State.save(); UI.closeModal(); startPlace('tarp'); });
    on('shSand', () => { if (!pay('coins', PRICES.sand)) return; s.inv.sand++; State.save(); UI.closeModal(); startPlace('sand'); });
    on('shGutter', () => { if (!pay('coins', PRICES.gutter)) return; s.gutter = true; State.save(); SFX.build(); UI.closeModal(); FX.toast(t('gutterDone')); });
  }
  function storageStage(size) { return size <= 6 ? 'storage_box' : size <= 10 ? 'storage_cabinet' : 'storage_pantry'; }

  /* ---------- test tools ---------- */
  function devStorm(kind) { const x = w(); x.tutDone = true; placing = null; begin(kind); x.left = 10000; banner(); }
  function devBarrel() { S().barrelTs = Date.now() - BARREL_MS; barrelChecked = false; State.save(); }

  return {
    tick, banner, coverHtml, isProtected, isWet, dryLeft, dryAll, place, startPlace, cancelPlace,
    shopHtml, bindShop, storageStage, devStorm, devBarrel, DRY_COST, STORAGE_MAX,
    get placing() { return placing; },
  };
})();
