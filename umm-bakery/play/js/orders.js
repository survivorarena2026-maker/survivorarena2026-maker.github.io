'use strict';
const Orders = (() => {
  const S = () => State.s;
  let wrap;
  function init() { wrap = document.getElementById('orders'); ensure(); render(); }

  function pickCustomer() {
    const busy = new Set(S().orders.map(o => o.cust));
    const pool = S().customers.filter(c => !busy.has(c));
    const list = pool.length ? pool : S().customers;
    // newest customers appear a bit more often
    const w = list.map((c, i) => 1 + i * .25); let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[0];
  }
  function make(forced) {
    const s = S();
    const o = { id: ++s.orderSeq, cust: forced ? forced.cust : pickCustomer(), needs: [] };
    if (forced) o.needs = forced.needs;
    else {
      const maxL = Math.min(7, 3 + Math.floor(s.lvl / 2)), minL = Math.min(4, 2 + Math.floor(s.lvl / 3));
      const chains = s.chains.slice();
      const n = (s.lvl >= 2 && Math.random() < .38) ? 2 : 1;
      const taken = new Set(); s.orders.forEach(x => x.needs.forEach(nd => taken.add(nd.c + nd.l)));
      for (let k = 0; k < n; k++) {
        let c, l, tries = 0;
        do {
          c = chains[Math.floor(Math.random() * chains.length)];
          l = Math.max(2, Math.min(7, minL + Math.floor(Math.pow(Math.random(), 1.3) * (maxL - minL + 1))));
        } while (taken.has(c + l) && ++tries < 12);
        taken.add(c + l); o.needs.push({ c, l });
      }
    }
    const val = o.needs.reduce((a, x) => a + Math.round(Math.pow(1.62, x.l - 1)), 0);
    o.coins = val * 2 + 3;
    o.xp = o.needs.reduce((a, x) => a + x.l, 0) + 1;
    const top = Math.max(...o.needs.map(x => x.l));
    o.stars = Math.min(3, 1 + (o.needs.length > 1 && top >= 4 ? 1 : 0) + (top >= 6 ? 1 : 0));
    return o;
  }
  function ensure() {
    const s = S();
    if (s.ordersDone === 0 && !s.orders.length) { s.orders.push(make({ cust: 'yousef', needs: [{ c: 'bread', l: 3 }] })); }
    if (s.ordersDone === 0) return State.save();
    const slots = s.lvl >= 5 ? 4 : 3;
    while (s.orders.length < slots) s.orders.push(make());
    State.save();
  }
  /* availability: how many of each (c,l) on the board */
  function counts() {
    const m = {}; S().board.forEach(it => { if (it && it.k === 'i' && !it.w) { const k = it.c + it.l; m[k] = (m[k] || 0) + 1; } }); return m;
  }
  function status(o, cnt) {
    const used = {}; const have = o.needs.map(n => { const k = n.c + n.l; used[k] = (used[k] || 0) + 1; return (cnt[k] || 0) >= used[k]; });
    return { have, ready: have.every(Boolean) };
  }
  function isWanted(it) { return S().orders.some(o => o.needs.some(n => n.c === it.c && n.l === it.l)); }
  function render() {
    if (!wrap) return;
    const cnt = counts(); wrap.innerHTML = '';
    S().orders.forEach(o => {
      const st = status(o, cnt);
      if (st.ready) o.needs.forEach(n => { cnt[n.c + n.l]--; }); // items reserved for this order
      const d = document.createElement('div'); d.className = 'order' + (st.ready ? ' ready' : ''); d.dataset.id = o.id;
      const needs = o.needs.map((n, k) => `<div class="need${st.have[k] ? ' have' : ''}"><img src="assets/items/${n.c}_${n.l}.webp" alt=""></div>`).join('');
      d.innerHTML = `<img class="cust" src="${charImg(o.cust, st.ready ? 'happy' : 'neutral')}" alt="">
        <div class="needs">${needs}</div>
        <div class="rew"><span><img src="assets/icons/icon_coin.webp" alt="">${fmt(o.coins)}</span><span><img src="assets/icons/icon_star.webp" alt="">${fmt(o.stars)}</span></div>
        ${st.ready ? `<button class="btn btn-green go">${t('deliver')}</button>` : ''}`;
      if (st.ready) d.querySelector('.go').addEventListener('click', ev => { ev.stopPropagation(); deliver(o.id); });
      d.addEventListener('click', () => { SFX.tap(); point(o); });
      wrap.appendChild(d);
    });
  }
  function point(o) {
    const B = S().board, idx = [];
    o.needs.forEach(n => { for (let i = 0; i < CELLS; i++) { const it = B[i]; if (it && it.k === 'i' && it.c === n.c && it.l === n.l && !idx.includes(i)) { idx.push(i); break; } } });
    const n0 = o.needs[0], nm = tr({ ar: CHAINS[n0.c].names.ar[n0.l - 1], en: CHAINS[n0.c].names.en[n0.l - 1] });
    FX.toast(`${tr(CHARS[o.cust].name)}: ${t('wants')} ${o.needs.map(n => tr({ ar: CHAINS[n.c].names.ar[n.l - 1], en: CHAINS[n.c].names.en[n.l - 1] })).join(' + ')}` + (idx.length ? '' : ` — ${t('notOnBoard')}`));
    if (idx.length) Board.flash(idx);
    else { // show the generator for that chain
      const g = Board.find(it => it.k === 'g' && GENS[it.g].chain === n0.c); if (g >= 0) Board.flash([g]);
    }
  }
  function refreshMarks() { render(); Board.renderAll(); }
  function deliver(id) {
    const s = S(), o = s.orders.find(x => x.id === id); if (!o) return;
    const cnt = counts(); if (!status(o, cnt).ready) return;
    const card = wrap.querySelector(`.order[data-id="${id}"]`), cp = card ? FX.rel(card) : { x: 200, y: 150 };
    // remove items from the board (fly them into the order card)
    o.needs.forEach(n => {
      let pick = -1;
      for (let i = 0; i < CELLS; i++) { const it = s.board[i]; if (it && it.k === 'i' && !it.w && it.c === n.c && it.l === n.l && i !== Board.sel) { pick = i; break; } }
      if (pick < 0) pick = Board.find(it => it.k === 'i' && it.c === n.c && it.l === n.l);
      if (pick >= 0) { const p = FX.rel(Board.cellEl(pick)); s.board[pick] = null; Board.renderCell(pick); FX.burst(p.x, p.y, 60); }
    });
    Board.deselect();
    s.coins += o.coins; s.stars += o.stars; s.ordersDone++;
    const ups = State.addXp(o.xp);
    s.orders = s.orders.filter(x => x.id !== id);
    SFX.deliver(); Native.vibrate(20);
    FX.fly('assets/icons/icon_coin.webp', cp, document.getElementById('pillCoins'), 5, () => UI.refresh());
    setTimeout(() => { SFX.star(); FX.fly('assets/icons/icon_star.webp', cp, document.getElementById('pillStars'), o.stars + 1, () => UI.refresh()); }, 250);
    FX.floatText(cp.x, cp.y + 30, '+' + fmt(o.xp) + ' XP', '#ffd36a');
    const th = THANKS[Math.floor(Math.random() * THANKS.length)]; FX.floatText(cp.x, cp.y - 20, tr(th));
    Quests.track('deliver');
    State.save(); render(); Board.renderAll();
    setTimeout(() => { ensure(); render(); Board.renderAll(); UI.updateDots(); if (ups) UI.levelUp(ups); }, 900);
    Tut.event('deliver');
  }
  return { init, render, refreshMarks, isWanted, deliver, ensure };
})();
