// SORA site: films of the app, the walk scene,
// scroll reveals and nav state. No libraries.
(function () {
  document.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // centre an item inside a sideways-scrolling row (nav links)
  var keepInView = function (box, el) {
    if (!box || !box.scrollTo || box.scrollWidth <= box.clientWidth) return;
    var r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    box.scrollTo({ left: box.scrollLeft + (r.left - b.left) - (b.width - r.width) / 2, behavior: calm ? 'auto' : 'smooth' });
  };

  /* ---------- Films of the real app: they play in view. Still with reduced motion, a tap pauses ---------- */
  $$('.screen video').forEach(function (film) {
    var btn = $('.film-pause', film.parentNode);
    var wants = !calm, seen = !('IntersectionObserver' in window);
    var run = function () {
      if (wants && seen) { var p = film.play(); if (p && p.catch) p.catch(function () {}); } else film.pause();
      btn.setAttribute('aria-label', wants ? 'Pause the animation' : 'Play the animation');
      btn.classList.toggle('is-paused', !wants);
    };
    btn.addEventListener('click', function () { wants = !wants; run(); });
    if (!seen) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; run(); }, { threshold: 0.15 }).observe(film);
    run();
  });

  /* ---------- The walk: scroll or drag moves her up Amsterdam Ave ---------- */
  var walk = $('#walk');
  var route = $('#route-live');
  if (walk && route && route.getTotalLength) {
    var L = route.getTotalLength();
    var preview = $('.route--preview');
    var walker = $('#walker');
    var map = $('.map');
    var chipText = $('#map-chip-text');
    var timeEl = $('#walk-time');
    var scrub = $('#walk-scrub');
    var captions = $$('.walk__captions p');
    var shots = $$('.phone__stack img');
    var pois = $$('.poi');
    var chips = ['Only you can see you', 'Your circle walks with you', 'Your circle can see you', 'Your circle can’t see you now'];
    var shares = ['off', 'off', 'on', 'ended'];
    var places = ['at West 72nd Street', 'choosing the route', 'walking up Amsterdam Avenue', 'home, route deleted'];
    var lastPhase = -1;
    var dragging = false;

    route.style.strokeDasharray = L + ' ' + L;
    route.style.strokeDashoffset = L;

    var progress = function () {
      var span = walk.offsetHeight - window.innerHeight;
      return span > 0 ? clamp(-walk.getBoundingClientRect().top / span, 0, 1) : 0;
    };

    var render = function (p) {
      var phase = p < 0.12 ? 0 : p < 0.24 ? 1 : p < 0.86 ? 2 : 3;
      var t = phase < 2 ? 0 : phase === 2 ? (p - 0.24) / 0.62 : 1;
      var erase = phase === 3 ? clamp((p - 0.86) / 0.1, 0, 1) : 0;

      // the route draws as she walks, then erases itself from the start once she's home
      route.style.strokeDashoffset = phase < 3 ? L * (1 - t) : -L * erase;
      preview.style.opacity = phase < 3 ? '' : String(0.35 * (1 - erase));
      var pt = route.getPointAtLength(L * t);
      walker.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
      walker.classList.toggle('is-home', phase === 3);
      pois.forEach(function (g) { g.classList.toggle('is-passed', phase >= 2 && t >= parseFloat(g.dataset.at)); });
      map.classList.toggle('is-deleted', erase > 0.6);

      var minutes = Math.round(13 * t);
      var time = '10:' + (29 + minutes);
      timeEl.textContent = time;

      if (phase !== lastPhase) {
        captions.forEach(function (c) { c.classList.toggle('is-on', +c.dataset.phase === phase); });
        shots.forEach(function (s) { s.classList.toggle('is-on', +s.dataset.phase === phase); });
        chipText.textContent = chips[phase];
        map.setAttribute('data-share', shares[phase]);
        lastPhase = phase;
      }

      if (!dragging) scrub.value = Math.round(p * 1000);
      scrub.style.setProperty('--p', (p * 100).toFixed(1) + '%');
      scrub.setAttribute('aria-valuetext', time + ' PM, ' + places[phase]);
    };

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { render(progress()); ticking = false; });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    // dragging the scrubber scrolls the page, so scroll stays the single source of truth
    scrub.addEventListener('input', function () {
      var span = walk.offsetHeight - window.innerHeight;
      var top = walk.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (scrub.value / 1000) * span, behavior: 'instant' });
    });
    scrub.addEventListener('pointerdown', function () { dragging = true; });
    window.addEventListener('pointerup', function () { dragging = false; });

    render(progress());
  }

  /* ---------- Scroll reveals: fade up once, 12px, 0.4s ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Nav: hairline once scrolled, highlight the section in view ---------- */
  var nav = $('.nav');
  var navScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', navScroll, { passive: true });
  navScroll();
  var links = $$('.nav__links a');
  var menu = $('#nav-menu'), menuBox = $('#nav-links');
  if (menu && menuBox) {
    var menuSet = function (open) { menu.setAttribute('aria-expanded', String(open)); menuBox.classList.toggle('is-open', open); };
    menu.addEventListener('click', function () { menuSet(menu.getAttribute('aria-expanded') !== 'true'); });
    menuBox.addEventListener('click', function (e) { if (e.target.closest('a')) menuSet(false); });
    document.addEventListener('pointerdown', function (e) { if (!nav.contains(e.target)) menuSet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { menuSet(false); menu.focus(); } });
  }
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (!entry.target.getAttribute('data-nav') && links[0]) links[0].parentNode.scrollLeft = 0;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.getAttribute('data-nav');
          a.setAttribute('aria-current', on ? 'true' : 'false');
          if (on) keepInView(a.parentNode, a);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-nav]').forEach(function (part) { spy.observe(part); });
  }

  /* ---------- Back to top: there once the hero is gone, away while the walk fills the screen ---------- */
  var toTop = $('#to-top');
  var hero = $('.hero');
  if (toTop && hero) {
    var topCheck = function () {
      var r = walk ? walk.getBoundingClientRect() : null;
      var inWalk = r && r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight;
      toTop.classList.toggle('is-on', hero.getBoundingClientRect().bottom < 0 && !inWalk);
    };
    window.addEventListener('scroll', topCheck, { passive: true });
    window.addEventListener('resize', topCheck);
    topCheck();
  }
})();
