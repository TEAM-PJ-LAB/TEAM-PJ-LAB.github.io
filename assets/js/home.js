/* =========================================================
   Team PJ — home page motion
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
    $$('.hm-display, .hm .section__title').forEach((el) => split(el, 'w'));
    $$('.hm-stage__title, .hm-contact__title').forEach((el) => split(el, 'c'));
    $$('.hm .tech, .hm .timeline, .hm .posts, .hm .decks, .hm-points').forEach((el) => el.classList.add('hm-stagger'));
  }

  /* ---------- Hero emblem: scattered points assemble into the PJ mark ---------- */
  const emblem = $('.hm-emblem');
  if (emblem && motion) {
    const ctx = emblem.getContext('2d');
    const img = new Image();
    const P = [];
    let W = 0, H = 0, dpr = 1, size = 3, born = 0, ready = false;
    const pointer = { x: -999, y: -999, live: false };
    const sample = () => {
      const G = 56, off = document.createElement('canvas');
      off.width = off.height = G;
      const o = off.getContext('2d', { willReadFrequently: true });
      o.drawImage(img, 0, 0, G, G);
      const d = o.getImageData(0, 0, G, G).data, pts = [];
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
        const k = (y * G + x) * 4;
        if (d[k + 3] > 120) pts.push({ gx: x / G, gy: y / G, hot: d[k] - d[k + 2] > 90 });
      }
      return { pts, G };
    };
    let model = null;
    const layout = () => {
      const r = emblem.getBoundingClientRect();
      if (!r.width || !model) return false;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      emblem.width = Math.round(W * dpr); emblem.height = Math.round(H * dpr);
      const L = Math.min(W, H) * 0.86, ox = (W - L) / 2, oy = (H - L) / 2;
      size = Math.max(1.5, Math.round((L / model.G) * 0.74 * dpr) / dpr);
      model.pts.forEach((p, i) => {
        const q = P[i] || (P[i] = { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, wait: 0.25 + Math.random() * 0.9 });
        q.tx = ox + p.gx * L; q.ty = oy + p.gy * L; q.hot = p.hot;
      });
      return true;
    };
    const draw = (now, dt) => {
      const t = (now - born) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const wave = (t % 7) / 7;                    // a slow diagonal ripple every 7 s
      ctx.globalAlpha = clamp(t / 0.6);
      const near = pointer.live;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? '#FE682A' : '#242423';
        ctx.beginPath();
        for (let i = 0; i < P.length; i++) {
          const p = P[i];
          if (p.hot !== !!pass) continue;
          if (t > p.wait) {
            const dw = (p.tx + p.ty) / (W + H) - wave * 1.6 + 0.3;
            const lift = Math.exp(-dw * dw * 90) * 5;
            p.vx = (p.vx + (p.tx - p.x) * 70 * dt) * 0.84;
            p.vy = (p.vy + (p.ty - lift - p.y) * 70 * dt) * 0.84;
          } else { p.vx *= 0.995; p.vy *= 0.995; }
          if (near) {
            const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
            if (d2 < 6400) { const f = (1 - d2 / 6400) * 900 * dt / (Math.sqrt(d2) + 8); p.vx += dx * f; p.vy += dy * f; }
          }
          p.x += p.vx * dt; p.y += p.vy * dt;
          // snap to the device pixel grid so settled points stay crisp; one path per colour keeps this cheap
          ctx.rect(Math.round((p.x - size / 2) * dpr) / dpr, Math.round((p.y - size / 2) * dpr) / dpr, size, size);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const init = () => {
      if (ready || !model || !layout()) return;
      ready = true;
      born = performance.now() + 250;
      whileVisible(emblem, (now, dt) => draw(Math.max(now, born), dt));
      wake();
    };
    img.onload = () => { model = sample(); init(); };
    img.src = '/assets/brand/pj-logo.svg';
    emblem.addEventListener('pointermove', (e) => { const r = emblem.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.live = true; });
    emblem.addEventListener('pointerleave', () => { pointer.live = false; });
    emblem.addEventListener('click', () => { P.forEach((p) => { const a = Math.random() * 6.28, s = 260 + Math.random() * 520; p.vx += Math.cos(a) * s; p.vy += Math.sin(a) * s; }); });
    let rz = 0;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ready) layout(); else init(); }, 150); });
  }

  /* ---------- Stage backdrop: lanes with pulses travelling down, like fixes being carried across ---------- */
  const flow = $('.hm-flow');
  if (flow && motion) {
    const ctx = flow.getContext('2d');
    let W = 0, H = 0, dpr = 1, lanes = [], pulses = [];
    const layout = () => {
      const r = flow.getBoundingClientRect();
      dpr = 1;                                   // thin lines: 1x keeps this large canvas cheap
      W = r.width; H = r.height;
      flow.width = Math.round(W * dpr); flow.height = Math.round(H * dpr);
      const gap = W < 700 ? 56 : 88, n = Math.ceil(W / gap);
      lanes = Array.from({ length: n }, (_, i) => Math.round((i + 0.5) * (W / n)) + 0.5);
      pulses = Array.from({ length: Math.max(6, Math.round(n * 0.7)) }, () => spawn(true));
    };
    const spawn = (anywhere) => ({
      x: lanes[Math.floor(Math.random() * lanes.length)], y: anywhere ? Math.random() * H : -160,
      len: 70 + Math.random() * 130, v: 90 + Math.random() * 210, hot: Math.random() < 0.38,
    });
    layout();
    whileVisible(flow, (now, dt) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.055)';
      lanes.forEach((x) => ctx.fillRect(x, 0, 1, H));
      pulses.forEach((p, i) => {
        p.y += p.v * dt;
        if (p.y - p.len > H) pulses[i] = spawn(false);
        const g = ctx.createLinearGradient(0, p.y - p.len, 0, p.y);
        const c = p.hot ? '254,104,42' : '255,255,255';
        g.addColorStop(0, `rgba(${c},0)`);
        g.addColorStop(1, `rgba(${c},${p.hot ? 0.7 : 0.3})`);
        ctx.fillStyle = g;
        ctx.fillRect(p.x - 0.5, p.y - p.len, 2, p.len);
        ctx.fillStyle = `rgba(${c},${p.hot ? 0.95 : 0.5})`;
        ctx.fillRect(p.x - 2, p.y - 2, 5, 5);
      });
    }, '0px');
    let rz = 0;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 150); });
  }

  /* ---------- Live product numbers and the comparison chart, read from the file /live/ renders ---------- */
  const kpiBox = $('[data-kpis]'), race = $('[data-race]');
  if (kpiBox) {
    fetch(kpiBox.dataset.kpis, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => {
        $('.hm-kpis__grid', kpiBox).innerHTML = d.kpis.slice(0, 4).map((k) =>
          `<li><b class="hm-kpi__v">${esc(k.value)}</b><p class="hm-kpi__k">${two(k.label)}</p><p class="hm-kpi__s">${two(k.note)}</p></li>`).join('');
        const scope = $('[data-kpis-scope]', kpiBox), day = String(d.updated || '').slice(0, 10);
        if (scope) scope.innerHTML = `${two(d.kpi_scope)}${day ? ` · <span class="en">updated ${esc(day)}</span><span class="ko">${esc(day)} 갱신</span>` : ''}`;
        kpiBox.dataset.state = 'ready';
        onceVisible(kpiBox, () => $$('.hm-kpi__v', kpiBox).forEach((el) => tick(el)), { threshold: 0.35 });

        const bars = (d.blocks || []).find((b) => b.type === 'bars' && b.variants && b.variants[0] && b.variants[0].groups);
        if (race && bars) {
          const groups = bars.variants[0].groups.slice(0, 5), seen = [], max = bars.max || 100;
          groups.forEach((g) => g.bars.forEach((x) => { if (!seen.some((s) => s.name === x.name)) seen.push(x); }));
          $('.hm-race__title', race).innerHTML = two(bars.title);
          $('.hm-race__sub', race).innerHTML = two(bars.sub);
          $('.hm-race__legend', race).innerHTML = seen.map((s) => `<span><i data-role="${esc(s.role || 'alt')}"></i>${esc(s.name)}</span>`).join('');
          let n = 0;
          $('.hm-race__list', race).innerHTML = groups.map((g) =>
            `<li class="hm-race__g"><p class="hm-race__k"><b>${esc(g.label)}</b><span>${two(g.sub)}</span></p>${g.bars.map((x) =>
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
      shot.classList.add('is-run');
      if (title) {
        let i = 0;
        title.classList.add('is-typing');
        const type = () => { title.textContent = full.slice(0, ++i) || '\u00a0'; if (i < full.length) setTimeout(type, 22); else setTimeout(() => title.classList.remove('is-typing'), 1200); };
        type();
      }
      $$('.scan__sum b', shot).forEach((el, i) => setTimeout(() => tick(el, 1100), 250 + i * 110));
    }, { threshold: 0.3 });
  }

  /* ---------- One real fix travels the rail: fail upstream, ported, checked, booted ---------- */
  const pipe = $('.hm-pipe');
  if (pipe) {
    const items = $$('.hm-pipe__steps li', pipe), token = $('.hm-pipe__token', pipe);
    const hold = [700, 1900, 1500, 1300, 1300, 3200];   // ms spent before each step, then on the stamp
    let step = -1, timer = 0, live = false;
    const place = (i) => { if (token && items[i]) token.style.setProperty('--x', items[i].offsetLeft); };
    const go = () => {
      if (!live) return;
      step += 1;
      if (step > 5) { step = 0; items.forEach((li) => li.classList.remove('is-on')); pipe.removeAttribute('data-step'); place(0); timer = setTimeout(go, 600); step = 0; return; }
      if (step === 0) { place(0); timer = setTimeout(go, hold[0]); return; }
      pipe.dataset.step = step;
      if (step <= 4) { place(step - 1); setTimeout(() => { if (items[step - 1] && Number(pipe.dataset.step) >= step) items[step - 1].classList.add('is-on'); }, 820); }
      timer = setTimeout(go, hold[step]);
    };
    new IntersectionObserver((es) => {
      live = es[es.length - 1].isIntersecting;
      clearTimeout(timer);
      if (live) timer = setTimeout(go, 200);
    }, { threshold: 0.35 }).observe(pipe);
    addEventListener('resize', () => place(Math.max(0, Math.min(3, step - 1))));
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
  const track = $('.hm-marquee__track');
  let mx = 0, lastY = window.scrollY, vel = 0, half = 0;
  if (track) { track.classList.add('is-driven'); half = track.scrollWidth / 2; addEventListener('resize', () => { half = track.scrollWidth / 2; }); }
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
    if (track && half) {
      const r = track.parentNode.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        mx -= (64 + clamp(Math.abs(vel) * 0.35, 0, 900)) * (vel < -40 ? -1 : 1) * dt;
        if (mx <= -half) mx += half;
        if (mx > 0) mx -= half;
        track.style.transform = `translate3d(${mx.toFixed(1)}px,0,0)`;
      }
    }
  } };
  tasks.add(always);
  wake();
})();
