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
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const two = (o) => (o == null ? '' : typeof o === 'string' ? esc(o) : `<span class="en">${esc(o.en)}</span><span class="ko">${esc(o.ko)}</span>`);
  const motion = !calm;
  /* The data file is written by the product repository in English; these are the few labels a Korean reader should not have to translate. */
  const KO_NAME = { 'General coding agent': '범용 코딩 에이전트', 'AI coding agent': 'AI 코딩 에이전트' };
  const koText = (v) => String(v).replace(/(\d[\d,]*) tasks/g, '태스크 $1건').replace(/\bengine /g, '엔진 ');
  const name2 = (n) => (KO_NAME[n] ? two({ en: n, ko: KO_NAME[n] }) : esc(n));
  const loc = (o) => (o == null ? '' : typeof o === 'string' ? two({ en: o, ko: koText(o) }) : two({ en: o.en, ko: koText(o.ko) }));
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
  const whileVisible = (el, fn, rootMargin = '80px') => {
    const t = { on: false, fn };
    tasks.add(t);
    new IntersectionObserver((es) => { t.on = es[es.length - 1].isIntersecting; if (t.on) wake(); }, { rootMargin }).observe(el);
    return t;
  };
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
  if (motion) {
    $$('.hm-display, .hm .section__title, .hm-cap h3').forEach((el) => split(el, 'w'));
    $$('.hm-stage__title, .hm-contact__title').forEach((el) => split(el, 'c'));
    $$('.hm .tech, .hm .timeline, .hm .posts, .hm .decks, .hm-points, .hm .tm').forEach((el) => el.classList.add('hm-stagger'));
  }

  /* ---------- Live product numbers and the comparison chart, read from the file /live/ renders ---------- */
  const kpiBox = $('[data-kpis]'), race = $('[data-race]');
  if (kpiBox) {
    fetch(kpiBox.dataset.kpis, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => {
        $('.hm-kpis__grid', kpiBox).innerHTML = d.kpis.slice(0, 4).map((k, i) =>
          `<li style="--i:${i}"><b class="hm-kpi__v">${esc(k.value)}</b><p class="hm-kpi__k">${two(k.label)}</p><p class="hm-kpi__s">${two(k.note)}</p></li>`).join('');
        const scope = $('[data-kpis-scope]', kpiBox), day = String(d.updated || '').slice(0, 10);
        if (scope) scope.innerHTML = `${loc(d.kpi_scope)}${day ? ` · <span class="en">updated ${esc(day)}</span><span class="ko">${esc(day)} 갱신</span>` : ''}`;
        kpiBox.dataset.state = 'ready';
        onceVisible(kpiBox, () => { kpiBox.classList.add('is-run'); $$('.hm-kpi__v', kpiBox).forEach((el, i) => setTimeout(() => tick(el, 1700), i * 110)); }, { threshold: 0.35 });

        /* The test log (main.js reads it) can be newer than these numbers: say so instead of looking current. */
        const since = $('[data-kpis-since]', kpiBox);
        if (since && window.__pjLog && /^\d{4}-\d{2}-\d{2}$/.test(d.through || '')) window.__pjLog.then((log) => {
          const cut = new Date(`${d.through}T00:00:00Z`).getTime() + 2 * 864e5;
          const later = (log.entries || []).some((e) => e.tag !== 'next' && e.tag !== 'doc' && new Date(`${e.date}T00:00:00Z`).getTime() >= cut);
          if (!later) return;
          since.innerHTML = `<span class="en">These numbers cover held-out runs through ${esc(d.through)}. The test log below has later tests of other kinds; they are not part of these numbers.</span><span class="ko">이 수치는 ${esc(d.through)}까지의 held-out 세트 실행을 집계한 것입니다. 아래 테스트 로그에는 그 뒤에 한 다른 종류의 시험도 있으며, 그 시험들은 이 수치에 들어 있지 않습니다.</span>`;
          since.hidden = false;
        }).catch(() => {});

        const bars = (d.blocks || []).find((b) => b.type === 'bars' && b.variants && b.variants[0] && b.variants[0].groups);
        if (race && bars) {
          const groups = bars.variants[0].groups.slice(0, 5), seen = [], max = bars.max || 100;
          groups.forEach((g) => g.bars.forEach((x) => { if (!seen.some((s) => s.name === x.name)) seen.push(x); }));
          $('.hm-race__title', race).innerHTML = two(bars.title);
          $('.hm-race__sub', race).innerHTML = two(bars.sub);
          $('.hm-race__legend', race).innerHTML = seen.map((s) => `<span><i data-role="${esc(s.role || 'alt')}"></i>${name2(s.name)}</span>`).join('');
          let n = 0;
          $('.hm-race__list', race).innerHTML = groups.map((g) =>
            `<li class="hm-race__g"><p class="hm-race__k"><b>${esc(g.label)}</b><span>${loc(g.sub)}</span></p>${g.bars.map((x) =>
              `<div class="hm-bar" data-role="${esc(x.role || 'alt')}" style="--v:${clamp(x.v / max) * 100};--i:${n++}"><span class="hm-bar__track"><i class="hm-bar__fill"></i></span><b class="hm-bar__v">${esc(x.text)}</b></div>`).join('')}</li>`).join('');
          race.hidden = false;
          onceVisible(race, () => {
            race.classList.add('is-run');
            $$('.hm-bar__v', race).forEach((el, i) => setTimeout(() => tick(el, 1200), i * 90));
          }, { threshold: 0.3 });
        }
      })
      .catch(() => { kpiBox.dataset.state = 'failed'; });
  }
  if (!motion) return;

  /* ---------- The scan window runs like the tool: title types, counts tick, rows arrive ---------- */
  const shot = $('.hm-shot');
  if (shot) {
    const title = $('.win__bar span', shot), full = title ? title.textContent : '';
    if (title) { title.textContent = '\u00a0'; title.dataset.full = full; }
    onceVisible(shot, () => {
      const rows = $('.scan__rows', shot);
      if (rows) rows.style.setProperty('--rows-h', `${rows.offsetHeight}px`);
      shot.classList.add('is-run');
      if (title) {
        let i = 0;
        title.classList.add('is-typing');
        const type = () => { title.textContent = full.slice(0, ++i) || '\u00a0'; if (i < full.length) setTimeout(type, 22); else setTimeout(() => title.classList.remove('is-typing'), 1200); };
        type();
      }
      $$('.scan__sum b, .rel__n', shot).forEach((el, i) => setTimeout(() => tick(el, 1100), 250 + i * 110));
    }, { threshold: 0.3 });
  }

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

  /* ---------- Scroll-linked: progress bar, window tilt, statement fill, marquee ---------- */
  const bar = document.createElement('div');
  bar.className = 'hm-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const win = shot && $('.win', shot);
  const tracks = $$('.hm-marquee__track').map((el, i) => ({ el, dir: i % 2 ? -1 : 1, x: 0, half: 0 }));
  let lastY = window.scrollY, vel = 0;
  const sizeTracks = () => tracks.forEach((k) => { k.half = k.el.scrollWidth / 2; });
  tracks.forEach((k) => k.el.classList.add('is-driven'));
  sizeTracks(); addEventListener('resize', sizeTracks);
  const always = { on: true, fn: (now, dt) => {
    const y = window.scrollY, vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    vel += ((y - lastY) / Math.max(dt, 0.001) - vel) * 0.12;
    lastY = y;
    if (win) {
      const r = shot.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) win.style.setProperty('--p', clamp((vh - r.top) / (vh * 0.62)).toFixed(3));
    }
    if (statement) {
      const r = statement.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const lang = html.dataset.lang === 'ko' ? '.ko' : '.en';
        if (statement.dataset.lang !== lang) { glyphs = $$(`${lang} .fw__c`, statement); statement.dataset.lang = lang; }
        const p = clamp((vh * 0.86 - r.top) / (vh * 0.5 + r.height * 0.4)) * (glyphs.length + 6);
        for (let i = 0; i < glyphs.length; i++) glyphs[i].style.opacity = (0.16 + 0.84 * clamp(p - i)).toFixed(2);
      }
    }
    if (tracks.length && tracks[0].half) {
      const r = tracks[0].el.parentNode.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) tracks.forEach((k) => {
        k.x -= (70 + clamp(Math.abs(vel) * 0.4, 0, 1100)) * (vel < -40 ? -1 : 1) * k.dir * dt;
        if (k.x <= -k.half) k.x += k.half;
        if (k.x > 0) k.x -= k.half;
        k.el.style.transform = `translate3d(${k.x.toFixed(1)}px,0,0)`;
      });
    }
  } };
  tasks.add(always);
  wake();
})();
