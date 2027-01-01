/* XO Games Studio — حركات خفيفة: شرارات X و O مع الضغط، أثر ناعم للماوس، ظهور الأقسام، وآدم بيحكي.
   كل إشي بيطفي لحاله إذا الزائر مختار «تقليل الحركة» بجهازه. */
(function () {
  var mq = window.matchMedia, calm = mq && mq('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  if (calm || !root.animate) return;
  var mouse = mq('(hover: hover) and (pointer: fine)').matches, NS = 'http://www.w3.org/2000/svg';
  var COL = ['#FF7A1A', '#19C2B8', '#FF7A1A', '#19C2B8', '#FFF6E9'];
  /* ستايل الحركات هون عشان الملف يشتغل لحاله بأي صفحة: <script src="/fx.js?v=1"></script> قبل </body> */
  var css = document.createElement('style');
  css.textContent = '.fx-layer{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden;direction:ltr}' +
    '.fx-layer svg,.fx-layer i{position:absolute;max-width:none;margin:0;will-change:transform,opacity}' +
    '.fx-layer i{box-sizing:border-box;width:38px;height:38px;border-radius:50%;border:2px solid #FFF6E9}' +
    '.fx-wait{opacity:0}@media print{.fx-wait{opacity:1}}' +
    '.fx-host,.fx-host>:not(.fx-sky){position:relative}' +
    '.fx-host>.fx-sky{position:absolute;top:0;bottom:0;left:0;right:0;overflow:hidden;pointer-events:none;direction:ltr;margin:0;padding:0}' +
    '.fx-sky b{position:absolute;will-change:transform}.fx-sky svg{display:block;animation:fx-bob 8s ease-in-out infinite}' +
    '@keyframes fx-bob{50%{transform:translateY(-16px) rotate(24deg)}}@media(max-width:700px){.fx-sky{opacity:.6}}' +
    '.hero .key.fx-key{transition:transform .6s ease-out;will-change:transform}';
  document.head.appendChild(css);
  var layer = document.createElement('div'); layer.className = 'fx-layer'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* قطعة واحدة: X أو O */
  function bit(x, y, size, color, isX) {
    var s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, isX ? 'path' : 'circle');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.style.left = (x - size / 2) + 'px'; s.style.top = (y - size / 2) + 'px';
    if (isX) p.setAttribute('d', 'M5 5 19 19M19 5 5 19'); else { p.setAttribute('cx', 12); p.setAttribute('cy', 12); p.setAttribute('r', 7.5); }
    p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', 5); p.setAttribute('stroke-linecap', 'round');
    s.appendChild(p); layer.appendChild(s); return s;
  }
  function play(el, frames, ms, ease) {
    var a = el.animate(frames, { duration: ms, easing: ease || 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
    a.onfinish = a.oncancel = function () { el.remove(); };
  }

  /* الضغط بالماوس أو الإصبع: 4 قطع صغيرة وحلقة خفيفة */
  function burst(x, y) {
    if (layer.childElementCount > 40) return;
    var off = rnd(0, 6.28);
    for (var i = 0; i < 4; i++) {
      var a = off + i / 4 * 6.283 + rnd(-.25, .25), d = rnd(20, 32), el = bit(x, y, rnd(9, 12), COL[i % 2], i % 2 === 0);
      var dx = Math.cos(a) * d, dy = Math.sin(a) * d, r = rnd(-90, 90);
      play(el, [
        { transform: 'translate(0,0) scale(.3)', opacity: .9 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1) rotate(' + r * .7 + 'deg)', opacity: .85, offset: .5 },
        { transform: 'translate(' + dx * 1.1 + 'px,' + (dy * 1.1 + 8) + 'px) scale(.5) rotate(' + r + 'deg)', opacity: 0 }
      ], rnd(480, 600));
    }
    var ring = document.createElement('i'); ring.style.left = x + 'px'; ring.style.top = y + 'px'; layer.appendChild(ring);
    play(ring, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .35 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], 380);
  }
  document.addEventListener('click', function (e) { if (e.clientX || e.clientY) burst(e.clientX, e.clientY); }, true);

  /* أثر الماوس: قطعة صغيرة شفافة كل مسافة */
  if (mouse) {
    var lx = null, ly = null, k = 0;
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (dx * dx + dy * dy < 4900 || layer.childElementCount > 40) return;
      lx = e.clientX; ly = e.clientY; k++;
      play(bit(lx, ly + 10, rnd(8, 12), k % 2 ? '#FF7A1A' : '#19C2B8', k % 2 === 1), [
        { transform: 'translate(0,0) scale(.4)', opacity: .65 },
        { transform: 'translate(' + rnd(-10, 10) + 'px,' + rnd(16, 30) + 'px) scale(1) rotate(' + rnd(-60, 60) + 'deg)', opacity: 0 }
      ], 750, 'ease-out');
    }, { passive: true });
  }

  /* قطع X و O سابحة ورا عنوان الصفحة: القريبة (الكبيرة) بتتحرك أكثر من البعيدة، وكلها بتبعد عن الماوس لما يقرّب عليها */
  var hero = document.querySelector('.hero,.sv-hero'), key = hero && hero.querySelector('.key');
  var flat = hero && !key && getComputedStyle(hero).backgroundImage === 'none';
  /* صفحات الألعاب اللي خلفيتها رسمة: الرسمة نفسها بتتحرك شوي مع الماوس، وبدون قطع فوقها */
  if (key && mouse) {
    key.classList.add('fx-key'); key.style.transform = 'scale(1.03)';
    hero.addEventListener('pointermove', function (e) {
      key.style.transform = 'scale(1.03) translate(' + ((.5 - e.clientX / innerWidth) * 1.8).toFixed(2) + '%,' + ((.5 - e.clientY / innerHeight) * 1.4).toFixed(2) + '%)';
    }, { passive: true });
  }
  if (flat) {
    hero.classList.add('fx-host');
    var sky = document.createElement('div'); sky.className = 'fx-sky'; sky.setAttribute('aria-hidden', 'true');
    /* [يسار %, فوق %, الحجم, X أو O] */
    var P = [[6, 16, 50, 1], [93, 22, 46, 0], [14, 62, 34, 0], [84, 64, 38, 1], [22, 28, 24, 1], [77, 30, 24, 0], [3, 46, 22, 0], [97, 50, 24, 1],
      [10, 88, 26, 1], [90, 90, 26, 0], [29, 10, 16, 0], [70, 9, 16, 1], [19, 46, 14, 1], [80, 48, 14, 0], [27, 76, 16, 0], [73, 80, 16, 1],
      [12, 34, 12, 0], [88, 40, 12, 1], [34, 46, 12, 1], [66, 44, 12, 0], [5, 72, 14, 1], [95, 76, 14, 0], [38, 92, 13, 0], [61, 94, 13, 1]];
    if (document.documentElement.clientWidth < 700) P = P.filter(function (p, i) { return i < 4 || (i > 5 && i < 12); });
    sky.innerHTML = P.map(function (p, i) {
      return '<b style="left:' + p[0] + '%;top:' + p[1] + '%;opacity:' + (p[2] > 30 ? .26 : p[2] > 18 ? .22 : .3) + '"><svg viewBox="0 0 24 24" width="' + p[2] + '" height="' + p[2] + '" style="animation-duration:' + (7 + i % 5) + 's;animation-delay:-' + (i * 1.3).toFixed(1) + 's"><g fill="none" stroke-width="5" stroke-linecap="round" stroke="' + (p[3] ? '#FF7A1A' : '#19C2B8') + '">' + (p[3] ? '<path d="M5 5 19 19M19 5 5 19"/>' : '<circle cx="12" cy="12" r="7.5"/>') + '</g></svg></b>';
    }).join('');
    hero.insertBefore(sky, hero.firstChild);

    var it = [].map.call(sky.children, function (el, i) { return { el: el, z: .35 + P[i][2] / 50, x: 0, y: 0, r: 0, bx: 0, by: 0 }; });
    var m = { x: 0, y: 0, on: false }, raf = 0, seen = true, W = 1, H = 1;
    var size = function () {
      /* القطع بتاخد عرض الشاشة كله حتى لو القسم أضيق */
      var b = hero.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      sky.style.left = -(b.left + hero.clientLeft) + 'px'; sky.style.right = 'auto'; sky.style.width = vw + 'px';
      W = sky.clientWidth; H = sky.clientHeight; it.forEach(function (o, i) { o.bx = P[i][0] / 100 * W + P[i][2] / 2; o.by = P[i][1] / 100 * H + P[i][2] / 2; }); };
    var tick = function () {
      var b = sky.getBoundingClientRect(), mx = m.x - b.left, my = m.y - b.top, px = m.on ? mx / W - .5 : 0, py = m.on ? my / H - .5 : 0, move = 0;
      it.forEach(function (o) {
        var tx = px * 74 * o.z, ty = py * 52 * o.z - b.top * -.05 * o.z, tr = px * 46 * o.z;      /* بتمشي مع اتجاه الماوس */
        if (m.on) {
          var dx = o.bx + o.x - mx, dy = o.by + o.y - my, d = Math.sqrt(dx * dx + dy * dy) || 1, R = 150;
          if (d < R) { var f = (1 - d / R) * 62; tx += dx / d * f; ty += dy / d * f; tr += dx > 0 ? f : -f; }   /* وبتهرب منه إذا قرّب */
        }
        var ax = (tx - o.x) * .085, ay = (ty - o.y) * .085, ar = (tr - o.r) * .085;
        o.x += ax; o.y += ay; o.r += ar; move = Math.max(move, Math.abs(ax), Math.abs(ay), Math.abs(ar));
        o.el.style.transform = 'translate(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px) rotate(' + o.r.toFixed(1) + 'deg)';
      });
      raf = move > .03 && seen ? requestAnimationFrame(tick) : 0;
    };
    var wake = function () { if (!raf && seen) raf = requestAnimationFrame(tick); };
    size(); addEventListener('resize', size); addEventListener('scroll', wake, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; wake(); }).observe(hero);
    if (mouse) {
      addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { m.x = e.clientX; m.y = e.clientY; m.on = true; wake(); } }, { passive: true });
      document.documentElement.addEventListener('mouseleave', function () { m.on = false; wake(); });
    }
    /* الضغط على الشعار بيرسمه من جديد */
    var stage = hero.querySelector('.logo-stage');
    if (stage) { stage.style.cursor = 'pointer'; stage.addEventListener('click', function () { var c = stage.innerHTML; stage.innerHTML = ''; void stage.offsetWidth; stage.innerHTML = c; }); }
  }

  /* الأقسام والكروت بتطلع بهدوء لما توصلها */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      var i = 0;
      es.forEach(function (x) {
        if (!x.isIntersecting) return;
        io.unobserve(x.target); x.target.classList.remove('fx-wait');
        x.target.animate([{ opacity: 0, transform: 'translateY(26px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: (i++ % 3) * 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    var watch = function (list) { [].forEach.call(list, function (el) { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('fx-wait'); io.observe(el); } }); };
    if (hero) watch(document.querySelectorAll('.card,.work-cta,.adam,.soc,.contact,.svc,.steps>*,.feat,.story,.shots,.lead,.center-cta,.more'));
  }

  /* كرت اللعبة بيميل شوي مع الماوس */
  var grid = document.getElementById('grid');
  if (grid && mouse) {
    grid.addEventListener('pointermove', function (e) {
      var c = e.target.closest('.card:not(.ghost-card)'); if (!c) return;
      var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      c.style.transform = 'perspective(900px) rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg) translateY(-4px)';
    }, { passive: true });
    grid.addEventListener('pointerout', function (e) { var c = e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  }
  /* الفلاتر: الكروت بتدخل بنطّة صغيرة */
  var chips = document.getElementById('chips');
  if (chips && grid) chips.addEventListener('click', function (e) {
    if (!e.target.closest('.chip')) return;
    [].forEach.call(grid.children, function (c, i) { c.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 45, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' }); });
  });
})();

/* اضغط على آدم وبيرد عليك (شغّالة دايماً، حتى مع تقليل الحركة) */
(function () {
  var b = document.querySelector('.adam-face'); if (!b) return;
  var s = b.querySelector('.say'), i = 0, t, L = [['بتقدر تغلبني؟ 😏', 'Think you can beat me? 😏'], ['أنا متأكد 100%… تقريباً 😅', 'I’m 100% sure… almost 😅'], ['لغز اليوم صعب، حذّرتك! 🧠', 'Today’s puzzle is hard. I warned you! 🧠'], ['خلص خلص، بكفّي نغز! 😂', 'Okay okay, stop poking me! 😂']];
  b.addEventListener('click', function () {
    var l = L[i++ % L.length]; s.textContent = document.documentElement.getAttribute('data-lang') === 'en' ? l[1] : l[0];
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('on'); }, 2600);
  });
})();
