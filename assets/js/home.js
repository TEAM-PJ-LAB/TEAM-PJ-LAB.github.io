/* =========================================================
   TeamPJ — home page motion
   Loaded on the home page only. Everything here is an
   enhancement: without this file, or with reduced motion,
   the page is static and complete.
   ========================================================= */
(() => {
  const hm = document.querySelector('.hm');
  if (!hm) return;
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const expo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const motion = !calm;
  if (motion) html.classList.add('hm-motion');

  /* ---------- One frame loop; a task runs only while its element is on screen ---------- */
  const tasks = new Set();
  let raf = 0, last = 0;
  const loop = (now) => {
    const dt = Math.min(64, now - last) / 1000;
    last = now;
    let any = false;
    tasks.forEach((t) => { if (t.on) { any = true; t.fn(now, dt); } });
    raf = any ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  const onceVisible = (el, fn, opts) => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, opts);
    io.observe(el);
  };

  /* ---------- Numbers that count up, whatever their format ("72/100", "$0.0038", "19.3 s", "1,334") ---------- */
  const tick = (el, dur = 1400) => {
    const m = el.textContent.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m || !motion) return;
    const end = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length;
    if (!end) return;
    const fmt = (n) => m[1] + n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(end * expo(k));
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
    };
    el.textContent = fmt(0);
    requestAnimationFrame(step);
  };

  /* ---------- Kinetic type: words (or letters) rise out of a mask ---------- */
  const wrap = (node, count, mode) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'sw';
          (mode === 'c' ? [...part] : [part]).forEach((piece) => {
            const i = document.createElement('span');
            i.className = 'sw__i';
            i.style.setProperty('--i', count.n++);
            i.textContent = piece;
            w.append(i);
          });
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('sr-only')) wrap(n, count, mode);
    });
  };
  const split = (el, mode = 'w') => {
    const langs = $$(':scope > .en, :scope > .ko', el);
    (langs.length ? langs : [el]).forEach((l) => wrap(l, { n: 0 }, mode));
    el.classList.add('sw-root');
  };
  if (!motion) return;
  $$('.hm .section__title').forEach((el) => split(el, 'w'));
  $$('.hm-contact__title').forEach((el) => split(el, 'c'));
  $$('.hm .tech, .hm .timeline, .hm .posts, .hm .decks, .hm-points').forEach((el) => el.classList.add('hm-stagger'));

  /* ---------- Typed lines: every character waits its turn and the newest one carries the caret.
     The markup only says data-typed; the timing is CSS (--i per character, --n per line).
     Screen readers get the sentence whole, not letter by letter. ---------- */
  $$('[data-typed]').forEach((el) => {
    const langs = $$(':scope > .en, :scope > .ko', el);
    (langs.length ? langs : [el]).forEach((line) => {
      const whole = document.createElement('span'), shown = document.createElement('span');
      whole.className = 'sr-only';
      whole.textContent = line.textContent;
      shown.setAttribute('aria-hidden', 'true');
      shown.append(...line.childNodes);
      let n = 0, lastWord = null;
      const walk = (node) => [...node.childNodes].forEach((c) => {
        if (c.nodeType === 1) { walk(c); return; }
        if (c.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); n++; return; }
          const word = document.createElement('span');
          word.className = 'tw';
          [...part].forEach((ch) => {
            const one = document.createElement('span');
            one.className = 'tc';
            one.style.setProperty('--i', n++);
            one.textContent = ch;
            word.append(one);
          });
          frag.append(word);
          lastWord = word;
        });
        c.replaceWith(frag);
      });
      walk(shown);
      if (lastWord) {
        const caret = document.createElement('i');
        caret.className = 'tcaret';
        caret.style.setProperty('--i', n);
        lastWord.append(caret);
      }
      line.style.setProperty('--n', n);
      line.append(whole, shown);
    });
    el.classList.add('sw-root', 'hm-typed');
  });

  /* ---------- Card loops ---------- */
  const every = (ms, fn, el) => {
    let id = 0;
    new IntersectionObserver((es) => {
      clearInterval(id);
      if (es[es.length - 1].isIntersecting) id = setInterval(() => { if (!document.hidden) fn(); }, ms);
    }, { threshold: 0.4 }).observe(el);
  };
  const feed = $('.hm-vis--log ol');
  if (feed) every(2400, () => {
    const first = feed.firstElementChild;
    if (!first || feed.dataset.busy) return;
    feed.dataset.busy = '1';
    const step = first.getBoundingClientRect().height + parseFloat(getComputedStyle(feed).rowGap || 0);
    const next = first.cloneNode(true);
    next.classList.add('is-new');
    feed.append(next);
    feed.style.transition = 'transform .7s cubic-bezier(.19, 1, .22, 1)';
    feed.style.transform = `translateY(${-step}px)`;
    setTimeout(() => { first.remove(); feed.style.transition = 'none'; feed.style.transform = 'none'; delete feed.dataset.busy; }, 740);
  }, feed);
  /* cards lean toward the pointer */
  $$('.hm-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 13).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 11).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); });
  });
  const port = $('.hm-vis--port');
  if (port) onceVisible(port, () => port.classList.add('is-run'), { threshold: 0.5 });
  const stats = $('.hm-vis--stats');
  if (stats) onceVisible(stats, () => $$('b', stats).forEach((el, i) => setTimeout(() => tick(el, 1500), i * 140)), { threshold: 0.5 });
  const steps = $$('.hm-vis--flow li');
  if (steps.length) {
    let k = 0;
    steps[0].classList.add('is-on');
    every(1500, () => { steps[k].classList.remove('is-on'); k = (k + 1) % steps.length; steps[k].classList.add('is-on'); }, steps[0].parentNode);
  }

  /* ---------- Statement fills in as it is scrolled through ---------- */
  const statement = $('.hm-statement');
  let glyphs = [];
  if (statement) {
    $$(':scope > .en, :scope > .ko', statement).forEach((l) => {
      const walk = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span');
            w.className = 'fw';
            [...part].forEach((ch) => { const c = document.createElement('span'); c.className = 'fw__c'; c.textContent = ch; w.append(c); });
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
      walk(l);
    });
    statement.classList.add('sw-root');
  }

  /* ---------- Scroll-linked: progress bar, statement fill, drifting bands of text ---------- */
  const bar = document.createElement('div');
  bar.className = 'hm-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const tracks = $$('[data-drift]').map((el) => ({ el, dir: +el.dataset.drift < 0 ? -1 : 1, pace: +el.dataset.pace || 70, x: 0, half: 0, on: false }));
  const sizeTracks = () => tracks.forEach((k) => { k.half = k.el.scrollWidth / 2; });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { const k = tracks.find((t) => t.el === e.target); if (k) k.on = e.isIntersecting; }), { rootMargin: '80px' });
  tracks.forEach((k) => { k.el.classList.add('is-driven'); seen.observe(k.el); });
  sizeTracks(); addEventListener('resize', sizeTracks);
  if (document.fonts) document.fonts.ready.then(sizeTracks);
  let lastY = window.scrollY, vel = 0;
  const always = { on: true, fn: (now, dt) => {
    const y = window.scrollY, vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    vel += ((y - lastY) / Math.max(dt, 0.001) - vel) * 0.12;
    lastY = y;
    if (statement) {
      const r = statement.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const lang = html.dataset.lang === 'ko' ? '.ko' : '.en';
        if (statement.dataset.lang !== lang) { glyphs = $$(`${lang} .fw__c`, statement); statement.dataset.lang = lang; }
        const p = clamp((vh * 0.86 - r.top) / (vh * 0.5 + r.height * 0.4)) * (glyphs.length + 6);
        for (let i = 0; i < glyphs.length; i++) glyphs[i].style.opacity = (0.16 + 0.84 * clamp(p - i)).toFixed(2);
      }
    }
    const push = clamp(Math.abs(vel) * 0.4, 0, 1100), back = vel < -40 ? -1 : 1;
    tracks.forEach((k) => {
      if (!k.on || !k.half) return;
      k.x -= (k.pace + push) * back * k.dir * dt;
      if (k.x <= -k.half) k.x += k.half;
      if (k.x > 0) k.x -= k.half;
      k.el.style.transform = `translate3d(${k.x.toFixed(1)}px,0,0)`;
    });
  } };
  tasks.add(always);
  wake();
})();
