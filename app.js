/* XO Games Studio — يرسم شبكة الألعاب والفلاتر من games.js */
(function () {
  var games = window.XO_GAMES || [], genres = window.XO_GENRES || {};
  var grid = document.getElementById('grid'), chips = document.getElementById('chips'),
      count = document.getElementById('count');
  if (!grid) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bi(o) { return '<span class="ar">' + esc(o.ar) + '</span><span class="en">' + esc(o.en) + '</span>'; }
  function t(ar, en) { return bi({ ar: ar, en: en }); }
  function isNew(g) {
    if (!g.added) return false;
    var d = (Date.now() - new Date(g.added + 'T00:00:00').getTime()) / 864e5;
    return d >= -1 && d <= 14;
  }
  function badge(href, kind) {
    var ios = kind === 'ios';
    return '<a class="badge-link" href="' + esc(href) + '" target="_blank" rel="noopener">' +
      '<img class="store-badge ar" src="store-badges/' + (ios ? 'app-store-ar.svg' : 'google-play-ar.png?v=2') + '" alt="' + (ios ? 'App Store' : 'Google Play') + '">' +
      '<img class="store-badge en" src="store-badges/' + (ios ? 'app-store-en.svg' : 'google-play-en.png?v=2') + '" alt="' + (ios ? 'App Store' : 'Google Play') + '"></a>';
  }
  function soon(store) {
    return '<span class="badge-soon"><small>' + t('قريباً على', 'Coming soon to') + '</small><b dir="ltr">' + store + '</b></span>';
  }
  function actions(g) {
    /* نفس الهيكل لكل كرت عشان الأزرار تيجي قبال بعض بنفس الصف:
       سطر الزر الرئيسي ← سطر المتاجر ← رابط صفحة اللعبة */
    var main = g.play
      ? '<a class="btn play" href="' + esc(g.play) + '">' + t('العب الآن', 'Play now') + '</a>'
      : '<a class="btn ghost" href="' + esc(g.page) + '">' + t('صفحة اللعبة', 'Game page') + '</a>';
    /* قاعدة ثابتة: زرّي المتجرين دائماً جنب بعض وبنفس الحجم. المتجر اللي لسا ما نزلت عليه بياخد زر «قريباً» */
    var st = (g.ios ? badge(g.ios, 'ios') : soon('App Store')) + (g.android ? badge(g.android, 'android') : soon('Google Play'));
    if (!g.ios && !g.android) st = '<span class="soon-note">' + t('قريباً على iPhone وأندرويد', 'Coming soon to iPhone and Android') + '</span>';
    return '<div class="slot-main">' + main + '</div><div class="stores">' + st + '</div>';
  }
  function tags(g) {
    var gn = genres[g.genre];
    return (gn ? '<span class="tag genre">' + bi(gn) + '</span>' : '') +
      (g.status === 'live' ? '<span class="tag live">' + t('متاحة', 'Available') + '</span>'
       : g.status === 'beta' ? '<span class="tag beta">' + t('تجريبية', 'Beta') + '</span>'
                             : '<span class="tag soon">' + t('قريباً', 'Coming soon') + '</span>');
  }
  function card(g) {
    return '<article class="card" data-genre="' + esc(g.genre) + '">' +
      '<a class="cover" href="' + esc(g.page) + '" aria-label="' + esc(g.title.en) + '">' +
        '<img src="' + esc(g.cover) + '" alt="" loading="lazy" width="600" height="375">' +
        (isNew(g) ? '<span class="new">' + t('جديد', 'New') + '</span>' : '') + '</a>' +
      '<div class="body">' +
        '<div class="head"><img src="' + esc(g.icon) + '" alt="" loading="lazy" width="56" height="56">' +
          '<div><h3><a href="' + esc(g.page) + '">' + bi(g.title) + '</a></h3><div class="tags">' + tags(g) + '</div></div></div>' +
        '<p>' + bi(g.tagline) + '</p>' +
        '<div class="actions">' + actions(g) + '</div>' +
        '<a class="more-link' + (g.play ? '' : ' is-spacer') + '" href="' + esc(g.page) + '"' + (g.play ? '' : ' tabindex="-1" aria-hidden="true"') + '>' + t('صفحة اللعبة', 'Game page') + '</a>' +
      '</div></article>';
  }

  /* سلايدر الألعاب: يتقلّب وحده كل 5 ثوانٍ ويتوقف عند اللمس أو مرور الماوس */
  var track = document.getElementById('track'), dotsEl = document.getElementById('dots'), slider = document.getElementById('slider');
  var shown = games.filter(function (g) { return g.slide; });
  if (track && shown.length) {
    track.innerHTML = shown.map(function (g, i) {
      return '<article class="slide" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + shown.length + '">' +
        '<a class="s-art" href="' + esc(g.page) + '" tabindex="-1"><img src="' + esc(g.slide) + '" alt="" width="640" height="312"' + (i ? ' loading="lazy"' : '') + '></a>' +
        '<div class="s-info"><div class="tags">' + tags(g) + '</div><h3>' + bi(g.title) + '</h3><p>' + bi(g.tagline) + '</p>' +
        '<div class="actions">' + (g.play ? '<a class="btn play" href="' + esc(g.play) + '">' + t('العب الآن', 'Play now') + '</a>' : '') +
        '<a class="btn ghost" href="' + esc(g.page) + '">' + t('صفحة اللعبة', 'Game page') + '</a></div></div></article>';
    }).join('');
    var cur = 0, timer = null, n = shown.length;
    function go(i) {
      cur = (i + n) % n;
      var el = track.children[cur];
      track.scrollTo({ left: el.offsetLeft - track.offsetLeft, behavior: 'smooth' });
      [].forEach.call(dotsEl.children, function (d, k) { d.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
    }
    dotsEl.innerHTML = shown.map(function (g, i) { return '<button type="button" aria-label="' + esc(g.title.en) + '"></button>'; }).join('');
    [].forEach.call(dotsEl.children, function (d, k) { d.addEventListener('click', function () { go(k); restart(); }); });
    track.addEventListener('scroll', function () {
      var w = track.clientWidth; if (!w) return;
      var k = Math.round(Math.abs(track.scrollLeft) / w);
      if (k !== cur && k < n) { cur = k; [].forEach.call(dotsEl.children, function (d, j) { d.setAttribute('aria-current', j === cur ? 'true' : 'false'); }); }
    }, { passive: true });
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function restart() { clearInterval(timer); if (!still && n > 1) timer = setInterval(function () { go(cur + 1); }, 5000); }
    function stop() { clearInterval(timer); }
    slider.addEventListener('mouseenter', stop); slider.addEventListener('mouseleave', restart);
    slider.addEventListener('touchstart', stop, { passive: true }); slider.addEventListener('touchend', restart);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : restart(); });
    go(0); restart();
  }

  /* الفلاتر: تظهر فقط الأنواع الموجودة فعلاً */
  var used = [];
  games.forEach(function (g) { if (genres[g.genre] && used.indexOf(g.genre) < 0) used.push(g.genre); });
  var current = 'all';
  function chip(key, label) {
    return '<button type="button" class="chip" data-g="' + key + '" aria-pressed="' + (key === current) + '">' + label + '</button>';
  }
  function draw() {
    var list = games.filter(function (g) { return current === 'all' || g.genre === current; });
    grid.innerHTML = list.map(card).join('') +
      (current === 'all' ? '<div class="card ghost-card"><div class="plus">+</div><p>' +
        t('ألعاب جديدة في الطريق', 'More games on the way') + '</p></div>' : '');
    if (count) count.innerHTML = t('عدد الألعاب: ' + list.length, 'Games: ' + list.length);
    if (chips) chips.innerHTML = chip('all', t('الكل', 'All')) + used.map(function (k) { return chip(k, bi(genres[k])); }).join('');
  }
  if (chips) chips.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.chip') : null;
    if (!b) return;
    current = b.getAttribute('data-g'); draw();
  });
  draw();
})();
