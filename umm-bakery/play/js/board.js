'use strict';
const Board = (() => {
  let el, cells = [], sel = -1, drag = null;
  const S = () => State.s;
  const itemImg = it => it.k === 'g' ? `assets/items/gen_${it.g}_${it.l}.webp` : `assets/items/${it.c}_${it.l}.webp`;
  const itemName = it => it.k === 'g' ? tr({ ar: GENS[it.g].names.ar[it.l - 1], en: GENS[it.g].names.en[it.l - 1] })
    : tr({ ar: CHAINS[it.c].names.ar[it.l - 1], en: CHAINS[it.c].names.en[it.l - 1] });
  const sellPrice = it => Math.max(1, Math.round(Math.pow(1.62, it.l - 1)));

  function init() {
    el = document.getElementById('board');
    el.innerHTML = '';
    cells = [];
    for (let i = 0; i < CELLS; i++) {
      const c = document.createElement('div'); c.className = 'cell'; c.dataset.i = i; el.appendChild(c); cells.push(c);
    }
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', layout);
    renderAll(); layout();
  }
  function layout() {
    const wrap = document.getElementById('boardWrap'); if (!wrap) return;
    const w = wrap.clientWidth - 12 - 12 - 12, h = wrap.clientHeight - 12 - 16 - 4;
    if (w <= 0 || h <= 0) return;
    const cell = Math.floor(Math.min(w / COLS, h / ROWS));
    document.documentElement.style.setProperty('--cell', Math.max(30, Math.min(cell, 74)) + 'px');
  }
  function renderCell(i, fresh) {
    const it = S().board[i], c = cells[i];
    c.className = 'cell' + (it && it.k === 'x' ? ' locked' : '') + (i === sel ? ' sel' : '');
    c.innerHTML = Weather.coverHtml(i);
    if (!it || it.k === 'x') return;
    const d = document.createElement('div');
    d.className = 'it' + (it.k === 'g' ? ' gen' : '') + (fresh ? ' new' : '') + (it.k === 'i' && it.l >= MAX_LVL ? ' max' : '') + (it.w ? ' wet' : '');
    if (it.k === 'i') d.dataset.l = it.l;
    if (it.k === 'i' && !it.w && Orders.isWanted(it)) d.classList.add('orderable');
    d.innerHTML = `<img src="${itemImg(it)}" alt="">` + (it.w ? '<img class="wet-ov" src="assets/storm/wet_overlay.webp" alt="">' : '') + (it.k === 'g' ? '<span class="badge-gen"></span>' : `<span class="lv">${it.l}</span>`);
    c.appendChild(d);
  }
  function renderAll() { for (let i = 0; i < CELLS; i++) renderCell(i); }
  function cellAt(x, y) {
    const e = document.elementFromPoint(x, y); if (!e) return -1;
    const c = e.closest && e.closest('.cell'); return c ? +c.dataset.i : -1;
  }
  function select(i) {
    const old = sel; sel = i;
    if (old >= 0) renderCell(old);
    if (i >= 0) renderCell(i);
    UI.info(i >= 0 ? S().board[i] : null, i);
  }

  /* ---------- pointer ---------- */
  function onDown(e) {
    touch();
    const c = e.target.closest('.cell'); if (!c) return;
    const i = +c.dataset.i, it = S().board[i];
    SFX.unlock();
    if (Weather.placing) { Weather.place(i); return; }
    if (!it) { select(-1); return; }
    if (it.k === 'x') { SFX.error(); FX.toast(t('unlockRubble')); Native.vibrate(8); return; }
    if (it.w) { SFX.tap(); select(i); FX.toast(t('wxWetMsg')); return; }
    drag = { i, x: e.clientX, y: e.clientY, moved: false, ghost: null, pid: e.pointerId };
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 9) {
      drag.moved = true;
      const g = document.createElement('div'); g.className = 'drag-ghost';
      g.innerHTML = `<img src="${itemImg(S().board[drag.i])}" alt="">`;
      document.getElementById('app').appendChild(g); drag.ghost = g;
      const im = cells[drag.i].querySelector('.it'); if (im) im.style.opacity = '.25';
      select(drag.i); Tut.event('dragstart');
    }
    if (drag.moved) {
      e.preventDefault();
      const a = document.getElementById('app').getBoundingClientRect();
      drag.ghost.style.left = (e.clientX - a.left) + 'px'; drag.ghost.style.top = (e.clientY - a.top) + 'px';
      const ti = cellAt(e.clientX, e.clientY);
      if (drag.over !== ti) { if (drag.over >= 0 && cells[drag.over]) cells[drag.over].classList.remove('drop-ok'); drag.over = ti; if (ti >= 0 && ti !== drag.i && canMerge(drag.i, ti)) cells[ti].classList.add('drop-ok'); }
    }
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    if (d.over >= 0 && cells[d.over]) cells[d.over].classList.remove('drop-ok');
    if (!d.moved) { tap(d.i); return; }
    d.ghost.remove();
    const ti = cellAt(e.clientX, e.clientY);
    if (ti < 0 || ti === d.i) { renderCell(d.i); return; }
    dropOn(d.i, ti);
  }
  function canMerge(a, b) {
    const A = S().board[a], B = S().board[b];
    if (!A || !B || A.k !== B.k || A.w) return false;
    if (A.k === 'i') return A.c === B.c && A.l === B.l && A.l < MAX_LVL;
    if (A.k === 'g') return A.g === B.g && A.l === B.l && A.l < 2;
    return false;
  }
  function dropOn(a, b) {
    const B = S().board;
    if (B[b] && B[b].k === 'x') { SFX.error(); renderCell(a); return; }
    if (canMerge(a, b)) { merge(a, b); return; }
    if (B[b] && B[b].w) { SFX.error(); FX.toast(t('wxWetMsg')); renderCell(a); return; }
    // move / swap
    const tmp = B[b]; B[b] = B[a]; B[a] = tmp;
    SFX.drop(); renderCell(a); renderCell(b, true); select(b); State.save();
  }
  function merge(a, b) {
    const B = S().board, it = B[b], nl = it.l + 1;
    B[a] = null; B[b] = Object.assign({}, it, { l: nl }); delete B[b].w;
    renderCell(a); renderCell(b, true); select(b);
    const p = FX.rel(cells[b]); FX.burst(p.x, p.y, p.w * 1.8);
    SFX.merge(nl); Native.vibrate(14);
    if (B[b].k === 'i') {
      if (State.discover(it.c, nl)) { FX.floatText(p.x, p.y - p.h * .6, '✦ ' + itemName(B[b]), '#ffd36a'); if (nl === MAX_LVL) setTimeout(() => UI.topItem(B[b] || { k: 'i', c: it.c, l: nl }), 700); }
      if (nl >= 4) { const ups = State.addXp(nl >= 6 ? 2 : 1); if (ups) UI.levelUp(ups); } UI.refresh();
    }
    clearRubbleAround(b);
    Quests.track('merge'); if (B[b].k === 'i' && nl >= 5) Quests.track('make5');
    Orders.refreshMarks(); State.save(); Tut.event('merge', B[b]);
  }
  function clearRubbleAround(i) {
    const r = Math.floor(i / COLS), c = i % COLS, B = S().board;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const rr = r + dr, cc = c + dc; if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) return;
      const j = State.idx(rr, cc);
      if (B[j] && B[j].k === 'x') {
        B[j] = null; renderCell(j);
        const p = FX.rel(cells[j]); FX.puff(p.x, p.y, p.w * 1.6); SFX.rubble();
        S().coins += 2; FX.floatText(p.x, p.y, '+' + fmt(2)); UI.refresh(); Quests.track('rubble');
      }
    });
  }
  function emptyNear(i) {
    const r0 = Math.floor(i / COLS), c0 = i % COLS, B = S().board; let best = -1, bd = 1e9;
    for (let j = 0; j < CELLS; j++) {
      if (B[j]) continue; const r = Math.floor(j / COLS), c = j % COLS;
      const d = (r - r0) ** 2 + (c - c0) ** 2 + Math.random() * .1; if (d < bd) { bd = d; best = j; }
    }
    return best;
  }
  function tap(i) {
    const it = S().board[i];
    if (!it) return;
    if (it.k === 'g') { spawn(i); select(i); return; }
    SFX.tap(); select(i === sel ? -1 : i);
  }
  function spawn(i) {
    const g = S().board[i]; State.tickEnergy();
    if (S().energy < 1) { SFX.error(); UI.noEnergy(); return; }
    const j = emptyNear(i);
    if (j < 0) { SFX.error(); FX.toast(t('boardFull')); const im = cells[i].querySelector('.it'); if (im) { im.classList.remove('shake'); void im.offsetWidth; im.classList.add('shake'); } return; }
    const chain = GENS[g.g].chain;
    let l = 1; if (g.l >= 2 && Math.random() < .3) l = 2;
    S().board[j] = { k: 'i', c: chain, l };
    State.addEnergy(-1); State.discover(chain, l);
    const im = cells[i].querySelector('.it'); if (im) { im.classList.remove('shake'); void im.offsetWidth; im.classList.add('shake'); }
    // fly the new item from the generator to its cell
    const from = FX.rel(cells[i]), to = FX.rel(cells[j]);
    renderCell(j, true);
    const n = cells[j].querySelector('.it');
    if (n) n.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(.4)` }, { transform: `translate(${(from.x - to.x) / 2}px, ${(from.y - to.y) / 2 - 30}px) scale(.9)`, offset: .5 }, { transform: 'translate(0,0) scale(1)' }], { duration: 320, easing: 'ease-out' });
    SFX.spawn(); Native.vibrate(6);
    UI.refresh(); Orders.refreshMarks(); State.save(); Tut.event('spawn'); Quests.track('spawn');
  }
  function placeItem(it) {
    const B = S().board, center = State.idx(4, 3);
    const j = emptyNear(center); if (j < 0) return false;
    B[j] = it; renderCell(j, true); if (it.k === 'i') State.discover(it.c, it.l); State.save(); return j;
  }
  function addGenerator(g, l = 1) {
    const B = S().board;
    for (let i = 0; i < CELLS; i++) if (B[i] && B[i].k === 'g' && B[i].g === g) { if (l > B[i].l) { B[i].l = l; renderCell(i, true); } return i; }
    let j = emptyNear(State.idx(3, 3));
    if (j < 0) { // free space by moving the lowest item to storage or selling it
      let low = -1; for (let i = 0; i < CELLS; i++) if (B[i] && B[i].k === 'i' && (low < 0 || B[i].l < B[low].l)) low = i;
      if (low >= 0) { S().coins += sellPrice(B[low]); B[low] = null; j = low; }
    }
    if (j < 0) return -1;
    B[j] = { k: 'g', g, l }; renderCell(j, true); State.save(); return j;
  }
  function upgradeGenerator(g) { return addGenerator(g, 2); }
  function sell(i) {
    const it = S().board[i]; if (!it || it.k !== 'i' || it.w) return;
    const p = FX.rel(cells[i]), price = sellPrice(it);
    S().board[i] = null; renderCell(i); select(-1);
    S().coins += price; SFX.coin(); FX.fly('assets/icons/icon_coin.webp', p, document.getElementById('pillCoins'), Math.min(5, price), () => UI.refresh());
    FX.floatText(p.x, p.y, '+' + fmt(price)); Orders.refreshMarks(); State.save(); Quests.track('sell');
  }
  function store(i) {
    const it = S().board[i]; if (!it || it.k !== 'i' || it.w) return;
    if (S().storage.length >= S().storageSize) { SFX.error(); FX.toast(t('storageFull')); return; }
    const p = FX.rel(cells[i]);
    S().storage.push(it); S().board[i] = null; renderCell(i); select(-1);
    FX.fly(itemImg(it), p, document.querySelector('[data-nav="storage"]'), 1); SFX.drop(); Orders.refreshMarks(); State.save();
  }
  /* ---------- hints ---------- */
  let lastAct = Date.now();
  function touch() { lastAct = Date.now(); cells.forEach(c => c && c.classList.remove('hint')); }
  function flash(idxs, ms = 2200) { idxs.forEach(i => { const c = cells[i]; if (!c) return; c.classList.remove('hint'); void c.offsetWidth; c.classList.add('hint'); setTimeout(() => c.classList.remove('hint'), ms); }); }
  function findPair() {
    const B = S().board, seen = {};
    // prefer pairs whose merge result is wanted by an order
    let best = null;
    for (let i = 0; i < CELLS; i++) {
      const it = B[i]; if (!it || it.k === 'x' || it.w) continue;
      if (it.k === 'i' && it.l >= MAX_LVL) continue; if (it.k === 'g' && it.l >= 2) continue;
      const k = it.k + (it.c || it.g) + it.l;
      if (seen[k] !== undefined) {
        const pair = [seen[k], i];
        if (it.k === 'i' && Orders.isWanted({ c: it.c, l: it.l + 1 })) return pair;
        if (!best) best = pair;
      } else seen[k] = i;
    }
    return best;
  }
  function idleTick() {
    if (Date.now() - lastAct < 9000 || S().tut < 6 || UI.view !== 'board' || UI.modalOpen() || drag) return;
    const p = findPair(); if (p) { flash(p, 2600); lastAct = Date.now() - 3000; }
  }
  setInterval(idleTick, 1000);
  function hasEmpty() { return S().board.some(x => !x); }
  function cellEl(i) { return cells[i]; }
  function find(pred) { const B = S().board; for (let i = 0; i < CELLS; i++) if (B[i] && pred(B[i])) return i; return -1; }
  function deselect() { select(-1); }
  return { flash, touch, init, layout, renderAll, renderCell, itemImg, itemName, sellPrice, sell, store, placeItem, addGenerator, upgradeGenerator, hasEmpty, cellEl, find, deselect, get sel() { return sel; } };
})();
