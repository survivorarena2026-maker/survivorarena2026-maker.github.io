'use strict';
const Place = (() => {
  const S = () => State.s;
  let viewing = null;
  const chap = () => CHAPTERS[viewing !== null ? viewing : S().chapter];
  function visit(i) { viewing = (i === undefined ? null : i); }
  function spotTaskIndex(ch, spotId) { return ch.tasks.findIndex(tk => tk.spot === spotId); }
  function spotImg(spotId) {
    const sp = SPOTS[spotId], done = isSpotDone(spotId);
    if (sp.img) return done ? `assets/${sp.img}.webp` : null;
    if (sp.deco) { const k = S().chosen[spotId]; if (done) return `assets/place/${sp.deco[k || 0]}.webp`; return sp.before ? `assets/place/${sp.before}.webp` : null; }
    return `assets/place/${done ? sp.after : sp.before}.webp`;
  }
  function isSpotDone(spotId) { if (viewing !== null) return true; const ch = chap(), ti = spotTaskIndex(ch, spotId); return ti >= 0 && (S().taskIdx > ti || S().chapterDone); }
  function render() {
    const ch = chap();
    document.getElementById('placeBg').style.backgroundImage = `url(${ch.bg})`;
    layoutStage();
    const night = !!ch.night && (viewing !== null || S().taskIdx >= ch.tasks.length);
    document.getElementById('placeStage').classList.toggle('night', night);
    document.getElementById('placeNight').innerHTML = night ? '<img src="assets/place/c2_lanterns.webp" alt="">' : '';
    const box = document.getElementById('placeSpots'); box.innerHTML = '';
    const cur = viewing !== null ? null : ch.tasks[S().taskIdx];
    ch.spots.forEach(id => {
      const src = spotImg(id); if (!src) return;
      const sp = SPOTS[id], d = document.createElement('div');
      d.className = 'spot' + (sp.b ? ' bot' : '') + (isSpotDone(id) ? '' : ' pending') + (cur && cur.spot === id && !S().chapterDone ? ' next' : '');
      d.dataset.spot = id;
      Object.assign(d.style, { left: sp.x + '%', top: sp.y + '%', width: sp.w + '%' });
      d.innerHTML = `<img src="${src}" alt="">`;
      d.addEventListener('click', () => { if (cur && cur.spot === id) doTask(); });
      box.appendChild(d);
    });
    renderTasks();
    layoutStage();
  }
  function layoutStage() {
    const sc = document.getElementById('placeScene'), st = document.getElementById('placeStage');
    const W = sc.clientWidth, H = sc.clientHeight; if (!W || !H) return; // hidden: the observer lays it out when shown
    const w = Math.max(W, H * 2 / 3); st.style.width = w + 'px'; st.style.height = (w * 1.5) + 'px';
    // keep the build patches (≈25%–88% of the picture) visible above the task panel
    const h = w * 1.5, vis = H - 26;
    let top = Math.min(0, vis - h * 0.89); top = Math.max(top, H - h, -h * 0.2);
    st.style.left = ((W - w) / 2) + 'px'; st.style.top = top + 'px';
  }
  // Lay the stage out again whenever the scene box changes size (view shown, panel/viewport change).
  // Rule (same for every chapter): the stage keeps the 2:3 picture, fills the width, and shows the band of
  // build patches (22%–89% of the picture height) above the task panel; it never depends on how it was opened.
  if (window.ResizeObserver) new ResizeObserver(() => layoutStage()).observe(document.getElementById('placeScene'));
  window.addEventListener('resize', () => layoutStage());
  function renderTasks() {
    const ch = chap(), s = S();
    document.getElementById('chapterTitle').textContent = tr(ch.title);
    document.getElementById('chapterProg').textContent = `${fmt(Math.min(s.taskIdx, ch.tasks.length))}/${fmt(ch.tasks.length)}`;
    document.getElementById('chFill').style.width = (s.chapterDone ? 100 : Math.round(s.taskIdx / ch.tasks.length * 100)) + '%';
    const list = document.getElementById('taskList'); list.innerHTML = '';
    if (viewing !== null) {
      document.getElementById('chapterProg').textContent = t('visiting');
      document.getElementById('chFill').style.width = '100%';
      list.innerHTML = `<div class="chapter-end">${t('allDone')}</div>`;
      const b = document.createElement('button'); b.className = 'btn btn-green visit-back'; b.textContent = t('backToChapter');
      b.addEventListener('click', () => { SFX.tap(); viewing = null; render(); });
      list.appendChild(b); return;
    }
    if (s.chapterDone) {
      list.innerHTML = `<div class="chapter-end">${t('chapterDone')}<br>${t(s.chapter === CHAPTERS.length - 1 && CHAPTERS.length >= 10 ? 'storyDone' : 'comingSoon')}</div>`;
    }
    ch.tasks.forEach((tk, i) => {
      if (i > s.taskIdx + 2 && !s.chapterDone) return;
      const row = document.createElement('div');
      const done = i < s.taskIdx || s.chapterDone, current = i === s.taskIdx && !s.chapterDone;
      row.className = 'task' + (done ? ' done' : '');
      row.innerHTML = `<img class="tk-ic" src="assets/icons/${done ? 'icon_check' : current ? 'icon_star' : 'icon_lock'}.webp" alt=""><span class="tk-name">${tr(tk.name)}</span>`;
      if (current) {
        const b = document.createElement('button'); b.className = 'btn ' + (s.stars >= tk.cost ? 'btn-orange' : 'btn-grey');
        b.innerHTML = `${fmt(tk.cost)} <img src="assets/icons/icon_star.webp" alt="">`;
        b.addEventListener('click', doTask); row.appendChild(b);
      }
      list.appendChild(row);
    });
    const cur = list.querySelector('.task:not(.done) .btn'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function canDo() { const tk = CHAPTERS[S().chapter].tasks[S().taskIdx]; return !!tk && !S().chapterDone && S().stars >= tk.cost; }
  let busy = false;
  async function doTask() {
    if (busy || viewing !== null) return;
    const s = S(), ch = chap(), tk = ch.tasks[s.taskIdx];
    if (!tk || s.chapterDone) return;
    if (s.stars < tk.cost) { SFX.error(); FX.toast(t('needStars')); return; }
    busy = true;
    try {
      SFX.tap(); s.stars -= tk.cost; UI.refresh();
      const sp = tk.spot && SPOTS[tk.spot];
      if (sp && sp.deco) { s.chosen[tk.spot] = await UI.chooseDeco(sp.deco); }
      s.taskIdx++; State.save();
      if (tk.spot) {
        render();
        const el = document.querySelector(`.spot[data-spot="${tk.spot}"]`);
        if (el) { el.classList.add('reveal'); const p = FX.rel(el); FX.glowDust(p.x, p.y, p.w * 1.3); }
        SFX.build(); Native.vibrate(30);
        await wait(1200);
      } else if (ch.night && s.taskIdx >= ch.tasks.length) {
        render(); SFX.build(); const st = document.getElementById('placeStage'); const p = FX.rel(st); FX.glowDust(p.x, p.y - p.h * 0.25, p.w * 0.8);
        await wait(1800);
      } else { SFX.star(); }
      State.addXp(3);
      if (tk.after) await UI.dialogue(tk.after);
      if (tk.gen) { Board.addGenerator(tk.gen); if (!s.chains.includes(GENS[tk.gen].chain)) s.chains.push(GENS[tk.gen].chain); await UI.unlockPopup('newGen', `assets/items/gen_${tk.gen}_1.webp`, tr({ ar: GENS[tk.gen].names.ar[0], en: GENS[tk.gen].names.en[0] })); }
      if (tk.chain && !s.chains.includes(tk.chain)) s.chains.push(tk.chain);
      if (tk.upgrade) { Board.upgradeGenerator(tk.upgrade); await UI.unlockPopup('genUp', `assets/items/gen_${tk.upgrade}_2.webp`, tr({ ar: GENS[tk.upgrade].names.ar[1], en: GENS[tk.upgrade].names.en[1] })); }
      if (tk.customer && !s.customers.includes(tk.customer)) { s.customers.push(tk.customer); await UI.unlockPopup('newCustomer', charImg(tk.customer, 'happy'), tr(CHARS[tk.customer].name), true); }
      if (tk.end) {
        await UI.story([STORY[tk.end]]);
        const page = RECIPE_PAGES.find(p => p.ch === ch.id);
        if (page && !s.pages.includes(page.id)) { s.pages.push(page.id); await UI.pagePopup(page); }
        if (S().chapter + 1 < CHAPTERS.length) { s.chapter++; s.taskIdx = 0; State.save(); render(); await UI.chapterIntro(); render(); FX.toast(t('mapNew')); UI.updateDots(); }
        else { s.chapterDone = true; }
      }
      State.save(); UI.refresh(); render(); UI.updateDots(); Orders.render();
      Tut.event('task');
    } finally { busy = false; }
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  return { render, renderTasks, canDo, doTask, visit, get viewing() { return viewing; } };
})();
