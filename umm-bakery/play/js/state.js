'use strict';
const COLS = 7, ROWS = 9, CELLS = COLS * ROWS;
const ENERGY_MAX = 100, ENERGY_MS = 120000;
const SAVE_KEY = 'umm_bakery_save_v1';

const State = (() => {
  const idx = (r, c) => r * COLS + c;
  function freshBoard() {
    const b = new Array(CELLS).fill(null);
    // rubble on the lower rows and the corners (cleared by merging next to it)
    const locked = [];
    for (let r = 6; r < ROWS; r++) for (let c = 0; c < COLS; c++) locked.push(idx(r, c));
    [idx(0, 0), idx(0, 6), idx(5, 0), idx(5, 6), idx(1, 0), idx(1, 6)].forEach(i => locked.push(i));
    locked.forEach(i => { b[i] = { k: 'x' }; });
    b[idx(5, 3)] = null; b[idx(6, 3)] = { k: 'x' };
    b[idx(3, 3)] = { k: 'g', g: 'flour', l: 1 };
    b[idx(2, 2)] = { k: 'i', c: 'bread', l: 1 };
    b[idx(2, 4)] = { k: 'i', c: 'bread', l: 1 };
    b[idx(4, 2)] = { k: 'i', c: 'bread', l: 2 };
    return b;
  }
  function fresh(lang) {
    return {
      v: 1, lang, settings: { sound: true, music: true, vib: true },
      coins: 50, stars: 0, olives: 5, xp: 0, lvl: 1,
      energy: ENERGY_MAX, energyTs: Date.now(),
      board: freshBoard(), storage: [], storageSize: 4,
      orders: [], orderSeq: 0, ordersDone: 0,
      chapter: 0, taskIdx: 0, chosen: {}, chapterDone: false,
      customers: CUSTOMER_POOL_BASE.slice(), chains: ['bread'],
      discovered: { bread: [1, 2] }, pages: [],
      daily: '', introDone: false, tut: 0, seen: {},
    };
  }
  let s = null, saveTimer = 0;
  function load() {
    let lang = (navigator.language || 'ar').toLowerCase().startsWith('ar') ? 'ar' : 'en';
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const saved = JSON.parse(raw);
      if (saved?.v === 1 && Array.isArray(saved.board) && saved.board.length === CELLS) {
        const defaults = fresh(saved.lang || lang);
        const settings = { ...defaults.settings, music: saved.settings?.sound !== false, ...saved.settings };
        s = Object.assign(defaults, saved, { settings });
        if (s.chapter >= CHAPTERS.length) { s.chapter = CHAPTERS.length - 1; s.chapterDone = true; }
        if (s.chapterDone && s.chapter + 1 < CHAPTERS.length) {
          s.chapter++;
          s.taskIdx = 0;
          s.chapterDone = false;
          s.newChapterPending = true;
        }
        return s;
      }
    } catch (e) { console.warn('load', e); }
    s = fresh(lang); return s;
  }
  function save(now) {
    clearTimeout(saveTimer);
    const w = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { } };
    if (now) w(); else saveTimer = setTimeout(w, 400);
  }
  function reset() { const lang = s.lang; s = fresh(lang); save(true); return s; }

  /* energy regeneration */
  function tickEnergy() {
    if (s.energy >= ENERGY_MAX) { s.energyTs = Date.now(); return 0; }
    const now = Date.now(), gained = Math.floor((now - s.energyTs) / ENERGY_MS);
    if (gained > 0) { s.energy = Math.min(ENERGY_MAX, s.energy + gained); s.energyTs += gained * ENERGY_MS; if (s.energy >= ENERGY_MAX) s.energyTs = now; save(); }
    return s.energy >= ENERGY_MAX ? 0 : ENERGY_MS - (now - s.energyTs);
  }
  function addEnergy(n) { if (s.energy >= ENERGY_MAX) s.energyTs = Date.now(); s.energy = Math.max(0, s.energy + n); save(); }
  const xpNeed = l => 20 + l * 25;
  function addXp(n) {
    s.xp += n; let ups = 0;
    while (s.xp >= xpNeed(s.lvl)) { s.xp -= xpNeed(s.lvl); s.lvl++; ups++; }
    save(); return ups;
  }
  function discover(c, l) {
    s.discovered[c] = s.discovered[c] || [];
    if (!s.discovered[c].includes(l)) { s.discovered[c].push(l); save(); return true; }
    return false;
  }
  return { load, save, reset, tickEnergy, addEnergy, addXp, xpNeed, discover, idx, get s() { return s; } };
})();
