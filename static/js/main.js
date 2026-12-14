/* MaskWM project page. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  /* ───────── Nav: border on scroll, active section ───────── */
  var nav = $('#nav');
  var links = $$('.nav nav a');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); });
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 8);
    var line = window.innerHeight * 0.4, cur = null;
    sections.forEach(function (s) { if (s && s.getBoundingClientRect().top <= line) cur = s; });
    links.forEach(function (a) { a.classList.toggle('active', !!cur && a.getAttribute('href') === '#' + cur.id); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ───────── BibTeX copy ───────── */
  var copyBtn = $('#copy-bib');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var pre = $('#bib-text');
    function done() { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1600); }
    function fallback() {
      var r = document.createRange(); r.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand('copy'); } catch (e) { /* the text stays selected for a manual copy */ }
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(done, fallback);
    else fallback();
  });

  /* ───────── Figure lightbox ───────── */
  var lb = $('#lightbox');
  if (lb && lb.showModal) {
    var lbImg = $('img', lb);
    $$('img.zoomable').forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      function open() { lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lb.showModal(); }
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    lb.addEventListener('click', function () { lb.close(); });
  }

  /* ───────── CLEVRER curves ─────────
     Per-step values for rollout steps 1..40, read from the figure in the paper.
     MaskWM's center error at step 29 is read from the line between steps 28 and 30. */
  var MODELS = {
    maskwm:     { name: 'MaskWM',     color: css('--c-maskwm') },
    slotformer: { name: 'SlotFormer', color: css('--c-slotformer') },
    ocvp:       { name: 'OCVP-Seq',   color: css('--c-ocvp') },
    cjepa:      { name: 'C-JEPA',     color: css('--c-cjepa') }
  };
  var ERR = {
    maskwm:     [0.69,0.88,1.10,1.34,1.63,2.00,2.42,2.88,3.38,3.93,4.54,5.19,5.88,6.61,7.38,8.19,9.03,9.90,10.79,11.71,12.65,13.60,14.56,15.55,16.54,17.54,18.55,19.57,20.58,21.59,22.61,23.61,24.61,25.60,26.57,27.54,28.50,29.45,30.38,31.30],
    slotformer: [6.80,9.24,12.57,15.87,18.99,21.88,24.47,26.94,29.27,31.50,33.69,35.82,37.99,40.12,42.17,44.18,46.09,47.98,49.82,51.62,53.40,55.18,56.94,58.63,60.26,61.90,63.46,64.97,66.42,67.84,69.21,70.55,71.83,73.08,74.29,75.45,76.58,77.67,78.74,79.73],
    ocvp:       [6.78,8.43,11.01,14.16,17.33,20.37,23.18,25.79,28.26,30.61,32.92,35.19,37.41,39.62,41.79,43.90,45.97,48.02,50.04,51.98,53.94,55.82,57.67,59.51,61.30,63.02,64.67,66.30,67.91,69.46,70.95,72.42,73.86,75.28,76.64,77.97,79.26,80.49,81.71,82.88],
    cjepa:      [13.51,16.03,18.71,21.46,24.07,26.54,28.91,31.21,33.27,35.09,39.95,41.87,43.54,45.25,47.01,48.71,50.49,52.27,54.01,55.60,60.12,61.86,63.38,64.85,66.38,67.83,69.33,70.76,72.13,73.36,77.35,78.77,79.93,81.06,82.16,83.20,84.24,85.22,86.16,86.95]
  };
  var IOU = {
    maskwm:     [86.68,85.23,83.68,82.10,80.49,78.74,76.96,75.14,73.29,71.40,69.41,67.43,65.46,63.53,61.62,59.75,57.93,56.20,54.55,52.96,51.45,50.01,48.64,47.35,46.10,44.93,43.80,42.74,41.74,40.80,39.90,39.05,38.25,37.50,36.78,36.10,35.46,34.85,34.29,33.76],
    slotformer: [64.71,63.72,62.41,61.00,59.49,57.94,56.38,54.77,53.11,51.43,49.73,48.07,46.40,44.77,43.19,41.67,40.20,38.79,37.45,36.16,34.96,33.83,32.77,31.77,30.83,29.94,29.11,28.32,27.57,26.88,26.22,25.62,25.05,24.52,24.03,23.56,23.13,22.73,22.36,22.02],
    ocvp:       [64.17,62.58,60.49,58.16,55.73,53.28,50.94,48.68,46.48,44.37,42.34,40.40,38.57,36.85,35.22,33.67,32.22,30.86,29.58,28.40,27.29,26.26,25.32,24.44,23.61,22.85,22.13,21.47,20.85,20.29,19.76,19.28,18.82,18.39,17.99,17.62,17.27,16.94,16.64,16.36],
    cjepa:      [57.25,55.57,53.55,51.32,49.09,46.97,44.87,42.84,40.82,38.81,34.55,33.03,31.60,30.25,29.00,27.81,26.69,25.68,24.74,23.86,21.44,20.69,20.04,19.43,18.85,18.31,17.80,17.35,16.93,16.56,15.14,14.79,14.49,14.20,13.93,13.69,13.45,13.26,13.08,12.94]
  };
  var ORDER = ['maskwm', 'slotformer', 'ocvp', 'cjepa'];

  function lineChart(root, cfg) {
    if (!root) return;
    // drawn at one of two sizes, so the text stays readable on narrow screens
    var mode = null;
    function build() {
      var narrow = root.clientWidth < 430;
      if (mode === (narrow ? "n" : "w")) return;
      mode = narrow ? "n" : "w";
      $$("svg, .tip", root).forEach(function (n) { n.parentNode.removeChild(n); });
      if (narrow) draw(350, 292, { l: 32, r: 82, t: 10, b: 42 });
      else draw(520, 318, { l: 40, r: 96, t: 10, b: 44 });
    }
    build();
    window.addEventListener("resize", build);

    function draw(W, H, m) {
    var N = 40;
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var X = function (s) { return m.l + (s - 1) / (N - 1) * iw; };
    var Y = function (v) { return m.t + ih - v / cfg.yMax * ih; };
    var series = ORDER.map(function (k) { return { key: k, name: MODELS[k].name, color: MODELS[k].color, values: cfg.data[k] }; });

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', tabindex: '0', 'aria-label': cfg.aria });
    cfg.yTicks.forEach(function (t) {
      el('line', { 'class': 'grid', x1: m.l, x2: m.l + iw, y1: Y(t), y2: Y(t) }, svg);
      el('text', { 'class': 'tick', x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end' }, svg).textContent = t;
    });
    el('line', { 'class': 'axis', x1: m.l, x2: m.l + iw, y1: Y(0), y2: Y(0) }, svg);
    [1, 10, 20, 30, 40].forEach(function (s) {
      el('line', { 'class': 'axis', x1: X(s), x2: X(s), y1: Y(0), y2: Y(0) + 4 }, svg);
      el('text', { 'class': 'tick', x: X(s), y: Y(0) + 19, 'text-anchor': 'middle' }, svg).textContent = s;
    });
    el('text', { 'class': 'axis-label', x: m.l + iw / 2, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = 'Rollout step';

    // lines: baselines first, MaskWM on top
    series.slice().reverse().forEach(function (s) {
      var d = s.values.map(function (v, i) { return (i ? 'L' : 'M') + X(i + 1).toFixed(1) + ',' + Y(v).toFixed(1); }).join('');
      el('path', { 'class': 'series' + (s.key === 'maskwm' ? ' ours' : ''), d: d, stroke: s.color }, svg);
    });

    // direct labels at the right end, moved apart where they would overlap
    var GAP = 15, labs = series.map(function (s) { return { s: s, y0: Y(s.values[N - 1]) }; }).sort(function (a, b) { return a.y0 - b.y0; });
    labs.forEach(function (l, i) { l.y = i ? Math.max(l.y0, labs[i - 1].y + GAP) : Math.max(l.y0, m.t + 4); });
    var bottom = m.t + ih - 2;
    for (var i = labs.length - 1; i >= 0; i--) {
      var lim = i === labs.length - 1 ? bottom : labs[i + 1].y - GAP;
      if (labs[i].y > lim) labs[i].y = lim;
    }
    labs.forEach(function (l) {
      var xe = X(N);
      if (Math.abs(l.y - l.y0) > 1.5) el('path', { 'class': 'leader', fill: 'none', d: 'M' + (xe + 5) + ',' + l.y0.toFixed(1) + ' L' + (xe + 11) + ',' + l.y.toFixed(1) }, svg);
      el('circle', { cx: xe, cy: l.y0, r: 3.5, fill: l.s.color, stroke: '#fff', 'stroke-width': 1.5 }, svg);
      el('text', { 'class': 'end-label' + (l.s.key === 'maskwm' ? ' ours' : ''), x: xe + 14, y: l.y + 4.3 }, svg).textContent = l.s.name;
    });

    // hover layer: crosshair, one dot per line, tooltip
    var hov = el('g', { style: 'display:none' }, svg);
    var cursor = el('line', { 'class': 'cursor', y1: m.t, y2: Y(0) }, hov);
    var dots = series.map(function (s) { return el('circle', { r: 4.5, fill: s.color, stroke: '#fff', 'stroke-width': 2 }, hov); });
    root.appendChild(svg);
    var tip = document.createElement('div');
    tip.className = 'tip';
    root.appendChild(tip);
    var cur = null;

    function show(step) {
      step = Math.max(1, Math.min(N, step));
      cur = step;
      hov.style.display = '';
      cursor.setAttribute('x1', X(step)); cursor.setAttribute('x2', X(step));
      series.forEach(function (s, i) { dots[i].setAttribute('cx', X(step)); dots[i].setAttribute('cy', Y(s.values[step - 1])); });
      tip.innerHTML = '<div class="t">Step ' + step + '</div>' + series.map(function (s) {
        return '<div class="r' + (s.key === 'maskwm' ? ' ours' : '') + '"><i style="background:' + s.color + '"></i><span>' + s.name + '</span><b>' + s.values[step - 1].toFixed(1) + cfg.unit + '</b></div>';
      }).join('');
      var r = svg.getBoundingClientRect(), rr = root.getBoundingClientRect();
      var px = r.left - rr.left + X(step) / W * r.width, tw = tip.offsetWidth;
      var left = px + 14;
      if (left + tw > rr.width - 4) left = px - tw - 14;
      tip.style.left = Math.max(4, left) + 'px';
      tip.style.top = (r.top - rr.top + (cfg.tipY || 0.06) * r.height) + 'px';
      tip.classList.add('on');
    }
    function hide() { hov.style.display = 'none'; tip.classList.remove('on'); cur = null; }
    function fromPointer(e) {
      var r = svg.getBoundingClientRect();
      show(Math.round(((e.clientX - r.left) / r.width * W - m.l) / iw * (N - 1)) + 1);
    }
    svg.addEventListener('pointermove', fromPointer);
    svg.addEventListener('pointerdown', fromPointer);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('focus', function () { if (cur === null) show(20); });
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show((cur || 20) + (e.key === 'ArrowRight' ? 1 : -1)); }
      else if (e.key === 'Home') { e.preventDefault(); show(1); }
      else if (e.key === 'End') { e.preventDefault(); show(N); }
      else if (e.key === 'Escape') hide();
    });
    }
  }

  lineChart($('#chart-clevrer-err'), {
    data: ERR, yMax: 90, yTicks: [0, 20, 40, 60, 80], unit: ' px', tipY: 0.42,
    aria: 'Line chart of mean object-center error in pixels over 40 rollout steps on CLEVRER. MaskWM stays lowest at every step and reaches about 31 px at step 40; the three baselines reach about 80 to 87 px. Use the arrow keys to read values.'
  });
  lineChart($('#chart-clevrer-iou'), {
    data: IOU, yMax: 90, yTicks: [0, 20, 40, 60, 80], unit: '%', tipY: 0.04,
    aria: 'Line chart of foreground mIoU in percent over 40 rollout steps on CLEVRER. MaskWM stays highest at every step, from about 87% at step 1 to about 34% at step 40. Use the arrow keys to read values.'
  });

  // table view of the two charts
  (function () {
    var host = $('#clevrer-values');
    if (!host) return;
    var steps = [1, 10, 20, 30, 40];
    var h = '<table class="data compact"><thead><tr><th rowspan="2" class="left">Model</th><th colspan="5" class="group">Center error (px)</th><th colspan="5" class="group">FG-mIoU (%)</th></tr><tr>';
    steps.forEach(function (s) { h += '<th>' + s + '</th>'; });
    steps.forEach(function (s, i) { h += '<th' + (i ? '' : ' class="sep"') + '>' + s + '</th>'; });
    h += '</tr></thead><tbody>';
    ['slotformer', 'ocvp', 'cjepa', 'maskwm'].forEach(function (k) {
      h += '<tr' + (k === 'maskwm' ? ' class="ours"' : '') + '><th class="left">' + MODELS[k].name + '</th>';
      steps.forEach(function (s) { h += '<td>' + ERR[k][s - 1].toFixed(2) + '</td>'; });
      steps.forEach(function (s, i) { h += '<td' + (i ? '' : ' class="sep"') + '>' + IOU[k][s - 1].toFixed(2) + '</td>'; });
      h += '</tr>';
    });
    host.innerHTML = h + '</tbody></table>';
  })();
})();
