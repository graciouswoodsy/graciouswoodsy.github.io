// Full-page recording traces: slow LFP waves with spikes, a soft cursor spotlight,
// a firing burst near the cursor, and an evoked response on click.
// Settings match what Grace picked in the design canvas (28 channels per 640px, intensity 0.7, radius 200).
(function () {
  var el = document.getElementById('traces');
  if (!el || !el.getContext) return;
  var ctx = el.getContext('2d');
  var body = document.body;
  var BASE = body.dataset.traces === 'faint' ? 0.16 : 0.28;
  var COLOR = '#8EC5FF', I = 0.7, SR = 200, SPOT_MAX = Math.min(1, 0.4 + 0.25 * I);
  var STEP = 3, GAP_TARGET = 22.1;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, N = 0, CH = 0, GAP = 22, Y0 = 20, dpr = 1;
  var spikes = [], events = [], m = { x: -999, y: -999 }, t = 0, raf = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.ceil(W / STEP) + 1;
    CH = Math.max(6, Math.round((H - 20) / GAP_TARGET));
    GAP = (H - 20) / CH; Y0 = GAP / 2 + 10;
    if (reduced) draw();
  }
  function slow(x, c, tt) { return Math.sin(x * 0.022 - tt * 1.6 + c * 0.35); }
  function lfp(x, c, tt) { return 5 * slow(x, c, tt) + 2.2 * Math.sin(x * 0.071 - tt * 4.1 + c * 0.6) + 1.1 * Math.sin(x * 0.19 - tt * 9 + c); }
  function fire(c, x, amp) { if (spikes.length < 1500) spikes.push({ c: c, x: x, t0: t, amp: amp }); }

  window.addEventListener('pointermove', function (e) { m = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('pointerleave', function () { m = { x: -999, y: -999 }; });
  window.addEventListener('blur', function () { m = { x: -999, y: -999 }; });
  window.addEventListener('click', function (e) {
    if (reduced) return;
    var p = { x: e.clientX, y: e.clientY };
    events.push({ cx: p.x, cy: p.y, t0: t });
    for (var c = 0; c < CH; c++) {
      var d = Math.abs(p.y - (Y0 + c * GAP)) / GAP;
      if (d > 4) continue;
      for (var k = 0; k < 2; k++) (function (c) {
        setTimeout(function () { fire(c, p.x + (Math.random() - 0.5) * 60, 7 + Math.random() * 3); }, d * 70 + Math.random() * 200);
      })(c);
    }
  });
  window.addEventListener('resize', resize);

  function draw() {
    if (!reduced) {
      for (var c = 0; c < CH; c++) {
        if (Math.random() < 0.06) { var x = Math.random() * W; if (slow(x, c, t) < -0.5) fire(c, x, 9 + Math.random() * 5); }
        var dy = Math.abs(m.y - (Y0 + c * GAP));
        if (dy < 50 && Math.random() < 0.3 * I * (1 - dy / 50)) fire(c, m.x + (Math.random() - 0.5) * 60, (5 + Math.random() * 4) * Math.min(1.5, 0.6 + 0.4 * I));
      }
      while (spikes.length && t - spikes[0].t0 > 1.4) spikes.shift();
      while (events.length && t - events[0].t0 > 2.5) events.shift();
    }
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = COLOR;
    var ys = new Float32Array(N);
    for (var c = 0; c < CH; c++) {
      var by = Y0 + c * GAP;
      for (var i = 0; i < N; i++) {
        var x = i * STEP, v = lfp(x, c, t);
        if (m.x > -900) { var ddx = x - m.x, ddy = by - m.y, g = Math.exp(-(ddx * ddx + ddy * ddy) / 12100); if (g > 0.05) v += I * g * Math.sin(x * 0.45 - t * 30 + c * 1.7); }
        for (var e = 0; e < events.length; e++) {
          var ev = events[e], tau = t - ev.t0 - Math.abs(ev.cy - by) / GAP * 0.06;
          if (tau > 0) { var dx = (x - ev.cx) / 60; v += -6 * I * Math.exp(-Math.pow((ev.cy - by) / (3 * GAP), 2)) * Math.exp(-dx * dx) * (tau / 0.25) * Math.exp(1 - tau / 0.25); }
        }
        ys[i] = by + v + (reduced ? 0 : (Math.random() - 0.5) * 0.8);
      }
      for (var s = 0; s < spikes.length; s++) {
        var sp = spikes[s]; if (sp.c !== c) continue;
        var age = t - sp.t0, sx = sp.x + age * 72, fade = 1 - age / 1.4;
        var i0 = Math.max(0, Math.floor((sx - 8) / STEP)), i1 = Math.min(N - 1, Math.ceil((sx + 14) / STEP));
        for (var j = i0; j <= i1; j++) { var u = j * STEP - sx; ys[j] += sp.amp * fade * (-Math.exp(-(u / 2.2) * (u / 2.2)) + 0.4 * Math.exp(-((u - 5) / 3.2) * ((u - 5) / 3.2))); }
      }
      var level = -1;
      for (var i = 1; i < N; i++) {
        var x = i * STEP, a = BASE;
        if (m.x > -900) { var dx2 = x - m.x, dy2 = ys[i] - m.y; a = BASE + (SPOT_MAX - BASE) * Math.exp(-(dx2 * dx2 + dy2 * dy2) / (SR * SR)); }
        var q = Math.round(a * 20);
        if (q !== level) {
          if (level >= 0) ctx.stroke();
          level = q; ctx.globalAlpha = q / 20; ctx.lineWidth = 1 + 0.3 * Math.max(0, q / 20 - BASE) / (1 - BASE);
          ctx.beginPath(); ctx.moveTo((i - 1) * STEP, ys[i - 1]);
        }
        ctx.lineTo(x, ys[i]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function tick() { t += 0.016; draw(); raf = requestAnimationFrame(tick); }
  resize();
  if (!reduced) tick();
})();
