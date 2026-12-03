'use strict';
const FX = (() => {
  const layer = () => document.getElementById('fx');
  const app = () => document.getElementById('app');
  function rel(el) {
    const a = app().getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2, w: r.width, h: r.height };
  }
  function img(src, x, y, size, anim, dur = 600) {
    const i = document.createElement('img'); i.src = src; i.className = 'fx-img';
    i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.width = size + 'px';
    layer().appendChild(i);
    const a = i.animate(anim, { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    a.onfinish = () => i.remove();
    return i;
  }
  function burst(x, y, size = 90) {
    img('assets/fx/fx_burst.webp', x, y, size, [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.3) rotate(40deg)', opacity: 0 }], 520);
    for (let k = 0; k < 6; k++) {
      const ang = Math.random() * Math.PI * 2, d = 30 + Math.random() * 30;
      img('assets/fx/fx_sparkle.webp', x, y, 16 + Math.random() * 12, [
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d}px)) scale(1)`, opacity: 0 }], 600 + Math.random() * 300);
    }
  }
  function puff(x, y, size = 70, src = 'assets/fx/fx_smoke.webp') {
    img(src, x, y, size, [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .95 }, { transform: 'translate(-50%,-80%) scale(1.3)', opacity: 0 }], 700);
  }
  function glowDust(x, y, size = 200) {
    img('assets/fx/fx_glow.webp', x, y, size, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], 1100);
    img('assets/fx/fx_gold_dust.webp', x, y, size * .9, [{ transform: 'translate(-50%,-50%) rotate(0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(90deg) scale(1.1)', opacity: 1, offset: .5 }, { transform: 'translate(-50%,-60%) rotate(160deg) scale(1.3)', opacity: 0 }], 1300);
    for (let k = 0; k < 10; k++) setTimeout(() => burst(x + (Math.random() - .5) * size * .7, y + (Math.random() - .5) * size * .5, 50), k * 70);
  }
  function floatText(x, y, text, color) {
    const d = document.createElement('div'); d.className = 'floattext'; d.textContent = text; if (color) d.style.color = color;
    d.style.left = x + 'px'; d.style.top = y + 'px'; layer().appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-200%) scale(1)', opacity: 0 }], { duration: 1100, fill: 'forwards' }).onfinish = () => d.remove();
  }
  /* fly icons from a point to a target element */
  function fly(src, from, toEl, n = 5, done) {
    const to = rel(toEl); let left = n;
    for (let k = 0; k < n; k++) {
      const i = document.createElement('img'); i.src = src; i.className = 'fly';
      const sx = from.x + (Math.random() - .5) * 40, sy = from.y + (Math.random() - .5) * 30;
      i.style.left = (sx - 17) + 'px'; i.style.top = (sy - 17) + 'px';
      app().appendChild(i);
      const mx = (sx + to.x) / 2 + (Math.random() - .5) * 120, my = Math.min(sy, to.y) - 40 - Math.random() * 60;
      const a = i.animate([
        { transform: 'translate(0,0) scale(.4)', opacity: 0 },
        { transform: `translate(${(sx - from.x) * .2}px, -20px) scale(1.1)`, opacity: 1, offset: .15 },
        { transform: `translate(${mx - sx}px, ${my - sy}px) scale(1)`, offset: .55 },
        { transform: `translate(${to.x - sx}px, ${to.y - sy}px) scale(.6)`, opacity: .9 }],
        { duration: 650 + k * 70, delay: k * 50, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => { i.remove(); left--; toEl.classList.remove('bump'); void toEl.offsetWidth; toEl.classList.add('bump'); if (left === 0 && done) done(); };
    }
  }
  let toastT = 0;
  function toast(msg, ms = 2200) {
    const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms);
  }
  return { rel, burst, puff, glowDust, floatText, fly, toast, img };
})();
