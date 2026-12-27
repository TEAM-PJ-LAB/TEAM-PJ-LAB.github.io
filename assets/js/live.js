/* Live results: renders every /live/data/*.json (schema 1) the product repositories publish. No dependencies. */
(function () {
  'use strict';
  var files = window.PJ_LIVE || [];
  var body = document.getElementById('lvBody');
  var tabs = document.getElementById('lvTabs');
  if (!body) return;

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ESC[c]; }); }
  function tx(v) {
    if (v && typeof v === 'object') return '<span class="en">' + esc(v.en) + '</span><span class="ko">' + esc(v.ko || v.en) + '</span>';
    return esc(v);
  }
  function both(en, ko) { return tx({ en: en, ko: ko }); }
  function num(n) { return typeof n === 'number' ? n.toLocaleString('en-US') : esc(n); }

  var BETTER = { high: both('Higher is better.', '높을수록 좋습니다.'), low: both('Lower is better.', '낮을수록 좋습니다.') };

  function caption(b) {
    return '<figcaption><p class="lv-card__title">' + tx(b.title) + '</p>' +
      (b.sub || b.better ? '<p class="lv-card__sub">' + tx(b.sub) + (b.better ? ' ' + BETTER[b.better] : '') + '</p>' : '') + '</figcaption>';
  }

  function legend(items) {
    return '<p class="lv-legend">' + items.map(function (s) {
      return '<span><i class="lv-sw lv-bar--' + esc(s.role || 'alt') + '"></i>' + tx(s.name) + '</span>';
    }).join('') + '</p>';
  }

  var FOLD = 5;
  function bars(b) {
    var max = b.max || 0, seen = {}, series = [];
    b.variants.forEach(function (v) {
      v.groups.forEach(function (g) {
        g.bars.forEach(function (x) {
          if (!b.max && x.v > max) max = x.v;
          if (!seen[x.name]) { seen[x.name] = 1; series.push(x); }
        });
      });
    });
    var seg = b.variants.length > 1 ? '<div class="lv-seg" role="group">' + b.variants.map(function (v, i) {
      return '<button type="button" data-variant="' + i + '" aria-pressed="' + (i === 0) + '">' + tx(v.label) + '</button>';
    }).join('') + '</div>' : '';
    var panes = b.variants.map(function (v, i) {
      return '<div class="lv-groups" data-pane="' + i + '"' + (i ? ' hidden' : '') + '>' + v.groups.map(function (g, k) {
        return '<div class="lv-group"' + (k >= FOLD ? ' data-extra' : '') + '><p class="lv-group__k"><b>' + esc(g.label) + '</b>' +
          (g.sub ? '<small>' + tx(g.sub) + '</small>' : '') + '</p>' + g.bars.map(function (x) {
            var w = max ? Math.max(x.v > 0 ? 0.8 : 0, Math.min(100, 100 * x.v / max)) : 0;
            return '<div class="lv-row" tabindex="0" data-tip="' + esc(x.tip || x.name + ': ' + x.text) + '"><span class="lv-row__n">' + esc(x.name) +
              '</span><span class="lv-track"><i class="lv-bar lv-bar--' + esc(x.role || 'alt') + '" style="width:' + w.toFixed(2) + '%"></i></span><b>' + esc(x.text) + '</b></div>';
          }).join('') + '</div>';
      }).join('') + '</div>';
    }).join('');
    var n = b.variants[0].groups.length;
    var more = n > FOLD ? '<button type="button" class="lv-more" aria-expanded="false">' + both('Show all ' + n, n + '개 모두 보기') + '</button>' : '';
    return '<figure class="lv-card lv-fold">' + caption(b) + seg + (series.length > 1 ? legend(series) : '') + panes + more + '</figure>';
  }

  function line(b) {
    var W = 720, H = 300, L = 40, R = 16, T = 14, B = 30;
    var pts = [];
    b.series.forEach(function (s) { s.points.forEach(function (p) { pts.push(Date.parse(p.t + 'Z')); }); });
    if (!pts.length) return '';
    var t0 = Math.min.apply(null, pts), t1 = Math.max.apply(null, pts), top = b.max || 100;
    if (t1 === t0) t1 = t0 + 1;
    function X(t) { return L + (W - L - R) * (Date.parse(t + 'Z') - t0) / (t1 - t0); }
    function Y(v) { return T + (H - T - B) * (1 - v / top); }
    var g = '';
    for (var i = 0; i <= 4; i++) {
      var v = top * i / 4, y = Y(v).toFixed(1);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="lv-grid"/><text x="' + (L - 8) + '" y="' + y + '" class="lv-tick" text-anchor="end" dominant-baseline="middle">' + Math.round(v) + '</text>';
    }
    for (var k = 0; k <= 4; k++) {
      var d = new Date(t0 + (t1 - t0) * k / 4), x = (L + (W - L - R) * k / 4).toFixed(1);
      g += '<text x="' + x + '" y="' + (H - 8) + '" class="lv-tick" text-anchor="' + (k === 0 ? 'start' : k === 4 ? 'end' : 'middle') + '">' + d.toISOString().slice(5, 10) + '</text>';
    }
    b.series.forEach(function (s) {
      if (!s.points.length) return;
      var role = esc(s.role || 'alt');
      g += '<polyline class="lv-line lv-line--' + role + '" points="' + s.points.map(function (p) { return X(p.t).toFixed(1) + ',' + Y(p.v).toFixed(1); }).join(' ') + '"/>';
      s.points.forEach(function (p) {
        var cx = X(p.t).toFixed(1), cy = Y(p.v).toFixed(1);
        g += '<circle class="lv-dot lv-dot--' + role + '" cx="' + cx + '" cy="' + cy + '" r="4"/><circle class="lv-hit" tabindex="0" cx="' + cx + '" cy="' + cy + '" r="11" data-tip="' + esc(p.t.replace('T', ' ') + ' UTC · ' + p.tip) + '"/>';
      });
    });
    return '<figure class="lv-card lv-card--wide">' + caption(b) + legend(b.series) +
      '<svg class="lv-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(b.title && b.title.en || '') + '">' + g + '</svg></figure>';
  }

  function table(b) {
    var head = '<tr>' + b.columns.map(function (c) { return '<th scope="col">' + tx(c) + '</th>'; }).join('') + '</tr>';
    var rows = b.rows.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td' + (typeof c === 'number' ? ' class="lv-num"' : '') + '>' + num(c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    var t = '<div class="lv-tablewrap" tabindex="0" role="region" aria-label="Data table"><table class="lv-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
    if (b.collapsed) return '<details class="lv-card lv-card--wide lv-details"><summary>' + tx(b.title) + ' <small>(' + b.rows.length + ')</small></summary>' + t + '</details>';
    return '<figure class="lv-card lv-card--wide">' + caption(b) + t + '</figure>';
  }

  var RENDER = { bars: bars, line: line, table: table };

  function list(title, items) {
    if (!items || !items.length) return '';
    return '<div><h3 class="sub-head">' + title + '</h3><ul class="lv-list">' + items.map(function (x) { return '<li>' + tx(x) + '</li>'; }).join('') + '</ul></div>';
  }

  function product(d) {
    var src = d.source || {};
    var meta = [both('Updated ' + d.updated.replace('T', ' ').replace('Z', ' UTC'), d.updated.replace('T', ' ').replace('Z', ' UTC') + ' 갱신')];
    if (d.through) meta.push(both('data through ' + d.through, d.through + '까지의 데이터'));
    if (src.repo) meta.push(esc(src.repo) + (src.commit ? ' @ ' + esc(src.commit) : '') + (src.private ? ' ' + both('(private)', '(비공개)') : ''));
    (d.facts || []).forEach(function (f) { meta.push(tx(f)); });
    var kpis = (d.kpis || []).map(function (k) {
      return '<div class="lv-kpi"><b>' + esc(k.value) + '</b><span>' + tx(k.label) + '</span>' + (k.note ? '<small>' + tx(k.note) + '</small>' : '') + '</div>';
    }).join('');
    return '<article class="lv-product" id="' + esc(d.id) + '">' +
      '<div class="section__head"><p class="eyebrow">' + both('Updated automatically', '자동 갱신') + '</p><h2 class="section__title">' + esc(d.name) + '</h2>' +
      (d.tagline ? '<p class="section__lead">' + tx(d.tagline) + '</p>' : '') + '<p class="lv-meta">' + meta.join(' · ') + '</p></div>' +
      (kpis ? (d.kpi_scope ? '<p class="lv-scope">' + tx(d.kpi_scope) + '</p>' : '') + '<div class="lv-kpis">' + kpis + '</div>' : '') +
      '<div class="lv-cards">' + (d.blocks || []).map(function (b) { return RENDER[b.type] ? RENDER[b.type](b) : ''; }).join('') + '</div>' +
      '<div class="lv-notes">' + list(both('How this is measured', '측정 방법'), d.method) + list(both('Limits', '한계'), d.limits) + '</div></article>';
  }

  function show(id) {
    var arts = body.querySelectorAll('.lv-product'), hit = false;
    arts.forEach(function (a) { var on = a.id === id; a.hidden = !on; hit = hit || on; });
    if (!hit && arts.length) { arts[0].hidden = false; id = arts[0].id; }
    tabs.querySelectorAll('button').forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.id === id)); });
  }

  var tip = document.createElement('div');
  tip.className = 'tip';
  document.body.appendChild(tip);
  function tipOn(e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) return;
    tip.textContent = el.getAttribute('data-tip');
    var r = el.getBoundingClientRect();
    tip.classList.add('is-show');
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, (e.clientX || r.left + r.width / 2) - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  }
  function tipOff() { tip.classList.remove('is-show'); }
  body.addEventListener('mouseover', tipOn);
  body.addEventListener('focusin', tipOn);
  body.addEventListener('mouseout', tipOff);
  body.addEventListener('focusout', tipOff);

  body.addEventListener('click', function (e) {
    var seg = e.target.closest('.lv-seg button'), more = e.target.closest('.lv-more');
    if (seg) {
      var card = seg.closest('.lv-card');
      card.querySelectorAll('.lv-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === seg)); });
      card.querySelectorAll('.lv-groups').forEach(function (p) { p.hidden = p.dataset.pane !== seg.dataset.variant; });
    } else if (more) {
      var open = more.closest('.lv-card').classList.toggle('lv-fold') === false;
      more.setAttribute('aria-expanded', String(open));
      more.innerHTML = open ? both('Show fewer', '접기') : both('Show all', '모두 보기');
    }
  });
  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (t) { history.replaceState(null, '', '#' + t.dataset.id); show(t.dataset.id); }
  });

  Promise.all(files.map(function (f) {
    return fetch(f).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  })).then(function (all) {
    var data = all.filter(function (d) { return d && d.schema === 1 && d.id; })
      .sort(function (a, b) { return (a.rank || 99) - (b.rank || 99) || a.name.localeCompare(b.name); });
    if (!data.length) { body.innerHTML = '<p class="lv-wait">' + both('No published data yet.', '아직 게시된 데이터가 없습니다.') + '</p>'; return; }
    body.innerHTML = data.map(product).join('');
    if (data.length > 1) {
      tabs.innerHTML = data.map(function (d) { return '<button type="button" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>'; }).join('');
      tabs.hidden = false;
    }
    show(location.hash.slice(1) || data[0].id);
  });
})();
