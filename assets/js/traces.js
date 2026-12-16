// Recording traces: slow LFP waves with spikes, a soft cursor spotlight,
// a firing burst near the cursor, and an evoked response on click.
// Modes (body data-traces): "full" = whole viewport, "faint" = whole viewport at lower opacity,
// "field" = contained soft field inside the element marked [data-trace-field], fading out
// at organic edges with no outline. The cursor reveals the traces a little past the field's edge.
(function () {
  var el = document.getElementById('traces');
  if (!el || !el.getContext) return;
  var ctx = el.getContext('2d');
  var mode = document.body.dataset.traces || 'full';
  var fieldEl = mode === 'field' ? document.querySelector('[data-trace-field]') : null;
  if (mode === 'field' && !fieldEl) return;
  var FIELD = !!fieldEl;
  var BASE = mode === 'faint' ? 0.16 : FIELD ? 0.34 : 0.28;
  var COLOR = '#8EC5FF', I = 0.7, SR = FIELD ? 160 : 200, SPOT_MAX = Math.min(1, 0.4 + 0.25 * I);
  var STEP = 3, GAP_TARGET = FIELD ? 15 : 22.1;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, N = 0, CH = 0, GAP = 22, Y0 = 20, dpr = 1;
  var R = { l: 0, t: 0, w: 0, h: 0 }; // field rect in viewport coords
  var spikes = [], events = [], m = { x: -999, y: -999 }, t = 0, last = 0;

  function measure() {
    if (FIELD) {
      var b = fieldEl.getBoundingClientRect();
      if (b.width !== R.w || b.height !== R.h) {
        CH = Math.max(4, Math.round(b.height / GAP_TARGET));
        GAP = b.height / CH; Y0 = GAP / 2;
      }
      R = { l: b.left, t: b.top, w: b.width, h: b.height };
    } else {
      R = { l: 0, t: 0, w: W, h: H };
    }
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.ceil(W / STEP) + 1;
    if (!FIELD) {
      CH = Math.max(6, Math.round((H - 20) / GAP_TARGET));
      GAP = (H - 20) / CH; Y0 = GAP / 2 + 10;
    } else { R.w = -1; }
    measure();
    if (reduced) draw();
  }

  // Soft field mask: squircle falloff with a slow, low-frequency wobble so the edge reads
  // as organic rather than a box. Returns [core, wide]: core sets resting visibility,
  // wide is how far the cursor spotlight can reveal traces past the edge.
  function mask(x, y) {
    if (!FIELD) return [1, 1];
    var u = (x - (R.l + R.w / 2)) / (R.w / 2), v = (y - (R.t + R.h / 2)) / (R.h / 2);
    var th = Math.atan2(v, u);
    var d = Math.pow(Math.pow(Math.abs(u), 2.4) + Math.pow(Math.abs(v), 2.4), 1 / 2.4);
    d *= 1 + 0.09 * Math.sin(3 * th + 0.7 + t * 0.05) + 0.05 * Math.sin(5 * th + 2.1 - t * 0.04);
    return [smooth(1, 0.35, d), smooth(1.4, 0.7, d)];
  }
  function smooth(e0, e1, x) { var k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); }

  function slow(x, c, tt) { return Math.sin(x * 0.022 - tt * 1.6 + c * 0.35); }
  function lfp(x, c, tt) { return 5 * slow(x, c, tt) + 2.2 * Math.sin(x * 0.071 - tt * 4.1 + c * 0.6) + 1.1 * Math.sin(x * 0.19 - tt * 9 + c); }
  function fire(c, x, amp) { if (spikes.length < 1500) spikes.push({ c: c, x: x, t0: t, amp: amp }); }
  function chY(c) { return R.t + Y0 + c * GAP; }

  window.addEventListener('pointermove', function (e) { m = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('pointerleave', function () { m = { x: -999, y: -999 }; });
  window.addEventListener('blur', function () { m = { x: -999, y: -999 }; });
  window.addEventListener('click', function (e) {
    if (reduced) return;
    var p = { x: e.clientX, y: e.clientY };
    if (mask(p.x, p.y)[1] < 0.05) return;
    events.push({ cx: p.x, cy: p.y, t0: t });
    for (var c = 0; c < CH; c++) {
      var d = Math.abs(p.y - chY(c)) / GAP;
      if (d > 4) continue;
      for (var k = 0; k < 2; k++) (function (c) {
        setTimeout(function () { fire(c, p.x + (Math.random() - 0.5) * 60, 7 + Math.random() * 3); }, d * 70 + Math.random() * 200);
      })(c);
    }
  });
  window.addEventListener('resize', resize);
  if (FIELD) window.addEventListener('scroll', function () { if (reduced) { measure(); draw(); } }, { passive: true });

  function draw() {
    measure();
    var spot = m.x > -900;
    var x0 = FIELD ? Math.max(0, R.l - R.w * 0.25) : 0, x1 = FIELD ? Math.min(W, R.l + R.w * 1.25) : W;
    var i0 = Math.floor(x0 / STEP), i1 = Math.min(N - 1, Math.ceil(x1 / STEP));
    if (!reduced) {
      for (var c = 0; c < CH; c++) {
        var by0 = chY(c);
        if (Math.random() < 0.06) { var x = x0 + Math.random() * (x1 - x0); if (slow(x, c, t) < -0.5 && mask(x, by0)[0] > 0.3) fire(c, x, 9 + Math.random() * 5); }
        var dy = Math.abs(m.y - by0);
        if (dy < 50 && mask(m.x, by0)[1] > 0.1 && Math.random() < 0.3 * I * (1 - dy / 50)) fire(c, m.x + (Math.random() - 0.5) * 60, (5 + Math.random() * 4) * Math.min(1.5, 0.6 + 0.4 * I));
      }
      while (spikes.length && t - spikes[0].t0 > 1.4) spikes.shift();
      while (events.length && t - events[0].t0 > 2.5) events.shift();
    }
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = COLOR;
    var ys = new Float32Array(N);
    for (var c = 0; c < CH; c++) {
      var by = chY(c);
      if (by < -20 || by > H + 20) continue;
      for (var i = i0; i <= i1; i++) {
        var x = i * STEP, v = lfp(x, c, t);
        if (spot) { var ddx = x - m.x, ddy = by - m.y, g = Math.exp(-(ddx * ddx + ddy * ddy) / 12100); if (g > 0.05) v += I * g * Math.sin(x * 0.45 - t * 30 + c * 1.7); }
        for (var e = 0; e < events.length; e++) {
          var ev = events[e], tau = t - ev.t0 - Math.abs(ev.cy - by) / GAP * 0.06;
          if (tau > 0) { var dx = (x - ev.cx) / 60; v += -6 * I * Math.exp(-Math.pow((ev.cy - by) / (3 * GAP), 2)) * Math.exp(-dx * dx) * (tau / 0.25) * Math.exp(1 - tau / 0.25); }
        }
        ys[i] = by + v + (reduced ? 0 : (Math.random() - 0.5) * 0.8);
      }
      for (var s = 0; s < spikes.length; s++) {
        var sp = spikes[s]; if (sp.c !== c) continue;
        var age = t - sp.t0, sx = sp.x + age * 72, fade = 1 - age / 1.4;
        var j0 = Math.max(i0, Math.floor((sx - 8) / STEP)), j1 = Math.min(i1, Math.ceil((sx + 14) / STEP));
        for (var j = j0; j <= j1; j++) { var u = j * STEP - sx; ys[j] += sp.amp * fade * (-Math.exp(-(u / 2.2) * (u / 2.2)) + 0.4 * Math.exp(-((u - 5) / 3.2) * ((u - 5) / 3.2))); }
      }
      var level = -1;
      for (var i = i0 + 1; i <= i1; i++) {
        var x = i * STEP, mk = mask(x, by), a = BASE * mk[0];
        if (spot) { var dx2 = x - m.x, dy2 = ys[i] - m.y; a += (SPOT_MAX - BASE) * mk[1] * Math.exp(-(dx2 * dx2 + dy2 * dy2) / (SR * SR)); }
        var q = Math.round(a * 20);
        if (q !== level) {
          if (level > 0) ctx.stroke();
          level = q;
          if (q > 0) { ctx.globalAlpha = q / 20; ctx.lineWidth = 1 + 0.3 * Math.max(0, q / 20 - BASE) / (1 - BASE); ctx.beginPath(); ctx.moveTo((i - 1) * STEP, ys[i - 1]); }
        }
        if (q > 0) ctx.lineTo(x, ys[i]);
      }
      if (level > 0) ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Advance by real elapsed time so speed doesn't depend on the display's refresh rate.
  function tick(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now; t += dt; draw(); requestAnimationFrame(tick);
  }
  resize();
  if (!reduced) requestAnimationFrame(tick);
})();
