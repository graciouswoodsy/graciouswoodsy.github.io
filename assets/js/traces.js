// Recording traces: slow LFP waves with spikes, a soft cursor spotlight,
// a firing burst near the cursor, and an evoked response on click.
// Modes (page front matter `traces:`, set on body data-traces): "full" = whole viewport,
// "faint" = whole viewport at lower opacity, "field" = contained soft field inside the element
// marked [data-trace-field], fading out at organic edges with no outline, "depth" = the same field
// tilted into the screen (far rows smaller and fainter). The cursor reveals traces a little past the edge.
(function () {
  var el = document.getElementById('traces');
  if (!el || !el.getContext) return;
  var ctx = el.getContext('2d');
  var mode = document.body.dataset.traces || 'full';
  var fieldEl = mode === 'field' || mode === 'depth' ? document.querySelector('[data-trace-field]') : null;
  if ((mode === 'field' || mode === 'depth') && !fieldEl) return;
  var FIELD = !!fieldEl;
  // Field modes: the canvas lives inside the field element and scrolls with the page like an
  // image, so it never has to chase the scroll position (that lagged and jumped on phones).
  // It spans the viewport width and extends PAD px above and below the field.
  var PAD = 90;
  if (FIELD) { fieldEl.appendChild(el); el.classList.add('in-field'); }
  // Depth: rows lie on a plane tilted away from the viewer (far rows at the top, smaller and fainter).
  var PERSP = FIELD && mode === 'depth';
  var Z_FAR = 3.2, XOFF = 0;
  var BASE = mode === 'faint' ? 0.16 : PERSP ? 0.69 : FIELD ? 0.34 : 0.28;
  var COLOR = getComputedStyle(document.documentElement).getPropertyValue('--traces').trim(), I = 0.7, SR = FIELD ? 160 : 200, SPOT_MAX = PERSP ? 0.95 : Math.min(1, 0.4 + 0.25 * I);
  var STEP = 3, GAP_TARGET = FIELD ? 15 : 22.1;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, N = 0, CH = 0, GAP = 22, Y0 = 20, dpr = 1;
  var R = { l: 0, t: 0, w: 0, h: 0 }; // field rect in viewport coords
  var spikes = [], events = [], m = { x: -999, y: -999 }, mc = { x: -999, y: -999 }, t = 0, last = 0;
  var sizeKey = '';

  // Canvas coordinates: in field modes, (0, 0) is the canvas's top-left corner (viewport left
  // edge, PAD above the field); otherwise it is the viewport.
  function resize() {
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var b = FIELD ? fieldEl.getBoundingClientRect() : null;
    var w = vw, h = FIELD ? b.height + 2 * PAD : window.innerHeight;
    var d = Math.min(2, window.devicePixelRatio || 1);
    // Phones report a resize whenever the address bar grows or shrinks. In field modes only a
    // real change in width or field size matters, so skip everything else.
    var key = [w, h, d, FIELD ? Math.round(b.left) : 0].join(',');
    if (key === sizeKey) return;
    sizeKey = key; dpr = d; W = w; H = h;
    el.style.width = W + 'px'; el.style.height = H + 'px';
    el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.ceil(W * 3 / STEP) + 2;
    if (FIELD) {
      el.style.left = (-b.left) + 'px'; el.style.top = (-PAD) + 'px';
      R = { l: b.left, t: PAD, w: b.width, h: b.height };
      CH = Math.max(4, Math.round(b.height / GAP_TARGET));
      GAP = b.height / CH; Y0 = GAP / 2;
    } else {
      R = { l: 0, t: 0, w: W, h: H };
      CH = Math.max(6, Math.round((H - 20) / GAP_TARGET));
      GAP = (H - 20) / CH; Y0 = GAP / 2 + 10;
    }
    if (reduced) draw();
  }
  // Pointer position in canvas coordinates.
  function local(x, y) {
    if (x < -900) return { x: -999, y: -999 };
    if (!FIELD) return { x: x, y: y };
    var r = el.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top };
  }

  // Soft field mask: squircle falloff with a slow, low-frequency wobble so the edge reads
  // as organic rather than a box. Returns [core, wide]: core sets resting visibility,
  // wide is how far the cursor spotlight can reveal traces past the edge.
  function mask(x, y) {
    if (!FIELD) return [1, 1];
    var u = (x - (R.l + R.w / 2)) / (PERSP ? R.w * 1.15 : R.w / 2), v = (y - (R.t + R.h / 2)) / (R.h / 2);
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
  // Row projection: returns [screenY, scale] for a world row at y.
  var S_FAR = 1 / Z_FAR;
  function rowProj(y) {
    if (!PERSP) return [y, 1];
    var r = Math.min(1, Math.max(0, (y - R.t) / R.h)), z = Z_FAR + (1 - Z_FAR) * r, sc = 1 / z;
    return [R.t + R.h * (sc - S_FAR) / (1 - S_FAR), sc];
  }
  function cxField() { return R.l + R.w / 2; }
  // Interaction works on the plane, not the screen: each row has a depth coordinate (in near-row
  // pixels), and the cursor is unprojected onto the plane, so the spotlight, bursts and click
  // response stay round on the plane and shrink with distance on screen.
  function depthK() { return R.h / (1 - S_FAR); }
  function rowDepth(c) { if (!PERSP) return chY(c); return K_D / rowProj(chY(c))[1]; }
  function mouseWorld(px, py) {
    if (!PERSP) return { x: px, d: py };
    var sc = Math.max(0.05, S_FAR + (py - R.t) / R.h * (1 - S_FAR));
    return { x: cxField() + (px - cxField()) / sc, d: K_D / sc };
  }
  var K_D = 1, ROW_D = 22;

  window.addEventListener('pointermove', function (e) { mc = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('pointerleave', function () { mc = { x: -999, y: -999 }; });
  window.addEventListener('blur', function () { mc = { x: -999, y: -999 }; });
  window.addEventListener('click', function (e) {
    if (reduced) return;
    var p = local(e.clientX, e.clientY);
    if (!PERSP && mask(p.x, p.y)[1] < 0.05) return;
    if (PERSP && (p.x < R.l - 40 || p.x > R.l + R.w + 40 || p.y < R.t - 40 || p.y > R.t + R.h + 40)) return;
    var pw = mouseWorld(p.x, p.y);
    events.push({ wx: pw.x, wd: pw.d, t0: t });
    for (var c = 0; c < CH; c++) {
      var d = Math.abs(pw.d - rowDepth(c)) / ROW_D;
      if (d > 4) continue;
      var wx = pw.x;
      for (var k = 0; k < 2; k++) (function (c, wx) {
        setTimeout(function () { fire(c, wx + (Math.random() - 0.5) * 60, 7 + Math.random() * 3); }, d * 70 + Math.random() * 200);
      })(c, wx);
    }
  });
  window.addEventListener('resize', resize);
  if (FIELD && window.ResizeObserver) new ResizeObserver(resize).observe(fieldEl);

  function draw() {
    m = local(mc.x, mc.y);
    var spot = m.x > -900;
    K_D = PERSP ? depthK() : 1;
    ROW_D = PERSP ? K_D * (Z_FAR - 1) / Math.max(1, CH - 1) : GAP;
    var mw = mouseWorld(m.x, m.y);
    var x0 = PERSP ? cxField() - R.w * 1.3 : FIELD ? Math.max(0, R.l - R.w * 0.25) : 0;
    var x1 = PERSP ? cxField() + R.w * 1.3 : FIELD ? Math.min(W, R.l + R.w * 1.25) : W;
    XOFF = PERSP ? x0 : 0;
    var i0 = Math.max(0, Math.floor((x0 - XOFF) / STEP)), i1 = Math.min(N - 1, Math.ceil((x1 - XOFF) / STEP));
    if (!reduced) {
      for (var c = 0; c < CH; c++) {
        var by0 = chY(c);
        if (Math.random() < 0.06) { var x = x0 + Math.random() * (x1 - x0); if (slow(x, c, t) < -0.5 && mask(x, by0)[0] > 0.3) fire(c, x, 9 + Math.random() * 5); }
        var dy = Math.abs(mw.d - rowDepth(c)), lim = PERSP ? 2.2 * ROW_D : 50;
        if (spot && dy < lim && mask(mw.x, by0)[1] > 0.1 && Math.random() < 0.3 * I * (1 - dy / lim)) fire(c, mw.x + (Math.random() - 0.5) * 60, (5 + Math.random() * 4) * Math.min(1.5, 0.6 + 0.4 * I));
      }
      while (spikes.length && t - spikes[0].t0 > 1.4) spikes.shift();
      while (events.length && t - events[0].t0 > 2.5) events.shift();
    }
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = COLOR;
    var ys = new Float32Array(N), xs = new Float32Array(N), cx = cxField();
    for (var c = 0; c < CH; c++) {
      var wy = chY(c), pr = rowProj(wy), by = pr[0], sc = pr[1], rd = rowDepth(c), mdd = rd - mw.d;
      if (by < -20 || by > H + 20) continue;
      for (var i = i0; i <= i1; i++) {
        var x = XOFF + i * STEP, X = PERSP ? cx + (x - cx) * sc : x, v = lfp(x, c, t);
        xs[i] = X;
        if (spot) { var ddx = x - mw.x, ddy = mdd, g = Math.exp(-(ddx * ddx + ddy * ddy) / 12100); if (g > 0.05) v += I * g * Math.sin(x * 0.45 - t * 30 + c * 1.7); }
        for (var e = 0; e < events.length; e++) {
          var ev = events[e], rows = (ev.wd - rd) / ROW_D, tau = t - ev.t0 - Math.abs(rows) * 0.06;
          if (tau > 0) { var dx = (x - ev.wx) / 60; v += -6 * I * Math.exp(-Math.pow(rows / 3, 2)) * Math.exp(-dx * dx) * (tau / 0.25) * Math.exp(1 - tau / 0.25); }
        }
        ys[i] = v + (reduced ? 0 : (Math.random() - 0.5) * 0.8);
      }
      for (var s = 0; s < spikes.length; s++) {
        var sp = spikes[s]; if (sp.c !== c) continue;
        var age = t - sp.t0, sx = sp.x + age * 72, fade = 1 - age / 1.4;
        var j0 = Math.max(i0, Math.floor((sx - 8 - XOFF) / STEP)), j1 = Math.min(i1, Math.ceil((sx + 14 - XOFF) / STEP));
        for (var j = j0; j <= j1; j++) { var u = XOFF + j * STEP - sx; ys[j] += sp.amp * fade * (-Math.exp(-(u / 2.2) * (u / 2.2)) + 0.4 * Math.exp(-((u - 5) / 3.2) * ((u - 5) / 3.2))); }
      }
      for (var i = i0; i <= i1; i++) ys[i] = by + ys[i] * (PERSP ? 0.35 + 0.65 * sc : 1);
      var fog = PERSP ? 0.4 + 0.6 * (sc - S_FAR) / (1 - S_FAR) : 1, lw = PERSP ? 0.7 + 0.8 * sc : 1;
      var level = -1;
      for (var i = i0 + 1; i <= i1; i++) {
        var x = XOFF + i * STEP, X = xs[i], mk = mask(x, wy), a = BASE * mk[0] * fog;
        if (spot) { var dx2 = x - mw.x, dy2 = PERSP ? mdd : ys[i] - m.y; a += (SPOT_MAX - BASE) * mk[1] * fog * Math.exp(-(dx2 * dx2 + dy2 * dy2) / (SR * SR)); }
        var q = Math.round(a * 20);
        if (q !== level) {
          if (level > 0) ctx.stroke();
          level = q;
          if (q > 0) { ctx.globalAlpha = q / 20; ctx.lineWidth = lw + 0.3 * Math.max(0, q / 20 - BASE) / (1 - BASE); ctx.beginPath(); ctx.moveTo(xs[i - 1], ys[i - 1]); }
        }
        if (q > 0) ctx.lineTo(X, ys[i]);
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
  // Fade in on load instead of popping in.
  draw();
  requestAnimationFrame(function () { el.classList.add('on'); });
  if (!reduced) requestAnimationFrame(tick);
})();
