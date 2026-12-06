'use strict';
/* ---------- tutorial ---------- */
const Tut = (() => {
  const S = () => State.s;
  const hand = () => document.getElementById('tutHand'), tip = () => document.getElementById('tutTip');
  function target() {
    const s = S();
    switch (s.tut) {
      case 0: { const i = Board.find(it => it.k === 'g' && it.g === 'flour'); return i >= 0 ? { el: Board.cellEl(i), msg: 'tut1' } : null; }
      case 1: {
        const B = s.board; const pairs = {};
        for (let i = 0; i < CELLS; i++) { const it = B[i]; if (it && it.k === 'i') { const k = it.c + it.l; (pairs[k] = pairs[k] || []).push(i); } }
        const pr = Object.values(pairs).find(a => a.length >= 2);
        return pr ? { el: Board.cellEl(pr[0]), to: Board.cellEl(pr[1]), msg: 'tut2' } : { el: Board.cellEl(Board.find(it => it.k === 'g')), msg: 'tut1' };
      }
      case 2: { const b = document.querySelector('.order .go'); if (b) { s.tut = 3; return target(); } return { el: null, msg: 'tut3' }; }
      case 3: { const b = document.querySelector('.order .go'); return b ? { el: b, msg: 'tut4' } : { el: null, msg: 'tut3' }; }
      case 4: return { el: document.querySelector('[data-nav="place"]'), msg: 'tut5' };
      case 5: { const b = document.querySelector('#taskList .task .btn'); return { el: UI.view === 'place' ? b : document.querySelector('[data-nav="place"]'), msg: 'tut6' }; }
      default: return null;
    }
  }
  function update() {
    const s = S(), h = hand(), tp = tip();
    const gameOn = document.getElementById('game').classList.contains('active');
    const blocked = UI.modalOpen() || document.getElementById('dialog').classList.contains('active') || document.getElementById('story').classList.contains('active');
    if (s.tut >= 6 || !gameOn || blocked) { h.style.display = 'none'; tp.style.display = 'none'; return; }
    const tg = target(); if (!tg) { h.style.display = 'none'; tp.style.display = 'none'; return; }
    tp.innerHTML = `<img src="${charImg('umm', 'happy')}" alt="">${t(tg.msg)}`; tp.style.display = 'block';
    const onBoard = UI.view === 'board';
    tp.style.top = ''; tp.style.bottom = '';
    if (onBoard && s.tut <= 2) tp.style.bottom = 'calc(70px + var(--safe-b))'; else tp.style.top = 'calc(190px + var(--safe-t))';
    if (tg.el) {
      const p = FX.rel(tg.el); h.style.display = 'block'; h.style.left = p.x + 'px'; h.style.top = p.y + 'px';
      if (tg.to) { const q = FX.rel(tg.to); h.classList.add('drag'); h.style.setProperty('--dx', (q.x - p.x) + 'px'); h.style.setProperty('--dy', (q.y - p.y) + 'px'); }
      else h.classList.remove('drag');
    } else h.style.display = 'none';
  }
  function event(name, data) {
    const s = S(); const before = s.tut;
    if (s.tut === 0 && name === 'spawn') { const n = s.board.filter(it => it && it.k === 'i' && it.c === 'bread' && it.l === 1).length; if (n >= 2) s.tut = 1; }
    else if (s.tut === 1 && name === 'merge') s.tut = 2;
    else if ((s.tut === 2 || s.tut === 3) && name === 'deliver') s.tut = 4;
    else if (s.tut === 4 && name === 'nav-place') s.tut = 5;
    else if (s.tut === 5 && name === 'task') { s.tut = 6; Orders.ensure(); Orders.render(); Quests.ensure(); UI.howTo(); }
    if (s.tut !== before) State.save();
    setTimeout(update, 60);
  }
  return { update, event };
})();

/* ---------- boot ---------- */
(function boot() {
  const s = State.load();
  setLang(s.lang); SFX.set(s.settings.sound); Music.set(s.settings.music);
  UI.applyTexts();

  const assets = [];
  CHAIN_ORDER.forEach(c => { for (let l = 1; l <= 7; l++) assets.push(`assets/items/${c}_${l}.webp`); });
  Object.keys(GENS).forEach(g => assets.push(`assets/items/gen_${g}_1.webp`, `assets/items/gen_${g}_2.webp`));
  Object.keys(CHARS).forEach(id => CHARS[id].moods.forEach(m => assets.push(`assets/chars/${CHARS[id].file}_${m}.webp`)));
  ['bg_board', 'bg_menu'].forEach(b => assets.push(`assets/bg/${b}.webp`));
  CHAPTERS.forEach(c => assets.push(c.bg, `assets/map/map_place_${c.id}.webp`));
  ['map_bg', 'map_place_locked', 'map_pin', 'map_cloud'].forEach(m => assets.push(`assets/map/${m}.webp`));
  ['ui_btn_green', 'ui_btn_orange', 'ui_btn_teal', 'ui_btn_grey', 'ui_btn_round', 'ui_cell', 'ui_cell_glow', 'ui_cell_locked', 'ui_panel_large', 'ui_ribbon', 'ui_topbar', 'ui_bottombar', 'ui_tab_on', 'ui_tab_off'].forEach(u => assets.push(`assets/ui/${u}.webp`));
  ['icon_coin', 'icon_star', 'icon_energy', 'icon_olive', 'icon_check', 'icon_close', 'icon_xp'].forEach(i => assets.push(`assets/icons/${i}.webp`));
  ['icon_storm', 'wet_overlay', 'tarp_item', 'tarp_board', 'sandbags_item', 'sandbags_row', 'gutter_item', 'storage_box', 'storage_cabinet', 'storage_pantry', 'barrel_empty', 'barrel_full'].forEach(f => assets.push(`assets/storm/${f}.webp`));
  assets.push('assets/story/story_storm_ch1.webp');
  ['fx_burst', 'fx_sparkle', 'fx_smoke', 'fx_glow', 'fx_gold_dust'].forEach(f => assets.push(`assets/fx/${f}.webp`));
  /* Web build: wait only for what the first screen needs, load the rest in the background
     (slow connections otherwise sit on the loading screen for minutes). The app loads everything. */
  const isWeb = !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const curBg = (CHAPTERS[Math.min(s.chapter || 0, CHAPTERS.length - 1)] || {}).bg;
  const isLate = src => isWeb && (/^assets\/(chars|map|storm|story)\//.test(src) || (src.startsWith('assets/bg/') && src !== curBg && !/bg_(board|menu)\.webp$/.test(src)));
  const first = assets.filter(a => !isLate(a)), later = assets.filter(isLate);
  let done = 0; const fill = document.getElementById('loadFill');
  const step = () => { done++; fill.style.width = Math.round(done / first.length * 100) + '%'; };
  const loads = first.map(src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { step(); r(); }; i.src = src; }));
  const minTime = new Promise(r => setTimeout(r, 900));
  Promise.all([Promise.all(loads), minTime, Native.init()]).then(() => {
    start();
    let k = 0; const next = () => { if (k >= later.length) return; const i = new Image(); i.onload = i.onerror = next; i.src = later[k++]; };
    for (let n = 0; n < 4; n++) next();
  });

  function start() {
    showScreen('menu');
    document.getElementById('btnPlay').onclick = play;
    document.getElementById('btnMenuSettings').onclick = () => { SFX.unlock(); UI.settings(); };
    document.getElementById('btnMenuLang').onclick = () => { SFX.unlock(); UI.switchLang(); };
    document.querySelectorAll('.nav').forEach(b => b.addEventListener('click', () => UI.nav(b.dataset.nav)));
    document.getElementById('pillEnergy').onclick = () => { SFX.tap(); if (State.s.energy < ENERGY_MAX) UI.noEnergy(); else FX.toast(`${t('energy')}: ${fmt(State.s.energy)}/${fmt(ENERGY_MAX)}`); };
    document.getElementById('pillCoins').onclick = () => UI.shop();
    document.getElementById('pillOlives').onclick = () => UI.shop();
    document.getElementById('pillStars').onclick = () => UI.nav('place');
    document.getElementById('mapBtn').onclick = () => MapView.open();
    document.getElementById('mapClose').onclick = () => { SFX.tap(); UI.show('place'); };
    document.getElementById('questBtn').onclick = () => { SFX.tap(); Quests.open(); };
    document.getElementById('lvlBadge').onclick = () => FX.toast(`${t('level')} ${fmt(State.s.lvl)} · ${fmt(State.s.xp)}/${fmt(State.xpNeed(State.s.lvl))} XP`);
  }
  async function play() {
    SFX.unlock(); SFX.tap();
    const s = State.s;
    if (!s.introDone) { await UI.story(STORY.intro); s.introDone = true; State.save(); }
    showScreen('game');
    Board.init(); Orders.init(); Quests.ensure(); UI.refresh(); UI.info(null); UI.show('board');
    setInterval(() => { UI.refresh(); Weather.tick(); }, 1000);
    setInterval(() => Tut.update(), 700);
    Tut.update();
    if (s.newChapterPending) { delete s.newChapterPending; State.save(); setTimeout(async () => { UI.show('place'); Place.render(); await UI.chapterIntro(); Place.render(); }, 500); }
    else if (s.tut >= 6 && s.daily !== new Date().toISOString().slice(0, 10)) setTimeout(() => UI.dailyGift(), 600);
  }
  function showScreen(id) { document.querySelectorAll('.screen').forEach(e => e.classList.toggle('active', e.id === id)); }

  window.addEventListener('hwback', async () => {
    if (UI.modalOpen()) { UI.closeModal(null); return; }
    if (document.getElementById('game').classList.contains('active') && UI.view === 'place') { UI.show('board'); return; }
    if (await UI.confirm(t('exitConfirm'))) { State.save(true); Native.exitApp(); }
  });
  window.addEventListener('apppause', () => State.save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) State.save(true); });
  window.addEventListener('pagehide', () => State.save(true));
  window.addEventListener('resize', () => { Board.layout(); Tut.update(); });
})();
