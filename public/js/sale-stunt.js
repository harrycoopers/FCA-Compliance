/* 009 Compliance — the supercar price stunt and the sale countdown.
   Decoration only. The price, the old price and the labels are real HTML text
   and the markup already shows the finished composition, so nothing here is
   needed to read the offer. The sequence plays once when a stage scrolls into
   view, can be replayed from the small button, and is skipped entirely for
   visitors who prefer reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__stunt = true;

  /* ---------- Countdown to the real end of the sale ---------- */
  (function countdown() {
    var boxes = [].slice.call(document.querySelectorAll('[data-sale-countdown]'));
    var total = Number(document.body.getAttribute('data-phase-ms'));
    if (!boxes.length || !total) return;
    var started = performance.now();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var lastSr = -1;
    function tick() {
      var left = Math.max(0, total - (performance.now() - started));
      var s = Math.floor(left / 1000);
      var v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      boxes.forEach(function (box) {
        ['d', 'h', 'm', 's'].forEach(function (k) {
          var el = box.querySelector('[data-count="' + k + '"]');
          var text = pad(v[k]);
          if (el && el.textContent !== text) {
            el.textContent = text;
            if (!reduce) { el.classList.remove('is-tick'); void el.offsetWidth; el.classList.add('is-tick'); }
          }
        });
        box.classList.toggle('is-final-day', v.d === 0);
        // Screen readers get one calm sentence, refreshed each minute (not each second).
        var minute = Math.floor(s / 60);
        if (minute !== lastSr) {
          var sr = box.querySelector('[data-count-sr]');
          if (sr) sr.textContent = 'The sale ends in ' + v.d + (v.d === 1 ? ' day, ' : ' days, ') + v.h + (v.h === 1 ? ' hour and ' : ' hours and ') + v.m + (v.m === 1 ? ' minute.' : ' minutes.');
        }
        box.hidden = left <= 0;
      });
      lastSr = Math.floor(s / 60);
      if (left > 0) setTimeout(tick, 1000 - (left % 1000) + 5);
    }
    tick();
  })();

  /* ---------- The stunt ---------- */
  var stages = [].slice.call(document.querySelectorAll('[data-stunt]'));
  if (!stages.length) return;
  if (reduce || !('IntersectionObserver' in window) || !window.requestAnimationFrame) { root.classList.remove('js-stunt'); return; }

  root.classList.add('js-stunt');
  var TAU = Math.PI * 2, RAD = Math.PI / 180;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  /* Smooth value through [time, value] keys. */
  function keyed(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    }
    return keys[keys.length - 1][1];
  }
  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }

  /* The drive, as fractions of the stage (x across, y down). The car enters
     top right, slides broadside across the old price, pivots at the left edge
     and rolls back to park under the new price, nose to the right. */
  var ROUTES = {
    wide: [[1.34, 0.02], [1.02, 0.17], [0.60, 0.385], [0.29, 0.555], [0.145, 0.725], [0.2, 0.885], [0.34, 0.88], [0.48, 0.87]],
    tall: [[1.42, 0.04], [1.04, 0.19], [0.60, 0.37], [0.30, 0.53], [0.16, 0.70], [0.22, 0.86], [0.36, 0.87], [0.48, 0.87]]
  };
  var DURATION = 4300;                       // the drive itself, ms
  var SPEED = [[0, 1], [0.22, 1], [0.40, 0.66], [0.58, 0.5], [0.8, 0.42], [0.93, 0.2], [1, 0]];
  var SLIP = [[0, 0], [0.07, 0], [0.2, 30], [0.36, 40], [0.5, 58], [0.63, 34], [0.74, 10], [0.82, -5], [0.9, 0], [1, 0]];

  function buildPath(points, w, h) {
    var px = points.map(function (p) { return [p[0] * w, p[1] * h]; });
    var samples = [], n = px.length, steps = 64, len = 0, prev = null;
    for (var i = 0; i < n - 1; i++) {
      var a = px[Math.max(0, i - 1)], b = px[i], c = px[i + 1], d = px[Math.min(n - 1, i + 2)];
      for (var k = 0; k < steps; k++) {
        var t = k / steps, x = catmull(a[0], b[0], c[0], d[0], t), y = catmull(a[1], b[1], c[1], d[1], t);
        if (prev) len += Math.hypot(x - prev[0], y - prev[1]);
        samples.push([x, y, len]); prev = [x, y];
      }
    }
    var last = px[n - 1]; len += Math.hypot(last[0] - prev[0], last[1] - prev[1]); samples.push([last[0], last[1], len]);
    // Tangent angle at every sample, unwrapped so it never jumps by a full turn.
    var ang = [], lastA = 0;
    for (var j = 0; j < samples.length; j++) {
      var p = samples[Math.max(0, j - 2)], q = samples[Math.min(samples.length - 1, j + 2)];
      var a2 = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (j) { while (a2 - lastA > Math.PI) a2 -= TAU; while (a2 - lastA < -Math.PI) a2 += TAU; }
      ang.push(a2); lastA = a2;
    }
    // Finish dead level, nose to the right, however the last points fall.
    var endTurns = Math.round(ang[ang.length - 1] / TAU) * TAU, blend = 40;
    for (var m = 0; m < blend; m++) { var idx = ang.length - 1 - m; ang[idx] = lerp(endTurns, ang[idx], smooth(m / blend)); }
    return { samples: samples, ang: ang, length: len };
  }
  function pathAt(path, dist) {
    var s = path.samples, lo = 0, hi = s.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (s[mid][2] < dist) lo = mid; else hi = mid; }
    var span = s[hi][2] - s[lo][2] || 1, t = clamp((dist - s[lo][2]) / span, 0, 1);
    return { x: lerp(s[lo][0], s[hi][0], t), y: lerp(s[lo][1], s[hi][1], t), a: lerp(path.ang[lo], path.ang[hi], t) };
  }
  /* Distance travelled as a fraction, from the speed keys (numerically integrated once). */
  var PROGRESS = (function () {
    var n = 400, acc = [0], sum = 0;
    for (var i = 1; i <= n; i++) { sum += keyed(SPEED, (i - 0.5) / n); acc.push(sum); }
    return function (t) { var f = clamp(t, 0, 1) * n, i0 = Math.floor(f), i1 = Math.min(n, i0 + 1); return lerp(acc[i0], acc[i1], f - i0) / sum; };
  })();

  /* One soft smoke puff, drawn once and reused for every particle. */
  var puff = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(222,233,250,.62)'); grad.addColorStop(0.4, 'rgba(196,212,236,.3)'); grad.addColorStop(1, 'rgba(180,200,230,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64); return c;
  })();

  function Stage(el) {
    this.el = el;
    this.stage = el.querySelector('.stunt__stage');
    this.rig = el.querySelector('.stunt__rig');
    this.shadow = el.querySelector('.stunt__shadow');
    this.shell = el.querySelector('.stunt-car__shell');
    this.steer = [].slice.call(el.querySelectorAll('.stunt-car__steer'));
    this.marks = el.querySelector('.stunt__marks');
    this.smoke = el.querySelector('.stunt__smoke');
    this.old = el.querySelector('.stunt__old');
    this.replay = el.querySelector('[data-replay-stunt]');
    this.parts = []; this.state = 'armed'; this.raf = 0; this.visible = false; this.idleTimer = 0;
    var self = this;
    if (this.replay) this.replay.addEventListener('click', function () { self.play(true); });
  }
  Stage.prototype.size = function () {
    var r = this.stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    [this.marks, this.smoke].forEach(function (c) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); });
    this.mctx = this.marks.getContext('2d'); this.sctx = this.smoke.getContext('2d');
    this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.carW = this.rig.getBoundingClientRect().width || r.width * 0.3;
    this.unit = this.carW / 260;                                   // one artwork unit in px
    this.path = buildPath(r.width / r.height < 1.32 ? ROUTES.tall : ROUTES.wide, r.width, r.height);
  };
  Stage.prototype.place = function (x, y, a, steer, roll, dive) {
    var t = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-50%) rotate(' + a.toFixed(4) + 'rad)';
    this.rig.style.transform = t;
    this.shadow.style.transform = 'translate3d(' + (x + this.carW * 0.035).toFixed(2) + 'px,' + (y + this.carW * 0.05).toFixed(2) + 'px,0) translate(-50%,-50%) rotate(' + a.toFixed(4) + 'rad)';
    this.shell.style.transform = 'translate(' + dive.toFixed(2) + 'px,' + roll.toFixed(2) + 'px)';
    for (var i = 0; i < this.steer.length; i++) this.steer[i].style.transform = 'rotate(' + steer.toFixed(3) + 'rad)';
  };
  /* A point given in artwork units (centre of car = 130,60) → stage pixels. */
  Stage.prototype.local = function (x, y, a, lx, ly) {
    var dx = (lx - 130) * this.unit, dy = (ly - 60) * this.unit, c = Math.cos(a), s = Math.sin(a);
    return [x + dx * c - dy * s, y + dx * s + dy * c];
  };
  Stage.prototype.emit = function (x, y, vx, vy, size, life, kind) {
    if (this.parts.length > 260) return;
    this.parts.push({ x: x, y: y, vx: vx, vy: vy, r: size, life: life, age: 0, kind: kind || 0, spin: Math.random() * TAU });
  };
  Stage.prototype.drawParts = function (dt) {
    var g = this.sctx, p, i, keep = [];
    g.clearRect(0, 0, this.w, this.h);
    for (i = 0; i < this.parts.length; i++) {
      p = this.parts[i]; p.age += dt; if (p.age >= p.life) continue;
      var k = p.age / p.life;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985;
      if (p.kind === 1) {                                           // spark
        g.globalAlpha = (1 - k) * 0.95; g.strokeStyle = k < 0.4 ? '#FFE6B0' : '#FFB547'; g.lineWidth = 1.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke();
      } else if (p.kind === 2) {                                    // speed streak
        g.globalAlpha = (1 - k) * 0.5; g.strokeStyle = '#BFE0FF'; g.lineWidth = 1.2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.11, p.y - p.vy * 0.11); g.stroke();
      } else {                                                      // smoke
        var r = p.r * (0.5 + 1.45 * Math.sqrt(k));
        g.globalAlpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (p.kind === 3 ? 0.2 : 0.3);
        g.drawImage(puff, p.x - r, p.y - r, r * 2, r * 2);
      }
      keep.push(p);
    }
    g.globalAlpha = 1; this.parts = keep;
  };
  Stage.prototype.mark = function (from, to, weight) {
    var g = this.mctx;
    g.strokeStyle = 'rgba(3,7,16,' + (0.2 + 0.4 * weight).toFixed(3) + ')'; g.lineWidth = Math.max(2, this.unit * 15); g.lineCap = 'round';
    g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(to[0], to[1]); g.stroke();
  };
  Stage.prototype.arm = function () {
    this.el.classList.remove('is-done', 'is-playing', 'is-hit', 'is-revealed', 'is-parked', 'is-lit', 'is-braking');
    this.el.classList.add('is-armed');
    if (this.replay) this.replay.hidden = true;
  };
  Stage.prototype.play = function (again) {
    if (this.state === 'playing') return;
    cancelAnimationFrame(this.raf); clearTimeout(this.idleTimer);
    this.arm(); this.size();
    this.mctx.clearRect(0, 0, this.w, this.h); this.parts = [];
    this.state = 'playing'; this.el.classList.add('is-playing', 'is-lit', 'is-driven');
    var self = this, t0 = 0, lastNow = 0, lastRear = null, hit = false, revealed = false, parked = false;
    var lead = again ? 250 : 650;                                   // a beat on the old price first
    // Where along the drive the car reaches the middle of the old price.
    var hitAt = 0.3, best = 1e9, cx = this.w * 0.5, cy = this.h * 0.4;
    for (var q = 0.1; q < 0.5; q += 0.005) { var pp = pathAt(this.path, PROGRESS(q) * this.path.length), dd = Math.hypot(pp.x - cx, pp.y - cy); if (dd < best) { best = dd; hitAt = q; } }
    function frame(now) {
      if (!t0) { t0 = now + lead; lastNow = now; }
      var dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
      var t = (now - t0) / DURATION;
      if (t < 0) { self.place(self.w * 1.6, -self.h * 0.3, Math.PI * 0.85, 0, 0, 0); self.raf = requestAnimationFrame(frame); return; }
      var tt = Math.min(1, t), prog = PROGRESS(tt), pos = pathAt(self.path, prog * self.path.length);
      var slip = keyed(SLIP, tt) * RAD, heading = pos.a - slip;
      var speed = keyed(SPEED, tt);                                 // 0..1
      var settle = tt > 0.93 ? Math.sin((tt - 0.93) / 0.07 * Math.PI) * (1 - (tt - 0.93) / 0.07) : 0;
      var dive = (tt > 0.86 ? keyed([[0.86, 0], [0.93, 2.6], [1, 0]], tt) : tt < 0.1 ? -1.6 * (1 - tt / 0.1) : 0) + settle * -1.2;
      var roll = clamp(slip / RAD / 58, -1, 1) * 2.8 * clamp(speed * 1.6, 0, 1);
      self.place(pos.x, pos.y, heading, clamp(slip * 0.72, -0.56, 0.56), roll, dive);

      // Rear tyres: marks on the floor and smoke while the car is sliding.
      var sliding = Math.abs(slip) > 7 * RAD && speed > 0.12;
      var rl = self.local(pos.x, pos.y, heading, 59, 18), rr = self.local(pos.x, pos.y, heading, 59, 102);
      if (sliding && lastRear) { var wgt = clamp(Math.abs(slip) / (50 * RAD), 0.2, 1); self.mark(lastRear[0], rl, wgt); self.mark(lastRear[1], rr, wgt); }
      lastRear = sliding ? [rl, rr] : null;
      var pxSpeed = speed * self.path.length / (DURATION / 1000) * 1.2;
      if (sliding) {
        var amount = Math.abs(slip) / RAD / 58 * (0.5 + speed) * 3.4 * dt * 60 / 2;
        for (var e = 0; e < amount; e++) {
          var src = Math.random() < 0.5 ? rl : rr, back = heading + Math.PI + (Math.random() - 0.5) * 0.9;
          self.emit(src[0] + (Math.random() - 0.5) * 6, src[1] + (Math.random() - 0.5) * 6, Math.cos(back) * pxSpeed * 0.16 + (Math.random() - 0.5) * 22, Math.sin(back) * pxSpeed * 0.16 + (Math.random() - 0.5) * 22 - 6, self.carW * (0.085 + Math.random() * 0.085), 0.7 + Math.random() * 0.8, 0);
        }
        if (Math.abs(slip) > 44 * RAD && Math.random() < 0.5) {
          var sb = heading + Math.PI + (Math.random() - 0.5) * 1.4, sv = 120 + Math.random() * 160;
          self.emit(rr[0], rr[1], Math.cos(sb) * sv, Math.sin(sb) * sv, 1, 0.28 + Math.random() * 0.2, 1);
        }
      }
      if (tt < 0.24 && Math.random() < 0.7) {                       // speed streaks on the way in
        var side = (Math.random() - 0.5) * self.carW * 0.5, tail = self.local(pos.x, pos.y, heading, 20, 60);
        self.emit(tail[0] - Math.sin(heading) * side, tail[1] + Math.cos(heading) * side, Math.cos(pos.a) * pxSpeed * 0.9, Math.sin(pos.a) * pxSpeed * 0.9, 1, 0.22, 2);
      }
      self.el.classList.toggle('is-braking', (tt > 0.3 && tt < 0.5) || (tt > 0.84 && tt < 1));

      if (!hit && tt >= hitAt - 0.012) {                            // the tyres reach the old price
        hit = true; self.el.classList.add('is-hit');
        for (var b = 0; b < 16; b++) { var ba = Math.random() * TAU, bv = 20 + Math.random() * 70; self.emit(cx + (Math.random() - 0.5) * self.w * 0.34, cy + (Math.random() - 0.5) * self.h * 0.16, Math.cos(ba) * bv, Math.sin(ba) * bv - 8, self.carW * (0.14 + Math.random() * 0.12), 0.9 + Math.random() * 0.7, 0); }
      }
      if (!revealed && tt >= hitAt + 0.17) { revealed = true; self.el.classList.add('is-revealed'); }
      if (!parked && tt >= 1) {
        parked = true; self.el.classList.add('is-parked');
      }
      self.drawParts(dt);
      if (t < 1 || self.parts.length) { self.raf = requestAnimationFrame(frame); return; }
      self.finish();
    }
    this.raf = requestAnimationFrame(frame);
  };
  Stage.prototype.finish = function () {
    this.state = 'done';
    this.el.classList.remove('is-playing', 'is-armed', 'is-braking');
    this.el.classList.add('is-done');
    if (this.replay) this.replay.hidden = false;
    this.idle();
  };
  /* Afterwards: a faint breath from the exhausts and a highlight now and then. */
  Stage.prototype.idle = function () {
    var self = this;
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(function tickIdle() {
      if (self.state !== 'done') return;
      if (self.visible && !document.hidden) {
        var r = self.rig.getBoundingClientRect(), s = self.stage.getBoundingClientRect();
        var x = r.left - s.left + r.width / 2, y = r.top - s.top + r.height / 2;
        var ex = self.local(x, y, 0, 12, 60);
        for (var i = 0; i < 5; i++) self.emit(ex[0], ex[1] + (Math.random() - 0.5) * self.unit * 14, -16 - Math.random() * 16, (Math.random() - 0.5) * 8, self.carW * 0.05, 1.3 + Math.random() * 0.8, 3);
        self.el.classList.remove('is-glint'); void self.el.offsetWidth; self.el.classList.add('is-glint');
        var last = performance.now();
        (function loop(now) {
          var dt = Math.min(0.05, (now - last) / 1000); last = now;
          self.drawParts(dt);
          if (self.parts.length && self.state === 'done') requestAnimationFrame(loop);
        })(last);
      }
      self.idleTimer = setTimeout(tickIdle, 5200 + Math.random() * 2600);
    }, 4200);
  };

  var items = stages.map(function (el) { return new Stage(el); });
  items.forEach(function (it) { it.arm(); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var it = items[stages.indexOf(entry.target)]; if (!it) return;
      it.visible = entry.isIntersecting;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.55 && it.state === 'armed') it.play(false);
    });
  }, { threshold: [0, 0.55, 0.8] });
  stages.forEach(function (el) { io.observe(el); });

  // If the stage changes size after the stunt, drop the floor marks (they were drawn for the old size).
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      items.forEach(function (it) {
        if (it.state !== 'done') return;
        var w = it.stage.getBoundingClientRect().width;
        if (Math.abs(w - it.w) > 2) { it.el.classList.remove('is-driven'); it.rig.style.transform = ''; it.shadow.style.transform = ''; it.size(); it.parts = []; }
      });
    }, 180);
  });
})();
