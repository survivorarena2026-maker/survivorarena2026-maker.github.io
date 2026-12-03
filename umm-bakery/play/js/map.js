'use strict';
/* Neighbourhood map: every chapter is a place on one map. Finished places stay visitable. */
const MapView = (() => {
  const S = () => State.s;
  const shortTitle = ch => { const s = tr(ch.title); const k = s.indexOf(':'); return k >= 0 ? s.slice(k + 1).trim() : s; };
  function status(i) {
    const s = S();
    if (i >= CHAPTERS.length) return 'soon';
    if (i < s.chapter || (i === s.chapter && s.chapterDone)) return 'done';
    if (i === s.chapter) return 'current';
    return 'locked';
  }
  function hasNew() { const s = S(); return (s.mapSeen || 0) < s.chapter; }
  function render() {
    const s = S(), stage = document.getElementById('mapStage');
    const fresh = hasNew();
    stage.innerHTML = '';
    const sc = document.getElementById('mapScroll');
    if (sc.clientWidth) { const w = Math.max(sc.clientWidth, sc.clientHeight * 2 / 3); stage.style.width = w + 'px'; stage.style.height = (w * 1.5) + 'px'; }
    MAP_NODES.forEach((p, i) => {
      const st = status(i), d = document.createElement('div');
      d.className = 'mnode ' + st + (fresh && i === s.chapter ? ' fresh' : '');
      d.style.left = p.x + '%'; d.style.top = p.y + '%';
      const img = st === 'done' || st === 'current' ? `assets/map/map_place_${CHAPTERS[i].id}.webp` : 'assets/map/map_place_locked.webp';
      const label = st === 'soon' ? t('soon') : shortTitle(CHAPTERS[i]);
      d.innerHTML = `<img class="med" src="${img}" alt="">` +
        (st === 'soon' ? '<img class="cloud" src="assets/map/map_cloud.webp" alt="">' : '') +
        (st === 'done' ? '<img class="tick" src="assets/icons/icon_check.webp" alt="">' : '') +
        (st === 'current' ? '<img class="pin" src="assets/map/map_pin.webp" alt="">' : '') +
        `<span class="mlabel"><b>${fmt(i + 1)}</b> ${label}</span>`;
      d.addEventListener('click', () => tap(i, st));
      stage.appendChild(d);
    });
    if (fresh) { s.mapSeen = s.chapter; State.save(); UI.updateDots(); SFX.levelup(); }
    // scroll so the current place is in view
    requestAnimationFrame(() => {
      const cur = stage.querySelector('.mnode.current') || [...stage.querySelectorAll('.mnode.done')].pop();
      if (cur) { sc.scrollTop = Math.max(0, cur.offsetTop - sc.clientHeight * 0.55); sc.scrollLeft = Math.max(0, cur.offsetLeft - sc.clientWidth / 2); }
    });
  }
  function tap(i, st) {
    SFX.tap();
    if (st === 'soon') { FX.toast(t('soonMsg')); return; }
    if (st === 'locked') { FX.toast(t('finishFirst')); return; }
    const ch = CHAPTERS[i], s = S();
    const done = st === 'done' ? ch.tasks.length : s.taskIdx;
    UI.modalRaw(`<img class="big-med" src="assets/map/map_place_${ch.id}.webp" alt="">
      <p class="muted" style="color:var(--ink2)">${st === 'done' ? t('allDone') : `${t('tasksProg')}: ${fmt(done)}/${fmt(ch.tasks.length)}`}</p>
      <div class="row"><button class="btn btn-green" id="mpGo">${st === 'done' ? t('visit') : t('goPlace')}</button></div>`, { title: tr(ch.title) });
    document.getElementById('mpGo').onclick = () => {
      UI.closeModal();
      Place.visit(st === 'done' && i !== s.chapter ? i : null);
      UI.show('place');
    };
  }
  function open() { SFX.tap(); UI.show('map'); }
  return { render, open, hasNew };
})();
