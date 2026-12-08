/* fx-pro.js — Lymbridge / BAZA
   GSAP 3 (ScrollTrigger, SplitText) + Lenis smooth scroll
   + эффекты в духе React Bits, переписанные на чистый JS:
   SplitText (буквы заголовков), ScrollReveal (слова абзаца проявляются при прокрутке),
   ClickSpark (искры при клике), плавный уход первого экрана. */
(function () {
  if (!window.gsap) return;
  var me = document.currentScript || document.querySelector('script[src*="fx-pro.js"]');
  var spark = (me && me.dataset.spark) || '#ffd500';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  root.classList.add('gsap-on');

  var css = document.createElement('style');
  css.textContent =
    'html.lenis,html.lenis body{height:auto}' +
    'html.lenis{scroll-behavior:auto!important}' +
    '.lenis.lenis-stopped{overflow:clip}' +
    '.lenis [data-lenis-prevent]{overscroll-behavior:contain}' +
    '.lenis.lenis-smooth iframe{pointer-events:none}' +
    '.gsap-on .fxs{clip-path:none!important;animation:none!important;opacity:1!important;transform:none!important}' +
    '.fxs .fxc{display:inline-block;will-change:transform}' +
    '.fx-spark{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999}';
  document.head.appendChild(css);

  /* ---- Lenis: плавная прокрутка, синхронно с GSAP ---- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, anchors: { offset: -80 } });
    window.__lenis = lenis;
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    // пока идёт заставка (класс is-loading) — прокрутка стоит
    var sync = function () { root.classList.contains('is-loading') ? lenis.stop() : lenis.start(); };
    sync();
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  if (reduce || !window.ScrollTrigger) return;

  /* ---- SplitText: буквы заголовков выезжают снизу ---- */
  if (window.SplitText) {
    var run = function () {
      document.querySelectorAll('h2').forEach(function (h) {
        if (h.closest('#pre') || h.dataset.fxNo != null || !h.textContent.trim()) return;
        h.classList.add('fxs');
        var s = new SplitText(h, { type: 'words,chars', mask: 'words', charsClass: 'fxc' });
        gsap.from(s.chars, {
          yPercent: 115, rotate: 8, opacity: 0, duration: 0.9, ease: 'power4.out', stagger: 0.016,
          scrollTrigger: { trigger: h, start: 'top 88%', once: true }
        });
      });
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  }

  /* ---- ScrollReveal: слова абзаца проявляются по мере прокрутки ---- */
  document.querySelectorAll('.head p, .why-visual > p, [data-fx-reveal]').forEach(function (p) {
    if (!window.SplitText || !p.textContent.trim()) return;
    var s = new SplitText(p, { type: 'words' });
    gsap.fromTo(s.words, { opacity: 0.15 }, {
      opacity: 1, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: p, start: 'top 90%', end: 'bottom 55%', scrub: true }
    });
  });

  /* ---- Первый экран плавно уходит вверх при прокрутке ---- */
  var hc = document.querySelector('.hero .hero-content');
  if (hc) {
    gsap.to(hc, {
      yPercent: -14, opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  /* ---- ClickSpark: искры при клике ---- */
  var cv = document.createElement('canvas'); cv.className = 'fx-spark'; document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), sparks = [], dpr = Math.min(devicePixelRatio || 1, 2), anim = false;
  function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);
  function draw(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    sparks = sparks.filter(function (s) {
      var t = (now - s.t0) / 420; if (t >= 1) return false;
      var e = t * (2 - t), d = e * 26, len = 10 * (1 - e);
      ctx.strokeStyle = spark; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d);
      ctx.lineTo(s.x + Math.cos(s.a) * (d + len), s.y + Math.sin(s.a) * (d + len));
      ctx.stroke(); return true;
    });
    if (sparks.length) requestAnimationFrame(draw); else anim = false;
  }
  addEventListener('click', function (e) {
    var t0 = performance.now();
    for (var i = 0; i < 8; i++) sparks.push({ x: e.clientX, y: e.clientY, a: (Math.PI * 2 * i) / 8, t0: t0 });
    if (!anim) { anim = true; requestAnimationFrame(draw); }
  });
})();
