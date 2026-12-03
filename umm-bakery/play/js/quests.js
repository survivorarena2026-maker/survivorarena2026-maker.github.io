'use strict';
/* Daily tasks: three small goals per day, a reward each, and a bonus for finishing all three. */
const Quests = (() => {
  const S = () => State.s;
  const today = () => new Date().toISOString().slice(0, 10);
  const TYPES = {
    spawn: { key: 'qSpawn', n: l => 25 + Math.min(25, l * 3) },
    merge: { key: 'qMerge', n: l => 15 + Math.min(20, l * 2) },
    deliver: { key: 'qDeliver', n: l => 3 + Math.min(3, Math.floor(l / 3)) },
    sell: { key: 'qSell', n: () => 4 },
    make5: { key: 'qMake5', n: () => 1 },
    rubble: { key: 'qRubble', n: () => 3 },
  };
  function ensure() {
    const s = S();
    if (s.quests && s.quests.day === today()) return;
    let pool = Object.keys(TYPES);
    if (!s.board.some(x => x && x.k === 'x')) pool = pool.filter(k => k !== 'rubble');
    const pick = [];
    // always one "spawn/merge" style task and one "deliver" task
    pick.push(Math.random() < .5 ? 'spawn' : 'merge'); pick.push('deliver');
    const rest = pool.filter(k => !pick.includes(k)); pick.push(rest[Math.floor(Math.random() * rest.length)]);
    s.quests = { day: today(), bonus: false, list: pick.map(type => ({ type, target: TYPES[type].n(s.lvl), prog: 0, claimed: false })) };
    State.save();
  }
  function track(type, n = 1) {
    const s = S(); if (!s.quests || s.tut < 6) return; ensure();
    let changed = false;
    s.quests.list.forEach(q => { if (q.type === type && q.prog < q.target) { q.prog = Math.min(q.target, q.prog + n); changed = true; } });
    if (changed) { State.save(); updateDot(); }
  }
  const claimable = () => { const s = S(); if (!s.quests) return false; return s.quests.list.some(q => q.prog >= q.target && !q.claimed) || (!s.quests.bonus && s.quests.list.every(q => q.claimed)); };
  function updateDot() { const d = document.getElementById('dotQuest'); if (d) d.classList.toggle('on', claimable()); }
  const reward = () => ({ coins: 25 + S().lvl * 5, energy: 15 });
  function label(q) { return t(TYPES[q.type].key).replace('{n}', fmt(q.target)); }
  function open() {
    ensure(); const s = S(), r = reward();
    const rows = s.quests.list.map((q, k) => {
      const pct = Math.round(q.prog / q.target * 100), done = q.prog >= q.target;
      return `<div class="quest ${q.claimed ? 'claimed' : ''}"><div class="q-t"><b>${label(q)}</b>
        <div class="qbar"><div class="qfill" style="width:${pct}%"></div><span>${fmt(q.prog)}/${fmt(q.target)}</span></div>
        <small><img src="assets/icons/icon_coin.webp" alt="">${fmt(r.coins)} <img src="assets/icons/icon_energy.webp" alt="">${fmt(r.energy)}</small></div>
        <button class="btn btn-sm ${q.claimed ? 'btn-grey' : done ? 'btn-green' : 'btn-grey'}" data-k="${k}" ${q.claimed || !done ? 'disabled' : ''}>${q.claimed ? t('claimed') : t('claim')}</button></div>`;
    }).join('');
    const allDone = s.quests.list.every(q => q.claimed);
    const bonus = `<div class="quest bonus ${s.quests.bonus ? 'claimed' : ''}"><img class="q-ic" src="assets/icons/${s.quests.bonus ? 'icon_chest_open' : 'icon_chest_closed'}.webp" alt=""><div class="q-t"><b>${t('allQuestsBonus')}</b>
      <small><img src="assets/icons/icon_olive.webp" alt="">${fmt(3)} <img src="assets/icons/icon_energy.webp" alt="">${fmt(30)}</small></div>
      <button class="btn btn-sm ${allDone && !s.quests.bonus ? 'btn-orange' : 'btn-grey'}" id="qBonus" ${allDone && !s.quests.bonus ? '' : 'disabled'}>${s.quests.bonus ? t('claimed') : t('claim')}</button></div>`;
    UI.modalRaw(`<p class="q-desc">${t('questsDesc')}</p>${rows}${bonus}`, { title: t('quests') });
    document.querySelectorAll('.quest [data-k]').forEach(b => b.onclick = () => {
      const q = s.quests.list[+b.dataset.k]; if (q.claimed || q.prog < q.target) return;
      q.claimed = true; s.coins += r.coins; State.addEnergy(r.energy); State.save();
      SFX.star(); FX.fly('assets/icons/icon_coin.webp', FX.rel(b), document.getElementById('pillCoins'), 4, () => UI.refresh());
      UI.closeModal(); open();
    });
    const qb = document.getElementById('qBonus');
    if (qb) qb.onclick = () => { if (s.quests.bonus || !allDone) return; s.quests.bonus = true; s.olives += 3; State.addEnergy(30); State.save(); SFX.levelup(); UI.refresh(); UI.closeModal(); open(); };
    updateDot();
  }
  return { ensure, track, open, updateDot };
})();
