/*
 * C-MORE Christmas decorations, paper cut-out style.
 *
 * Adds, without touching the page's own markup or styles:
 *   1. falling paper snowflakes, behind the content and in front of the sphere
 *   2. snow on top of the header logo
 *   3. snow piled in the two corners of the header divider
 *   4. a string of mixed paper lights hanging from the divider, gently flickering
 *   5. a candy cane (left) and a gingerbread man (right) hanging under the divider
 *
 * To remove after Christmas: delete this file and its <script> tag. Nothing else depends on it.
 * It also switches itself off from CFG.until onwards.
 */
(function () {
  'use strict';

  var CFG = {
    until: '2027-01-07',                 // decorations stop showing from this date (set to '' to never stop)
    header: 'header',                    // the sticky header; its bottom border is "the divider"
    logo: 'header a',                    // the logo link (a CSS background image)
    snowLayers: '#sphere',               // snow is drawn directly above these background canvases
    snowSections: '.how-pin, #alma, #clients, #awards, .mesh-field', // sections with their own background: snow goes above the background, below the content
    darkSections: '.how-pin, .mesh-field',
    darkOpacity: 0.8,                    // snow layer strength on the dark sections
    growMs: 5000                         // how long the settled snow takes to build up
  };

  if (CFG.until && new Date() >= new Date(CFG.until)) return;
  if (window.__xmas) return;

  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INK = 'rgba(52,52,52,';           // shadow colour (brand graphite)
  var TWINE = '#a58a6a';
  var stops = [];                        // teardown functions, one per piece
  var R = function (a, b) { return a + Math.random() * (b - a); };

  function positioned(el) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; }
  function canvas(css) {
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = css + ';pointer-events:none'; return cv;
  }
  // settled snow grows from nothing to full depth, then stays (or appears at once with reduced motion)
  function grow(build, alive) {
    if (still) { build(1); return function () {}; }
    var raf, t0 = performance.now();
    (function step(now) {
      var p = Math.min(1, (now - t0) / CFG.growMs); build(1 - Math.pow(1 - p, 2));
      if (p < 1 && alive()) raf = requestAnimationFrame(step);
    })(t0);
    return function () { cancelAnimationFrame(raf); };
  }

  /* ---------------------------------------------------------------- 1. falling snowflakes */
  function snowfall() {
    if (still) return;
    var views = [], flakes = [], master = document.createElement('canvas'), mctx = master.getContext('2d');
    var raf, W = 0, H = 0, dpr = 1, last = 0, n = 0;
    // Three classic snowflake shapes: one arm, repeated six times, with V-shaped side branches at 60 degrees.
    // b: branches [position along the arm, length]; hex: small centre hexagon
    var SHAPES = [
      { b: [[.48, .32], [.76, .2]] },
      { b: [[.3, .2], [.54, .32], [.8, .17]] },
      { hex: .2, b: [[.58, .3], [.82, .15]] }
    ];

    function addView(host, windowed) {
      var cv = canvas('position:' + (windowed ? 'fixed' : 'absolute') + ';inset:0;width:100%;height:100%'), el = cv;
      if (host.matches(CFG.darkSections)) cv.style.opacity = CFG.darkOpacity;
      if (windowed) { // a clipped window onto a viewport-fixed canvas, behind the section's content
        var cs = getComputedStyle(host);
        positioned(host);
        if (cs.zIndex === 'auto' && cs.isolation !== 'isolate') host.style.isolation = 'isolate';
        el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;z-index:-1;clip-path:inset(0);pointer-events:none';
        el.appendChild(cv); host.insertBefore(el, host.firstChild);
      } else host.appendChild(cv);
      views.push({ host: host, el: el, cv: cv, ctx: cv.getContext('2d'), windowed: windowed, on: true });
    }
    function make(kind, first) {
      var z = kind === 'star' ? R(.4, 1) : R(.2, .6);
      var f = { kind: kind, z: z, x: R(0, W), y: first ? R(-20, H) : R(-60, -10), ph: R(0, 6.28), rot: R(0, 6.28), sw: R(.25, .6) };
      if (kind === 'star') {
        f.r = 7 + Math.pow(Math.random(), 2) * 9; f.vy = 9 + z * 16; f.amp = 10 + z * 16; f.vr = R(-.2, .2);
        f.shape = Math.floor(Math.random() * 3);
        f.col = Math.random() < .08 ? '#f4a08c' : f.shape === 1 ? '#e4e9f2' : '#fff'; // coral, pale blue or white paper
      } else { f.r = 1 + z * 1.6; f.vy = 8 + z * 14; f.amp = 5; }
      return f;
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      master.width = W * dpr; master.height = H * dpr; mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      views.forEach(function (v) { v.cv.width = master.width; v.cv.height = master.height; });
      var k = (W * H) / (1024 * 768), i, c; flakes = [];
      for (i = 0, c = Math.round(20 * k); i < c; i++) flakes.push(make('star', true));
      for (i = 0, c = Math.round(28 * k); i < c; i++) flakes.push(make('speck', true));
    }
    function check() { // only paint the layers that are on screen
      views.forEach(function (v) {
        var was = v.on;
        if (v.windowed) { var r = v.host.getBoundingClientRect(); v.on = r.bottom > 0 && r.top < H; }
        else { var cs = getComputedStyle(v.host); v.on = cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0'; }
        if (was && !v.on) v.ctx.clearRect(0, 0, v.cv.width, v.cv.height);
      });
    }
    function draw(f) {
      var c = mctx, i, j;
      if (f.kind !== 'star') { // paper confetti dot
        c.shadowColor = INK + '.2)'; c.shadowBlur = 1.4 * dpr; c.shadowOffsetY = dpr; c.fillStyle = '#fff';
        c.beginPath(); c.arc(f.x, f.y, f.r * 1.2, 0, 6.28); c.fill(); c.shadowColor = 'transparent'; return;
      }
      c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.scale(f.r, f.r);
      var s = SHAPES[f.shape]; c.beginPath();
      for (i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3); c.moveTo(0, s.hex ? -s.hex : 0); c.lineTo(0, -1);
        for (j = 0; j < s.b.length; j++) {
          var p = s.b[j][0], l = s.b[j][1];
          c.moveTo(-.866 * l, -p - .5 * l); c.lineTo(0, -p); c.lineTo(.866 * l, -p - .5 * l);
        }
        if (s.hex) { c.moveTo(0, -s.hex); c.lineTo(.866 * s.hex, -.5 * s.hex); }
      }
      // cut from paper: thick flat arms with a soft shadow underneath
      c.lineCap = 'butt'; c.lineJoin = 'miter'; c.lineWidth = Math.max(2.2, f.r * .22) / f.r;
      c.shadowColor = INK + '.24)'; c.shadowBlur = 2 * dpr; c.shadowOffsetY = 1.4 * dpr;
      c.globalAlpha = .6 + f.z * .4; c.strokeStyle = f.col; c.stroke();
      c.restore();
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min((now - last) / 1000, .05); last = now;
      if (n++ % 10 === 0) check();
      mctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.ph += f.sw * dt; f.x += Math.cos(f.ph) * f.amp * f.sw * dt; if (f.vr) f.rot += f.vr * dt;
        if (f.y > H + 40) flakes[i] = f = make(f.kind, false);
        if (f.x < -40) f.x = W + 40; else if (f.x > W + 40) f.x = -40;
        draw(f);
      }
      views.forEach(function (v) { if (v.on) { v.ctx.clearRect(0, 0, v.cv.width, v.cv.height); v.ctx.drawImage(master, 0, 0); } });
    }
    function onVis() { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    [].forEach.call(document.querySelectorAll(CFG.snowLayers), function (c) { addView(c.parentElement, false); });
    [].forEach.call(document.querySelectorAll(CFG.snowSections), function (s) { addView(s, true); });
    if (!views.length) return;
    size(); addEventListener('resize', size); document.addEventListener('visibilitychange', onVis);
    last = performance.now(); raf = requestAnimationFrame(frame);
    stops.push(function () {
      cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', onVis);
      views.forEach(function (v) { v.el.remove(); });
    });
  }

  /* ---------------------------------------------------------------- 2. snow on top of the logo */
  function logoSnow(el) {
    var m = /url\(["']?(.*?)["']?\)/.exec(getComputedStyle(el).backgroundImage);
    if (!m) return;
    var PAD = 8, cv = canvas('position:absolute;left:-' + PAD + 'px;top:-' + PAD + 'px'), img = new Image(), stopGrow = function () {};
    positioned(el); el.appendChild(cv);

    function build(g) {
      var dpr = Math.min(window.devicePixelRatio || 1, 3), rect = el.getBoundingClientRect();
      var w = Math.ceil(rect.width) + PAD * 2, h = Math.ceil(rect.height) + PAD * 2;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
      // draw the logo image off-screen exactly as the CSS background paints it (contain, left centre), to read its outline
      var off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
      var o = off.getContext('2d', { willReadFrequently: true }); o.scale(dpr, dpr);
      var sc = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      o.drawImage(img, PAD, PAD + (rect.height - dh) / 2, dw, dh);
      // top edge of the letters, column by column
      var W = off.width, H = off.height, d = o.getImageData(0, 0, W, H).data, top = new Float32Array(W), x, y;
      for (x = 0; x < W; x++) { top[x] = -1; for (y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 100) { top[x] = y; break; } }
      // snow lies where the top is flat enough, thinner on slopes and at the ends of each ledge
      var c = cv.getContext('2d'); c.clearRect(0, 0, W, H);
      c.fillStyle = '#fff'; c.shadowColor = INK + '.25)'; c.shadowBlur = 1.2 * dpr; c.shadowOffsetY = .8 * dpr;
      var T = 6 * dpr * g, k = Math.max(1, Math.round(1.5 * dpr)), run = 0;
      for (x = 0; x < W;) {
        if (top[x] < 0) { x++; continue; }
        var a = x; while (x + 1 < W && top[x + 1] >= 0 && Math.abs(top[x + 1] - top[x]) < 2.5 * dpr) x++;
        var b = x; x++; run++;
        if (b - a < 2 * dpr) continue;
        var th = [], i;
        for (i = a; i <= b; i++) {
          var l = Math.max(a, i - k), r = Math.min(b, i + k), slope = r > l ? Math.abs(top[r] - top[l]) / (r - l) : 0;
          var flat = Math.max(0, 1 - slope / 1.5), edge = Math.sqrt(Math.min(1, Math.min(i - a, b - i) / (2.5 * dpr)));
          var nz = .78 + .22 * Math.sin(i / dpr * .8 + run * 1.7) + .1 * Math.sin(i / dpr * 2.1 + run);
          th.push(T * flat * edge * nz);
        }
        var sm = th.map(function (v, j) { var s = 0, q = 0; for (var mm = Math.max(0, j - k); mm <= Math.min(th.length - 1, j + k); mm++) { s += th[mm]; q++; } return s / q; });
        c.beginPath(); c.moveTo(a, top[a]);
        for (i = a; i <= b; i++) c.lineTo(i + .5, top[i] - sm[i - a]);
        for (i = b; i >= a; i--) c.lineTo(i + .5, top[i] + Math.min(2.4 * dpr, sm[i - a] * .55));
        c.closePath(); c.fill();
      }
    }
    function onResize() { if (img.naturalWidth) build(1); }
    img.onload = function () { if (cv.isConnected && img.naturalWidth) stopGrow = grow(build, function () { return cv.isConnected; }); };
    img.src = m[1];
    addEventListener('resize', onResize);
    stops.push(function () { stopGrow(); removeEventListener('resize', onResize); cv.remove(); });
  }

  /* ---------------------------------------------------------------- 3. snow piled in the divider corners */
  function cornerSnow(host) {
    var HGT = 24, cv = canvas('position:absolute;left:0;bottom:0;width:100%;height:' + HGT + 'px');
    positioned(host); host.appendChild(cv);
    function build(g) {
      var dpr = Math.min(window.devicePixelRatio || 1, 3), w = host.clientWidth, W = Math.round(w * dpr), H = HGT * dpr;
      cv.width = W; cv.height = H;
      var c = cv.getContext('2d'), PILE = Math.min(170, w * .16);
      // deepest against the edge of the window, sloping away to nothing, with a few lumps and a slightly torn edge
      function layer(k, col, ph) {
        c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
        for (var x = 0; x <= W; x += 2) {
          var u = x / dpr, dd = Math.min(u, w - u), side = u < w / 2 ? 0 : 2.3;
          var h = 14 * k * Math.pow(Math.max(0, 1 - dd / (PILE * k)), 1.7) * (1 + .13 * Math.sin(dd * .11 + 1 + side + ph) + .07 * Math.sin(dd * .29 + side));
          if (h > .6) h += .5 * Math.sin(dd * 1.7 + ph) + .3 * Math.sin(dd * 4.1);
          c.lineTo(x, H - Math.max(0, h) * dpr * g);
        }
        c.lineTo(W, H); c.closePath(); c.fill();
      }
      // two torn sheets of paper, one behind the other
      c.shadowColor = INK + '.2)'; c.shadowBlur = 1.6 * dpr; c.shadowOffsetY = -.6 * dpr;
      layer(1.2, '#f8f6f1', 1.3); layer(1, '#fff', 0);
    }
    function onResize() { build(1); }
    var stopGrow = grow(build, function () { return cv.isConnected; });
    addEventListener('resize', onResize);
    stops.push(function () { stopGrow(); removeEventListener('resize', onResize); cv.remove(); });
  }

  /* ---------------------------------------------------------------- 4. paper lights on twine */
  function lights(host) {
    var COLORS = ['233,128,104', '230,190,112', '112,130,166', '136,172,152'];  // coral, warm gold, blue, soft green (matte paper)
    var KINDS = ['drop', 'globe', 'mini', 'drop', 'star', 'big', 'mini', 'globe', 'drop', 'big', 'star'];
    var SIZES = [1, 1.35, .78, 1.15, .9, 1.5, .7, 1.25, 1.05, .85, 1.4, .95, 1.6];
    var HGT = 44, SPAN = 96, PER = 3, SAG = 8;
    var cv = canvas('position:absolute;left:0;top:100%;width:100%;height:' + HGT + 'px'), c = cv.getContext('2d');
    var bulbs = [], W = 0, dpr = 1, last = 0, raf;
    positioned(host); host.appendChild(cv);

    function wireY(x) { var u = (x % SPAN) / SPAN; return 1 + SAG * 4 * u * (1 - u); }   // scallops hanging from the divider
    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = host.clientWidth;
      cv.width = W * dpr; cv.height = HGT * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      bulbs = [];
      for (var x = SPAN / (PER * 2), i = 0; x < W; x += SPAN / PER, i++) {
        var kind = KINDS[i % KINDS.length];
        bulbs.push({ x: x, y: wireY(x), kind: kind, sz: SIZES[(i * 5 + 3) % SIZES.length], col: kind === 'star' ? COLORS[1] : COLORS[i % COLORS.length],
          hang: kind === 'drop' ? 0 : kind === 'mini' ? 3 : 1.5, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.1, dip: 0, lvl: 1 });
      }
    }
    function draw(now) {
      var t = now / 1000, dt = Math.min((now - last) / 1000, .1); last = now;
      c.clearRect(0, 0, W, HGT);
      c.strokeStyle = TWINE; c.lineWidth = 1.4; c.setLineDash([3, 1.6]); c.beginPath(); c.moveTo(0, wireY(0));
      for (var x = 2; x <= W; x += 2) c.lineTo(x, wireY(x));
      c.stroke(); c.setLineDash([]);
      for (var i = 0; i < bulbs.length; i++) {
        var b = bulbs[i];
        if (!still) { // slow twinkle, plus the odd quick flicker like a loose bulb
          if (b.dip > 0) b.dip -= dt; else if (Math.random() < dt * .12) b.dip = .06 + Math.random() * .14;
          var target = b.dip > 0 ? .15 : .62 + .38 * Math.sin(t * b.sp + b.ph);
          b.lvl += (target - b.lvl) * Math.min(1, dt * 18);
        }
        var I = b.lvl, k = b.kind, top = b.y + b.hang;
        var rx = (k === 'globe' ? 3.6 : k === 'mini' ? 1.9 : k === 'big' ? 3.5 : k === 'star' ? 4.6 : 2.7) * b.sz;
        var ry = (k === 'globe' ? 3.6 : k === 'mini' ? 2.3 : k === 'big' ? 5.2 : k === 'star' ? 4.6 : 3.7) * b.sz;
        var by = top + 1.6 + ry, gr = 6 + rx * 2.2;
        if (b.hang) { c.strokeStyle = TWINE; c.lineWidth = 1.4; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x, top); c.stroke(); }
        var g = c.createRadialGradient(b.x, by, 0, b.x, by, gr);
        g.addColorStop(0, 'rgba(' + b.col + ',' + (.28 * I) + ')'); g.addColorStop(1, 'rgba(' + b.col + ',0)');
        c.fillStyle = g; c.fillRect(b.x - gr, by - gr, gr * 2, gr * 2);                         // soft halo
        c.fillStyle = TWINE; c.fillRect(b.x - 1.4, top - .5, 2.8, 2.6);                         // socket
        c.shadowColor = INK + '.28)'; c.shadowBlur = 1.6 * dpr; c.shadowOffsetY = 1.2 * dpr;
        c.fillStyle = 'rgba(' + b.col + ',' + (.8 + .2 * I) + ')'; c.beginPath();
        if (k === 'star') { for (var s = 0; s < 10; s++) { var a = -Math.PI / 2 + s * Math.PI / 5, r = s % 2 ? rx * .45 : rx; c.lineTo(b.x + Math.cos(a) * r, by + Math.sin(a) * r); } c.closePath(); }
        else c.ellipse(b.x, by, rx, ry, 0, 0, 6.28);
        c.fill(); c.shadowColor = 'transparent';                                                // bulb: drop, globe, mini, big or star
        if (k !== 'star') { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(b.x, by - ry * .8); c.lineTo(b.x, by + ry * .8); c.stroke(); } // paper fold
      }
    }
    function loop(now) { raf = requestAnimationFrame(loop); if (now - last >= 33) draw(now); }
    function onResize() { layout(); draw(performance.now()); }
    layout(); addEventListener('resize', onResize);
    if (still) draw(performance.now()); else raf = requestAnimationFrame(loop);
    stops.push(function () { cancelAnimationFrame(raf); removeEventListener('resize', onResize); cv.remove(); });
  }

  /* ---------------------------------------------------------------- 5. candy cane and gingerbread man */
  function hangings(host) {
    var TW = '<path d="M36 0v15" stroke="' + TWINE + '" stroke-width="1.4" stroke-dasharray="3 1.6"/>';
    var CANE = '<svg viewBox="0 0 64 74" xmlns="http://www.w3.org/2000/svg" fill="none">' + TW
      + '<g transform="rotate(-10 32 40)" stroke-width="9.5">'
      + '<path d="M25 68V27a11 11 0 0 1 22 0v7" stroke="#fff" stroke-linecap="round"/>'
      + '<path d="M25 64V27a11 11 0 0 1 22 0v4" stroke="#ee8468" stroke-dasharray="5.5 7" stroke-dashoffset="2"/>'
      + '</g></svg>';
    var GINGER = '<svg viewBox="0 0 56 78" xmlns="http://www.w3.org/2000/svg" fill="none">'
      + '<path d="M28 0v11" stroke="' + TWINE + '" stroke-width="1.4" stroke-dasharray="3 1.6"/>'
      + '<g stroke="#c2905c" stroke-width="12.5" stroke-linecap="round"><path d="M28 34v14M13 38h30M28 50L18.5 66M28 50l9.5 16"/></g><circle cx="28" cy="21" r="10.8" fill="#c2905c"/>'
      + '<g stroke="#fff" stroke-width="2.2"><path d="M10.5 33.500v9M45.500 33.500v9M13 63l7 3M43 63l-7 3"/></g><path d="M22.500 24h11a5.500 5.500 0 0 1-11 0z" fill="#fff"/>'
      + '<circle cx="24" cy="18.500" r="1.8" fill="#fff"/><circle cx="32" cy="18.500" r="1.8" fill="#fff"/>'
      + '<circle cx="28" cy="37" r="2.3" fill="#ee8468"/><circle cx="28" cy="43.500" r="2.3" fill="#7fae90"/><circle cx="28" cy="50" r="2.3" fill="#ee8468"/></svg>';
    var css = document.createElement('style'), els = [];
    css.textContent = '@keyframes xmas-sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}'
      + '.xmas-deco{position:absolute;top:100%;pointer-events:none;transform-origin:50% 0;filter:drop-shadow(0 1.5px 1.2px rgba(52,52,52,.3));animation:xmas-sway 3.6s ease-in-out infinite alternate}'
      + '.xmas-deco svg{display:block;width:100%;height:auto}'
      + '@media (max-width:640px){.xmas-deco{scale:.72}}'
      + '@media (prefers-reduced-motion:reduce){.xmas-deco{animation:none}}';
    document.head.appendChild(css);
    function add(svg, side, w, delay) {
      var d = document.createElement('div'); d.className = 'xmas-deco'; d.setAttribute('aria-hidden', 'true');
      d.style.cssText = side + ':clamp(8px,2vw,28px);width:' + w + 'px;animation-delay:' + delay + 's';
      d.innerHTML = svg; host.appendChild(d); els.push(d);
    }
    positioned(host); add(CANE, 'left', 54, 0); add(GINGER, 'right', 44, -1.7);
    stops.push(function () { els.forEach(function (e) { e.remove(); }); css.remove(); });
  }

  /* ---------------------------------------------------------------- start */
  // The page builds its header and sphere with JavaScript, so wait until they exist (up to ~10s).
  var tries = 0;
  function start() {
    var header = document.querySelector(CFG.header), layer = document.querySelector(CFG.snowLayers);
    if ((!header || !layer) && tries++ < 100) { setTimeout(start, 100); return; }
    snowfall();
    if (header) {
      var logo = document.querySelector(CFG.logo);
      if (logo) logoSnow(logo);
      cornerSnow(header); lights(header); hangings(header);
    }
  }
  window.__xmas = { stop: function () { stops.forEach(function (f) { f(); }); stops = []; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
