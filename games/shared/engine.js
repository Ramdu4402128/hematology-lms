/* Thrombocyte engine — shared board, turn loop, scene painting and UI for every stage.
   A stage module registers itself in window.STAGES and supplies its own rules, text and quiz.
   Medical content in the stage modules is a draft for faculty review. */
window.Thrombo = (function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var S = 22, HH = Math.sqrt(3) * S, OX = 36, OY = 4;
  var STEP_MS = 185, DRIFT_MS = 230;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, attrs, parent) {
    var n = document.createElement(tag);
    for (var k in attrs) { if (k === 'text') n.textContent = attrs[k]; else if (k === 'html') n.innerHTML = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(n);
    return n;
  }
  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------- hex geometry (flat-top, odd columns pushed down) ---------------- */
  function cx(c) { return OX + S + c * 1.5 * S; }
  function cy(c, r) { return OY + HH / 2 + r * HH + (c & 1 ? HH / 2 : 0); }
  function hexPts(x, y, s) {
    var p = [];
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i; p.push((x + s * Math.cos(a)).toFixed(2) + ',' + (y + s * Math.sin(a)).toFixed(2)); }
    return p.join(' ');
  }
  function cube(c, r) { var x = c, z = r - (c - (c & 1)) / 2; return [x, -x - z, z]; }
  function hexDist(a, b) {
    var p = cube(a.c, a.r), q = cube(b.c, b.r);
    return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2]));
  }

  /* ---------------- ambient flow layer ---------------- */
  function streakTexture() {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 8;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    if (g.roundRect) g.roundRect(0, 1.5, 64, 5, 2.5); else g.rect(0, 1.5, 64, 5);
    g.fill();
    return c;
  }
  function startFlow(host, opts) {
    if (!host) return null;
    var tint = opts.tint || 0xFFC8A6, speedAt = opts.speed || function () { return 1; }, base = opts.base || 0.055;
    var canvas = document.createElement('canvas');
    canvas.className = 'flowfx';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);
    var dpr = Math.min(2, window.devicePixelRatio || 1), rgb = 'rgba(255,255,255,';
    var w = 0, hgt = 0, parts = [], app = null, sprites = null, ctx = null, tex = null, raf = 0, last = 0;

    function seed(y) { var s = speedAt(y); return { x: Math.random(), y: y, s: s, len: (0.55 + s * 0.42) * (0.7 + Math.random()), a: 0.16 + Math.random() * 0.32 }; }
    function makeParts() {
      var n = Math.max(30, Math.min(95, Math.round(w * hgt / 7500)));
      parts = [];
      for (var i = 0; i < n; i++) parts.push(seed(Math.random()));
    }
    function syncSprites() {
      while (sprites.length > parts.length) sprites.pop().destroy();
      while (sprites.length < parts.length) {
        var sp = new window.PIXI.Sprite(tex);
        sp.anchor.set(0.5); sp.tint = tint; sp.blendMode = window.PIXI.BLEND_MODES.ADD;
        app.stage.addChild(sp); sprites.push(sp);
      }
    }
    function resize() {
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      w = r.width; hgt = r.height;
      canvas.style.width = w + 'px'; canvas.style.height = hgt + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr);
      if (app) app.renderer.resize(canvas.width, canvas.height);
      if (!parts.length) makeParts();
      if (sprites) syncSprites();
      draw();
    }
    function step(dt) {
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += base * p.s * dt;
        if (p.x > 1.08) { var n = seed(Math.random()); n.x = -0.1 - Math.random() * 0.1; parts[i] = n; }
      }
    }
    function draw() {
      if (app) {
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], sp = sprites[i];
          sp.x = p.x * canvas.width; sp.y = p.y * canvas.height;
          sp.scale.set(p.len * dpr * 0.78, dpr * 0.78);
          sp.alpha = p.a;
        }
        app.renderer.render(app.stage);
        return;
      }
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);
      for (var j = 0; j < parts.length; j++) {
        var q = parts[j], x = q.x * w, y = q.y * hgt, L = q.len * 26;
        var g2 = ctx.createLinearGradient(x - L / 2, 0, x + L / 2, 0);
        g2.addColorStop(0, rgb + '0)');
        g2.addColorStop(0.45, rgb + q.a.toFixed(3) + ')');
        g2.addColorStop(1, rgb + '0)');
        ctx.strokeStyle = g2; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - L / 2, y); ctx.lineTo(x + L / 2, y); ctx.stroke();
      }
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      var dt = last ? Math.min(0.06, (t - last) / 1000) : 0.016;
      last = t; step(dt); draw();
    }
    if (window.PIXI) {
      try {
        app = new window.PIXI.Application({ view: canvas, backgroundAlpha: 0, antialias: true, autoStart: false, width: 300, height: 150 });
        tex = window.PIXI.Texture.from(streakTexture());
        sprites = [];
      } catch (e) { app = null; sprites = null; }
    }
    if (!app) {
      ctx = canvas.getContext('2d');
      if (!ctx) { canvas.remove(); return null; }
      rgb = 'rgba(' + ((tint >> 16) & 255) + ',' + ((tint >> 8) & 255) + ',' + (tint & 255) + ',';
    }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    if (!reduced) raf = requestAnimationFrame(frame);
    return { stop: function () { cancelAnimationFrame(raf); if (app) app.destroy(false); canvas.remove(); } };
  }

  /* ---------------- progress ---------------- */
  var FIELD_SEQ = 0;

  /* ---- น้องเกล็ดน้อย poses: raster art in window.SPRITES, the SVG symbol is the fallback ---- */
  var STATE_POSE = { resting: 'float', tethered: 'st_tethered', adhered: 'st_adhered', activated: 'st_activated', procoagulant: 'st_procoag' };
  var PANEL_POSE = { resting: 'st_resting', tethered: 'st_tethered', adhered: 'st_adhered', activated: 'st_activated', procoagulant: 'st_procoag' };
  var ACTION_POSE = {
    adp: 'orb', alpha: 'orb', txa: 'vibrate', amp: 'vibrate', vaso: 'vibrate',
    activate: 'fists', integrin: 'fists', ps: 'fists',
    shut: 'shield', hep: 'shield',
    tf: 'throw', treat: 'throw', give: 'throw', transfuse: 'throw', tnx: 'throw', abx: 'throw', seal: 'throw',
    tpa: 'swing', bridge: 'hands_glow', fxiii: 'hands_glow', tenase: 'hands_glow', pro: 'hands_glow', join: 'hands_glow'
  };
  function sprite(name) { return (window.SPRITES && window.SPRITES[name]) || null; }
  function poseImg(name, height, cls) {
    var s = sprite(name);
    if (!s) {
      return '<svg width="' + Math.round(height * 0.9) + '" height="' + height + '" aria-hidden="true" class="' + (cls || '') + '"><use href="#kled"/></svg>';
    }
    var w = Math.round(s.w * height / s.h);
    return '<img class="pose ' + (cls || '') + '" src="' + s.src + '" width="' + w + '" height="' + height + '" alt="" aria-hidden="true">';
  }
  var ICONS = {
    tether: 'ic-hook', collagen: 'ic-fiber', adhere: 'ic-fiber', activate: 'ic-bolt',
    adp: 'ic-granule', txa: 'ic-txa', alpha: 'ic-alpha', vaso: 'ic-vessel', tnx: 'ic-pill',
    integrin: 'ic-clamp', bridge: 'ic-bridge', transfuse: 'ic-bag',
    tf: 'ic-spark', join: 'ic-join', amp: 'ic-wave', ps: 'ic-flip', treat: 'ic-syringe',
    tenase: 'ic-gear', pro: 'ic-gear2', fxiii: 'ic-knot', shut: 'ic-shield',
    abx: 'ic-pill', seal: 'ic-patch', hep: 'ic-shield', tpa: 'ic-scissor', give: 'ic-bag'
  };
  function icon(id) { return ICONS[id] || 'ic-step'; }
  function logo(cls) {
    return '<div class="logo ' + (cls || '') + '"><span class="l1">THROMBO</span><span class="l2">CYTE</span></div>';
  }

  var PROGRESS_KEY = 'thrombocyte.cleared.v1';
  function cleared() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]'); } catch (e) { return []; }
  }
  function markCleared(id) {
    try {
      var c = cleared();
      if (c.indexOf(id) < 0) { c.push(id); localStorage.setItem(PROGRESS_KEY, JSON.stringify(c)); }
    } catch (e) { /* private window: progress just is not kept */ }
  }

  /* ---------------- the running game ---------------- */
  function Game(stage, mode) {
    this.stage = stage;
    this.mode = mode || (stage.modes && stage.modes[0] && stage.modes[0].id) || 'normal';
    this.flow = null;
    this.build();
  }

  Game.prototype.build = function () {
    var st = this.stage, self = this;
    var G = this.G = {
      stage: st, mode: this.mode, turn: 1, ap: st.ap || 3, bleed: 0, thromb: 0,
      ents: [], nextId: 1, fields: [], log: [], over: null, busy: false, held: 0,
      rng: mulberry32(st.id * 7919 + Math.floor(Math.random() * 1e6)),
      data: {}, stats: {}
    };
    this.api = {
      G: G, stage: st,
      kind: function (c, r) { return st.terrain(c, r, G); },
      at: function (c, r) { return self.at(c, r); },
      P: function () { return self.player(); },
      neighbors: function (c, r) { return self.neighbors(c, r); },
      dist: hexDist,
      add: function (kind, c, r, extra) { return self.add(kind, c, r, extra); },
      log: function (t, cls) { self.addLog(t, cls); },
      finish: function (res) { self.finish(res); },
      rnd: function () { return G.rng(); },
      render: function () { self.render(); },
      inBounds: function (c, r) { return c >= 0 && c < st.cols && r >= 0 && r < st.rows; },
      cols: st.cols, rows: st.rows
    };
    st.setup(this.api);
    this.renderShell();
    this.buildBoard();
    this.render();
    this.flow = window.THROMBO_NO_FLOW ? null : startFlow(document.querySelector('.board'), {
      tint: st.flowTint || 0xFFB184,
      base: st.flowBase || 0.07,
      speed: function (y) { return st.speed[Math.round(y * (st.rows - 1))] || 0.6; }
    });
  };

  Game.prototype.at = function (c, r) {
    for (var i = 0; i < this.G.ents.length; i++) { var e = this.G.ents[i]; if (!e.gone && e.c === c && e.r === r) return e; }
    return null;
  };
  Game.prototype.player = function () {
    for (var i = 0; i < this.G.ents.length; i++) if (this.G.ents[i].kind === 'player') return this.G.ents[i];
    return null;
  };
  Game.prototype.add = function (kind, c, r, extra) {
    extra = extra || {};
    var e = { id: this.G.nextId++, kind: kind, c: c, r: r, state: extra.state || '', stable: !!extra.stable, age: 0 };
    for (var k in extra) if (k !== 'state' && k !== 'stable') e[k] = extra[k];
    this.G.ents.push(e);
    return e;
  };
  Game.prototype.addLog = function (text, cls) { this.G.log.unshift({ turn: this.G.turn, text: text, cls: cls || '' }); };
  Game.prototype.neighbors = function (c, r) {
    var st = this.stage;
    var d = (c & 1) ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    var out = [];
    for (var i = 0; i < d.length; i++) {
      var a = c + d[i][0], b = r + d[i][1];
      if (a >= 0 && a < st.cols && b >= 0 && b < st.rows) out.push([a, b]);
    }
    return out;
  };

  /* ---------- movement: tap a tile and walk there, one AP per tile ---------- */
  Game.prototype.passable = function (c, r) {
    return this.api.kind(c, r) === 'lumen' && !this.at(c, r);
  };
  Game.prototype.pathTo = function (c, r) {
    var p = this.player();
    if (!p || this.G.over || this.G.busy) return null;
    if (this.stage.anchored && this.stage.anchored(this.G)) return null;
    if (!this.passable(c, r)) return null;
    var startKey = p.c + ',' + p.r, prev = {}, q = [[p.c, p.r]], cost = {};
    prev[startKey] = null; cost[startKey] = 0;
    while (q.length) {
      var cur = q.shift(), ck = cur[0] + ',' + cur[1];
      if (cost[ck] >= 40) continue;
      var nb = this.neighbors(cur[0], cur[1]);
      for (var i = 0; i < nb.length; i++) {
        var k = nb[i][0] + ',' + nb[i][1];
        if (k in prev || !this.passable(nb[i][0], nb[i][1])) continue;
        prev[k] = cur; cost[k] = cost[ck] + 1;
        if (nb[i][0] === c && nb[i][1] === r) {
          var path = [], node = [c, r];
          while (node) { path.unshift(node); node = prev[node[0] + ',' + node[1]]; }
          return path.slice(1);
        }
        q.push(nb[i]);
      }
    }
    return null;
  };
  Game.prototype.reachable = function () {
    var p = this.player(), out = {};
    if (!p || this.G.over || this.G.busy || this.G.ap < 1) return out;
    if (this.stage.anchored && this.stage.anchored(this.G)) return out;
    var q = [[p.c, p.r, 0]], seen = {};
    seen[p.c + ',' + p.r] = 0;
    while (q.length) {
      var cur = q.shift();
      if (cur[2] >= this.G.ap) continue;
      var nb = this.neighbors(cur[0], cur[1]);
      for (var i = 0; i < nb.length; i++) {
        var k = nb[i][0] + ',' + nb[i][1];
        if (k in seen || !this.passable(nb[i][0], nb[i][1])) continue;
        seen[k] = cur[2] + 1; out[k] = cur[2] + 1;
        q.push([nb[i][0], nb[i][1], cur[2] + 1]);
      }
    }
    return out;
  };
  Game.prototype.walkTo = function (c, r, done) {
    var path = this.pathTo(c, r), self = this;
    if (!path || !path.length) return false;
    path = path.slice(0, this.G.ap);          // walk as far as this turn's AP allows
    if (!path.length) return false;
    var p = this.player();
    this.G.busy = true;
    this.walking = true;
    var tok = this.tokEls[p.id];
    if (tok) tok.classList.add('walking');
    var i = 0;
    function stepOnce() {
      if (i >= path.length) {
        self.G.busy = false;
        self.walking = false;
        if (tok) tok.classList.remove('walking');
        self.render();
        if (done) done();
        return;
      }
      var nx = path[i++];
      self.face(p, nx[0] - p.c);
      p.c = nx[0]; p.r = nx[1];
      self.G.ap -= 1;
      self.renderTokens();
      self.renderPanels();
      setTimeout(stepOnce, reduced ? 0 : STEP_MS);
    }
    stepOnce();
    return true;
  };
  Game.prototype.currentPose = function (e) {
    if (this.posePulse && this.posePulse.until > Date.now()) return this.posePulse.name;
    if (this.walking) return 'run';
    if (this.G.over) return this.G.over === 'win' ? 'cheer' : 'surprised';
    return STATE_POSE[e.state || 'resting'] || 'float';
  };
  // a short reaction pose, then back to whatever the cell's state shows
  Game.prototype.flash = function (name, ms) {
    if (!sprite(name)) return;
    var self = this, dur = ms || 1000;
    this.posePulse = { name: name, until: Date.now() + dur };
    clearTimeout(this.poseTimer);
    this.poseTimer = setTimeout(function () {
      self.posePulse = null;
      if (self.svg && self.svg.isConnected) { self.renderTokens(); self.renderPortraits(); }
    }, dur + 20);
  };
  Game.prototype.coachPose = function () {
    var G = this.G, st = this.stage;
    if (this.posePulse && this.posePulse.until > Date.now() && this.posePulse.name === 'surprised') return 'surprised';
    if (G.over) return G.over === 'win' ? 'cheer' : 'dizzy';
    if (G.held) return 'cheer';
    if (G.bleed >= st.maxB * 0.75 || G.thromb >= st.maxT * 0.75) return 'dizzy';
    var last = G.log[0];
    if (last && last.turn === G.turn && last.cls === 'good' && /เชื่อม|เรียก|ปิด|ประกอบ/.test(last.text)) return 'pair_highfive';
    return document.querySelector('.act.ready:not(.end)') ? 'point' : 'think';
  };
  Game.prototype.renderPortraits = function () {
    var p = this.player();
    var coach = document.getElementById('coachPose'), who = document.getElementById('whoPose');
    if (coach) coach.innerHTML = poseImg(this.coachPose(), 54);
    if (who && p) who.innerHTML = poseImg(PANEL_POSE[p.state || 'resting'] || 'st_resting', 62);
  };

  Game.prototype.face = function (e, dx) {
    if (!dx) return;
    e.face = dx > 0 ? 1 : -1;
  };

  /* ---------------- shell ---------------- */
  Game.prototype.renderShell = function () {
    var st = this.stage;
    var root = document.getElementById('app');
    root.innerHTML =
      '<div class="wrap">' +
      '<header class="top">' +
      '<div class="brand"><b>THROMBOCYTE</b><span class="stage">ด่าน ' + st.id + ' · ' + esc(st.place) + '</span>' +
      '<span class="chip">' + esc(st.shear) + '</span>' +
      (st.phases ? '<span class="chip phase" id="phase"></span>' : '') +
      '</div>' +
      '<div class="top-r"><span class="turn-badge"><i>เทิร์น</i><b id="turn">1</b></span>' +
      '<button class="btn-ghost" id="btnHelp" type="button">วิธีเล่น</button>' +
      '<button class="btn-ghost" id="btnRestart" type="button">เริ่มด่านใหม่</button>' +
      '<button class="btn-ghost" id="btnHub" type="button">เลือกด่าน</button></div>' +
      '</header>' +
      '<main class="layout">' +
      '<section class="panel a-balance" aria-labelledby="balH"><h2 id="balH">สมดุล</h2>' +
      '<div class="bar-row"><div class="bar-head"><span class="mname bleed">Bleeding</span><span class="n" id="bNum"></span></div>' +
      '<div class="bar b" role="meter" aria-label="Bleeding" aria-valuemin="0" aria-valuemax="' + st.maxB + '" id="bMeter"><i id="bBar"></i></div></div>' +
      '<div class="bar-row"><div class="bar-head"><span class="mname thromb">Thrombosis</span><span class="n" id="tNum"></span></div>' +
      '<div class="bar t" role="meter" aria-label="Thrombosis" aria-valuemin="0" aria-valuemax="' + st.maxT + '" id="tMeter"><i id="tBar"></i></div></div>' +
      '<div class="bal-note" id="balNote"></div>' +
      '<div class="mission"><b>ภารกิจ</b> ' + esc(st.mission) + '</div></section>' +
      '<section class="a-board" aria-label="กระดาน">' +
      '<div class="board"><span class="board-cap">ความเร็วการไหล</span><span class="board-cap2">กระแสเลือด →</span>' +
      '<svg id="svg" role="group" aria-label="' + esc(st.boardLabel || 'ภาพตัดตามยาวของหลอดเลือด') + '"></svg></div>' +
      '<div class="ap-row"><div class="ap" aria-live="polite"><span>AP</span><span id="apPips"></span></div>' +
      '<span class="ap-hint" id="apHint"></span></div>' +
      '<div class="actions" id="actions"></div></section>' +
      '<section class="panel a-coach" aria-labelledby="coachH"><h2 id="coachH">น้องเกล็ดน้อยบอกว่า</h2>' +
      '<div class="coach"><span class="pose-slot coach-slot" id="coachPose"></span>' +
      '<div><p id="coach" aria-live="polite"></p><div class="info" id="cellInfo">แตะช่องใดก็ได้บนกระดานเพื่อดูว่ามันคืออะไร</div></div></div></section>' +
      '<div class="a-cell">' +
      '<section class="panel"><div class="who"><span class="pose-slot who-slot" id="whoPose"></span>' +
      '<div><div class="nm">น้องเกล็ดน้อย</div><div class="sub" id="modeSub"></div></div></div></section>' +
      '<section class="panel" aria-labelledby="ladH"><h2 id="ladH">สถานะเซลล์</h2><ol class="ladder" id="ladder"></ol>' +
      '<div class="warn" id="ladWarn" style="margin-top:10px"></div></section>' +
      '<div id="sidePanels"></div></div>' +
      '<section class="panel a-log" aria-labelledby="logH"><h2 id="logH">บันทึก</h2><ul class="log" id="log"></ul></section>' +
      '<section class="panel a-legend" aria-labelledby="legH"><h2 id="legH">สัญลักษณ์</h2><div class="legend" id="legend"></div></section>' +
      '</main></div>';
    this.svg = document.getElementById('svg');
    this.bind();
  };

  Game.prototype.bind = function () {
    var self = this;
    this.svg.addEventListener('click', function (ev) {
      var g = ev.target.closest && ev.target.closest('.cell');
      if (!g) return;
      var c = +g.getAttribute('data-c'), r = +g.getAttribute('data-r');
      document.getElementById('cellInfo').textContent = self.cellInfo(c, r);
      self.walkTo(c, r);
    });
    this.svg.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var g = ev.target.closest && ev.target.closest('.cell');
      if (!g) return;
      ev.preventDefault();
      var c = +g.getAttribute('data-c'), r = +g.getAttribute('data-r');
      self.walkTo(c, r, function () { var n = self.svg.querySelector('.cell.movable'); if (n) n.focus(); });
    });
    document.getElementById('actions').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b || b.disabled) return;
      if (b.id === 'btnEnd') self.endTurn(); else self.doAction(b.getAttribute('data-act'));
    });
    this.keyHandler = function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      var t = ev.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (document.getElementById('intro') && !document.getElementById('intro').hidden) return;
      var sum = document.getElementById('summary');
      if (sum && !sum.hidden) return;
      var k = ev.key.toLowerCase();
      if (k === 'e' || k === 'enter') {
        if (t && t.closest && t.closest('.cell')) return;
        ev.preventDefault(); self.endTurn(); return;
      }
      if (self.hotkeys && self.hotkeys[k]) { ev.preventDefault(); self.doAction(self.hotkeys[k]); }
    };
    document.addEventListener('keydown', this.keyHandler);
    document.getElementById('btnRestart').addEventListener('click', function () { Thrombo.play(self.stage.id, self.mode); });
    document.getElementById('btnHub').addEventListener('click', function () { Thrombo.hub(); });
    document.getElementById('btnHelp').addEventListener('click', function () { Thrombo.intro(self.stage, self.mode, true); });
  };

  /* ---------------- scene + board ---------------- */
  Game.prototype.buildBoard = function () {
    var st = this.stage, api = this.api;
    var W = OX + S * 2 + (st.cols - 1) * 1.5 * S + 4;
    var H = OY + HH / 2 + (st.rows - 1) * HH + HH + 6;
    this.W = W; this.H = H;
    this.svg.setAttribute('viewBox', '0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1));
    this.svg.innerHTML = '';

    var prof = el('g', { class: 'prof', 'aria-hidden': 'true' }, this.svg);
    for (var r = 1; r < st.rows - 1; r++) {
      var y = cy(0, r), len = (st.speed[r] || 0) * 8;
      if (!len) continue;
      el('line', { x1: 3, y1: y, x2: 3 + len, y2: y }, prof);
      el('path', { class: 'head', d: 'M' + (3 + len + 4) + ' ' + y + ' l-5 -3 v6 z' }, prof);
      var tx = el('text', { x: 3, y: y - 4 }, prof); tx.textContent = st.speed[r];
    }

    this.gScene = el('g', {}, this.svg);
    this.gCells = el('g', {}, this.svg);
    this.gFx = el('g', {}, this.svg);
    this.gToks = el('g', {}, this.svg);
    this.gBadge = el('g', {}, this.svg);
    this.cellEls = {}; this.tokEls = {};

    for (var c = 0; c < st.cols; c++) {
      for (var rr = 0; rr < st.rows; rr++) {
        var g = el('g', { class: 'cell', 'data-c': c, 'data-r': rr, role: 'button', tabindex: '-1' }, this.gCells);
        el('polygon', { points: hexPts(cx(c), cy(c, rr), S - 0.8) }, g);
        this.cellEls[c + ',' + rr] = g;
      }
    }
    this.paintScene();
  };

  /* the painted vessel: tissue bands, lumen depth, and whatever the stage adds */
  Game.prototype.paintScene = function () {
    var st = this.stage, api = this.api, g = this.gScene, W = this.W, H = this.H;
    g.innerHTML = '';
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#lumenDeep)' }, g);

    // blurred cells drifting deep in the stream
    var bok = el('g', { filter: 'url(#bokeh)', opacity: '0.5' }, g);
    for (var i = 0; i < 9; i++) {
      var bx = (i * 137) % (W - 40) + 20, by = OY + HH + ((i * 61) % Math.max(1, (st.rows - 3) * HH));
      el('ellipse', { cx: bx.toFixed(1), cy: by.toFixed(1), rx: 13, ry: 10, fill: '#7E2630', opacity: 0.55 }, bok);
    }

    var topY = cy(0, 0) + HH * 0.5, botY = cy(0, st.rows - 1) - HH * 0.5;
    g.appendChild(this.tissueBand(topY, -1, 'url(#wallTop)'));
    g.appendChild(this.tissueBand(botY, 1, 'url(#wallBottom)'));

    // a stage with artwork lays it over the painted scene, which stays as the fallback
    var art = st.art && window.ART && window.ART[st.art];
    if (art) {
      // a stage can place its plate so that the vessel in the picture lines up with the board
      var box = st.artRect ? st.artRect(W, H) : { x: 0, y: 0, w: W, h: H };
      el('image', {
        href: art, x: box.x, y: box.y, width: box.w, height: box.h,
        preserveAspectRatio: st.artRect ? 'xMidYMid meet' : 'xMidYMid slice',
        filter: 'url(#artSoft)'
      }, g);
      el('rect', { x: 0, y: 0, width: W, height: H, fill: '#140810', opacity: 0.3 }, g);
    }

    // per-tile features on the wall rows
    var feat = el('g', {}, g);
    for (var c = 0; c < st.cols; c++) {
      for (var r = 0; r < st.rows; r++) {
        var k = api.kind(c, r);
        if (k === 'lumen' || k === 'wall') continue;
        if (art) this.markTile(feat, k, c, r);
        else this.paintTile(feat, k, c, r);
      }
    }
    if (st.scene) st.scene(api, g, { cx: cx, cy: cy, el: el, S: S, HH: HH, W: W, H: H });
  };

  Game.prototype.tissueBand = function (edgeY, dir, fill) {
    var st = this.stage, W = this.W, H = this.H;
    var g = el('g', { filter: 'url(#wallTex)' });
    var d = 'M-6 ' + (dir < 0 ? -8 : H + 8) + ' L-6 ' + edgeY.toFixed(1);
    for (var x = 0; x <= W + 10; x += 12) {
      var wob = Math.sin(x / (S * 1.5) * Math.PI) * (HH * 0.26) + Math.sin(x / 37) * 2.2;
      d += ' L' + x + ' ' + (edgeY + wob * dir * -1).toFixed(1);
    }
    d += ' L' + (W + 10) + ' ' + (dir < 0 ? -8 : H + 8) + ' Z';
    el('path', { d: d, fill: fill }, g);
    // endothelial lining: flattened cells with nuclei along the inner edge
    var lining = el('g', {}, g);
    for (var i = 0; i < st.cols * 2; i++) {
      var ex = 10 + i * (W / (st.cols * 2)), wob2 = Math.sin(ex / (S * 1.5) * Math.PI) * (HH * 0.26);
      var ey = edgeY - wob2 * dir + dir * 6.5;
      el('ellipse', { cx: ex.toFixed(1), cy: ey.toFixed(1), rx: 11, ry: 5.2, fill: 'url(#endoShine)' }, lining);
      el('ellipse', { cx: ex.toFixed(1), cy: ey.toFixed(1), rx: 3.1, ry: 2.2, fill: '#D59FA6', opacity: '0.45' }, lining);
    }
    return g;
  };

  // over artwork the tiles only need a readable marker, not a second drawing
  var MARK = { collagen: '#D9B98A', vwf: '#5ED6C2', leak: '#F2761F', wound: '#F2761F', tf: '#9A86D8' };
  Game.prototype.markTile = function (parent, kind, c, r) {
    var color = MARK[kind] || '#F2B84B';
    var g = el('g', {}, parent);
    el('polygon', {
      points: hexPts(cx(c), cy(c, r), S - 1.5), fill: color, 'fill-opacity': 0.3,
      stroke: color, 'stroke-width': 1.6, 'stroke-opacity': 0.85
    }, g);
    el('polygon', {
      points: hexPts(cx(c), cy(c, r), S - 4.5), fill: 'none',
      stroke: '#1A0A0C', 'stroke-width': 1, 'stroke-opacity': 0.35
    }, g);
  };

  Game.prototype.paintTile = function (parent, kind, c, r) {
    var st = this.stage, x = cx(c), y = cy(c, r), api = this.api;
    if (st.paintTile && st.paintTile(api, parent, kind, c, r, { x: x, y: y, el: el, S: S })) return;
    if (kind === 'collagen' || kind === 'vwf') {
      var gg = el('g', {}, parent);
      el('ellipse', { cx: x, cy: y - 2, rx: S * 0.88, ry: S * 0.62, fill: '#3A2416', opacity: '0.85' }, gg);
      for (var i = 0; i < 5; i++) {
        var yy = y - 12 + i * 5.5;
        el('path', {
          d: 'M' + (x - 17) + ' ' + yy + ' q 8 ' + (i % 2 ? -3 : 3) + ' 17 0 q 8 ' + (i % 2 ? 3 : -3) + ' 17 0',
          fill: 'none', stroke: 'url(#collagenFib)', 'stroke-width': 2.1, 'stroke-linecap': 'round', opacity: 0.9
        }, gg);
      }
      if (kind === 'vwf') {
        for (var j = 0; j < 3; j++) {
          var sx = x - 12 + j * 12;
          el('path', {
            class: 'vwf-strand', d: 'M' + sx + ' ' + (y - 14) + ' q 5 -8 1 -15 q -4 -7 2 -13',
            fill: 'none', stroke: '#5ED6C2', 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: 0.85
          }, gg);
        }
      }
    } else if (kind === 'leak' || kind === 'wound') {
      var gw = el('g', {}, parent);
      el('ellipse', { cx: x, cy: y, rx: S * 0.95, ry: S * 0.8, fill: 'url(#woundFill)' }, gw);
      el('ellipse', { cx: x, cy: y + 4, rx: S * 0.6, ry: S * 0.42, fill: '#4A1405', opacity: '0.75' }, gw);
      for (var k = 0; k < 4; k++) {
        el('path', {
          d: 'M' + (x - 15 + k * 4) + ' ' + (y - 14) + ' q 6 8 2 18', fill: 'none',
          stroke: '#E8C79A', 'stroke-width': 1.5, opacity: 0.5
        }, gw);
      }
    } else if (kind === 'tf') {
      var gt = el('g', {}, parent);
      el('ellipse', { cx: x, cy: y, rx: S * 0.85, ry: S * 0.68, fill: 'url(#tfCell)' }, gt);
      el('ellipse', { cx: x - 3, cy: y - 2, rx: 6, ry: 5, fill: '#1F1733', opacity: '0.8' }, gt);
      for (var m = 0; m < 5; m++) {
        var a = -Math.PI * 0.85 + m * 0.42;
        el('line', {
          x1: (x + Math.cos(a) * 13).toFixed(1), y1: (y + Math.sin(a) * 11).toFixed(1),
          x2: (x + Math.cos(a) * 19).toFixed(1), y2: (y + Math.sin(a) * 17).toFixed(1),
          stroke: '#B9A6E8', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.85
        }, gt);
      }
    }
  };

  /* ---------------- tokens ---------------- */
  Game.prototype.tokenFor = function (e) {
    var g = this.tokEls[e.id];
    if (g) return g;
    g = el('g', { class: 'tok' }, this.gToks);
    el('ellipse', { class: 'shadow', cx: 0, cy: 15, rx: 13, ry: 4 }, g);
    if (e.kind === 'player') {
      el('line', { class: 'tether', x1: 0, y1: 6, x2: 4, y2: HH * 0.6 }, g);
      el('circle', { class: 'glow', r: 19, cx: 0, cy: 0 }, g);
      el('circle', { class: 'ps-ring', r: 16, cx: 0, cy: 0 }, g);
      var an = el('g', { class: 'anchor' }, g);
      el('rect', { x: -12, y: 13, width: 24, height: 4, rx: 2 }, an);
      var bob = el('g', { class: 'bob' }, g);
      var flip = el('g', { class: 'flip' }, bob);
      if (sprite('float')) {
        el('image', { class: 'kimg', href: sprite('float').src, x: -16, y: -19, width: 32, height: 36 }, flip);
        g.classList.add('raster');
      } else {
        el('use', { href: '#kled', x: -16, y: -19, width: 32, height: 36 }, flip);
      }
      var lk = el('g', { class: 'link' }, g);
      el('line', { x1: -20, y1: 0, x2: -15, y2: 0 }, lk);
      el('line', { x1: 15, y1: 0, x2: 20, y2: 0 }, lk);
    } else if (e.kind === 'plt') {
      el('use', { href: '#pltSprite', x: -15, y: -10, width: 30, height: 20 }, g);
      var lk2 = el('g', { class: 'link' }, g);
      el('line', { x1: -18, y1: 0, x2: -13, y2: 0 }, lk2);
      el('line', { x1: 13, y1: 0, x2: 18, y2: 0 }, lk2);
    } else if (e.kind === 'rbc') {
      el('use', { href: '#rbcSprite', x: -16, y: -12, width: 32, height: 24 }, g);
    } else if (e.kind === 'clot') {
      el('circle', { r: 11, fill: '#55202B', stroke: '#8A3A46', 'stroke-width': 1.4 }, g);
      el('circle', { cx: -3, cy: -3, r: 4.5, fill: '#7B2F3B', opacity: 0.9 }, g);
      el('circle', { cx: 4, cy: 3, r: 3.2, fill: '#3E1620', opacity: 0.9 }, g);
    } else if (e.kind === 'fibrin') {
      var f = el('g', {}, g);
      for (var i = 0; i < 4; i++) {
        el('line', { x1: -16, y1: -9 + i * 6, x2: 16, y2: -9 + i * 6, stroke: 'url(#fibrinG)', 'stroke-width': 2, 'stroke-linecap': 'round' }, f);
      }
    }
    this.tokEls[e.id] = g;
    g.style.transition = 'none';
    g.style.transform = 'translate(' + cx(e.c) + 'px,' + cy(e.c, e.r) + 'px)';
    g.getBoundingClientRect();
    g.style.transition = '';
    return g;
  };

  Game.prototype.renderTokens = function () {
    var alive = {}, st = this.stage, self = this;
    this.G.ents.forEach(function (e) {
      if (e.gone) return;
      alive[e.id] = 1;
      var g = self.tokenFor(e);
      if (e.jump) g.style.transition = 'none';
      g.style.transform = 'translate(' + cx(e.c) + 'px,' + cy(e.c, e.r) + 'px)';
      if (e.jump) { g.getBoundingClientRect(); g.style.transition = ''; e.jump = false; }
      var cls = 'tok' + (g.classList.contains('walking') ? ' walking' : '') + (g.classList.contains('raster') ? ' raster' : '');
      if (e.kind === 'player') cls += ' s-' + (e.state || 'resting');
      if (e.stable) cls += ' stable';
      if (e.kind === 'plt') cls += e.state === 'plug' ? ' plug' : ' flowing';
      g.setAttribute('class', cls);
      if (e.kind === 'player') {
        g.style.setProperty('--kled-pods', (e.state === 'activated' || e.state === 'procoagulant') ? 'inline' : 'none');
        var flip = g.querySelector('.flip');
        if (flip) flip.setAttribute('transform', e.face === -1 ? 'scale(-1,1)' : 'scale(1,1)');
        var kimg = g.querySelector('.kimg');
        if (kimg) {
          var s = sprite(self.currentPose(e)) || sprite('float');
          // size by the body, not the picture, so poses with effects keep the same cell size
          var k = 41 / s.bh, bw = s.w * k, bh = s.h * k;
          kimg.setAttribute('href', s.src);
          kimg.setAttribute('width', bw.toFixed(1));
          kimg.setAttribute('height', bh.toFixed(1));
          kimg.setAttribute('x', (-(s.bx + s.bw / 2) * k).toFixed(1));
          kimg.setAttribute('y', (16 - (s.by + s.bh) * k).toFixed(1));
        }
      }
      if (e.kind === 'plt') {
        var u = g.querySelector('use');
        if (u) u.setAttribute('opacity', e.state === 'plug' ? '1' : '0.85');
      }
    });
    Object.keys(this.tokEls).forEach(function (id) {
      if (!alive[id]) {
        var g = self.tokEls[id];
        g.style.opacity = '0';
        setTimeout(function () { g.remove(); }, 320);
        delete self.tokEls[id];
      }
    });
    var p = this.player();
    if (p && this.tokEls[p.id]) this.gToks.appendChild(this.tokEls[p.id]);
    this.gBadge.innerHTML = '';
    if (st.badges) {
      var list = st.badges(this.api) || [];
      var bx = p ? cx(p.c) : 0, by = p ? cy(p.c, p.r) : 0;
      list.forEach(function (b, i) {
        var gg = el('g', { transform: 'translate(' + bx + ',' + (by - 24 - i * 13) + ')' }, self.gBadge);
        var w = b.text.length > 3 ? 36 : 24;
        el('rect', { x: -w / 2, y: -6, width: w, height: 12, rx: 3, fill: '#2A1A1E', stroke: b.color || '#F2B84B', 'stroke-width': 1.2 }, gg);
        var t = el('text', { x: 0, y: 3, 'text-anchor': 'middle', 'font-size': 8.5, fill: b.color || '#F2B84B', 'font-family': 'inherit' }, gg);
        t.textContent = b.text;
      });
    }
  };

  Game.prototype.cellInfo = function (c, r) {
    var st = this.stage, k = this.api.kind(c, r), e = this.at(c, r), s = st.cellInfo ? st.cellInfo(this.api, k, c, r) : '';
    if (!s) {
      if (k === 'wall') s = 'endothelium ปกติ ผิวนี้ต้านการแข็งตัว ปล่อย NO และ PGI₂';
      else s = 'ช่องหลอดเลือด (lumen) แถวนี้กระแสพาไป ' + (st.speed[r] || 0) + ' ช่องต่อเทิร์น';
    }
    if (e) {
      if (e.kind === 'player') s = 'น้องเกล็ดน้อย · ' + (st.stateName ? st.stateName(e.state) : e.state) + ' · ' + s;
      else if (e.kind === 'rbc') s = 'เม็ดเลือดแดง · ' + s;
      else if (e.kind === 'plt') s = (e.state === 'plug' ? 'เกล็ดเลือดในก้อนอุด' + (e.stable ? ' เชื่อมแล้ว' : ' ยังไม่เชื่อม') : 'เกล็ดเลือดที่ลอยผ่าน') + ' · ' + s;
    }
    return s;
  };

  Game.prototype.renderCells = function () {
    var st = this.stage, api = this.api, reach = this.reachable();
    for (var key in this.cellEls) {
      var g = this.cellEls[key], c = +g.getAttribute('data-c'), r = +g.getAttribute('data-r');
      var k = api.kind(c, r), mv = !!reach[key];
      g.setAttribute('class', 'cell k-' + k + (mv ? ' movable' : ''));
      g.setAttribute('tabindex', mv ? '0' : '-1');
      g.setAttribute('aria-label', this.cellInfo(c, r) + (mv ? ' · แตะเพื่อเดินมาที่นี่ (' + reach[key] + ' AP)' : ''));
      var label = st.tileLabel ? st.tileLabel(api, k, c, r) : '';
      var t = g.querySelector('text');
      if (label) {
        if (!t) t = el('text', { x: cx(c), y: cy(c, r) + 3.5 }, g);
        t.textContent = label;
      } else if (t) t.remove();
      this.labels = this.labels || {};
      if (this.labels[key] !== undefined && this.labels[key] !== label) {
        g.classList.add('pop');
        (function (node) { setTimeout(function () { node.classList.remove('pop'); }, 620); })(g);
      }
      this.labels[key] = label;
    }
    this.gFx.innerHTML = '';
    var self = this;
    this.seenFields = this.seenFields || {};
    (this.G.fields || []).forEach(function (f) {
      if (!f.uid) f.uid = 'f' + (++FIELD_SEQ);
      var fresh = !self.seenFields[f.uid];
      self.seenFields[f.uid] = 1;
      el('circle', {
        class: 'field ' + f.type + (fresh ? ' born' : ''),
        cx: cx(f.c), cy: cy(f.c, f.r), r: (f.radius + 0.45) * HH
      }, self.gFx);
    });
    if (st.fx) st.fx(api, this.gFx, { cx: cx, cy: cy, el: el, S: S, HH: HH });
  };

  /* ---------------- panels ---------------- */
  Game.prototype.renderPanels = function () {
    var st = this.stage, G = this.G, api = this.api, p = this.player(), self = this;
    document.getElementById('turn').textContent = G.turn;
    if (st.phases) document.getElementById('phase').textContent = st.phases(api);
    document.getElementById('modeSub').textContent = st.modeLabel ? st.modeLabel(G.mode) : 'เกล็ดเลือด 1 เซลล์';
    var pips = '';
    for (var i = 0; i < (st.ap || 3); i++) pips += '<span class="pip' + (i < G.ap ? '' : ' off') + '"></span>';
    var pipEl = document.getElementById('apPips');
    pipEl.innerHTML = pips;
    pipEl.setAttribute('aria-label', 'เหลือ ' + G.ap + ' จาก ' + (st.ap || 3) + ' AP');
    document.getElementById('apHint').textContent =
      (st.anchored && st.anchored(G)) ? 'ยึดเกาะแล้ว เคลื่อนที่เองไม่ได้' : 'แตะช่องที่มีกรอบเส้นประเพื่อเดินไป ช่องละ 1 AP';

    document.getElementById('bNum').textContent = G.bleed + ' / ' + st.maxB;
    document.getElementById('tNum').textContent = G.thromb + ' / ' + st.maxT;
    document.getElementById('bBar').style.width = Math.min(100, G.bleed / st.maxB * 100) + '%';
    document.getElementById('tBar').style.width = Math.min(100, G.thromb / st.maxT * 100) + '%';
    [['bMeter', 'lastB', G.bleed], ['tMeter', 'lastT', G.thromb]].forEach(function (m) {
      var elm = document.getElementById(m[0]);
      if (self[m[1]] != null && m[2] > self[m[1]] && elm) {
        elm.classList.remove('hit');
        void elm.offsetWidth;
        elm.classList.add('hit');
      }
      self[m[1]] = m[2];
    });
    document.getElementById('bMeter').setAttribute('aria-valuenow', G.bleed);
    document.getElementById('tMeter').setAttribute('aria-valuenow', G.thromb);
    document.getElementById('balNote').textContent = st.balanceNote ? st.balanceNote(api) : '';

    var idx = st.ladderIndex ? st.ladderIndex(api) : 0;
    document.getElementById('ladder').innerHTML = (st.ladder || []).map(function (s, i) {
      var cls = i === idx ? 'now' : i < idx ? 'done' : '';
      return '<li class="' + cls + '"' + (i === idx ? ' aria-current="step"' : '') + '>' + s.t + (i < idx ? ' ✓' : '') +
        '<small>' + s.d + '</small></li>';
    }).join('');
    document.getElementById('ladWarn').textContent = st.warn ? (st.warn(api) || '') : '';

    document.getElementById('sidePanels').innerHTML = (st.panels ? st.panels(api) : []).map(function (sec) {
      return '<section class="panel"><h2>' + esc(sec.h) + '</h2>' + sec.html + '</section>';
    }).join('');

    var html = '', slot = 0;
    this.hotkeys = {};
    (st.actions || []).forEach(function (a) {
      if (a.hidden && a.hidden(api)) return;
      var why = G.over ? 'จบด่านแล้ว' : (G.busy ? 'กำลังเดิน' : a.check(api));
      if (!why && G.ap < a.cost) why = 'AP ไม่พอ';
      var sub = typeof a.sub === 'function' ? a.sub(api) : a.sub;
      var trap = a.trap && a.trap(api);
      slot += 1;
      self.hotkeys[String(slot)] = a.id;
      html += '<button type="button" class="act' + (why || trap ? '' : ' ready') + '" data-act="' + a.id + '"' + (why ? ' disabled' : '') + '>' +
        '<span class="key">' + slot + '</span>' +
        '<span class="cost">' + a.cost + ' AP</span>' +
        '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#' + icon(a.id) + '"/></svg>' +
        '<span class="t">' + a.t + '</span><span class="s">' + esc(why || sub || '') + '</span></button>';
    });
    html += '<button type="button" class="act end" id="btnEnd"' + (G.over || G.busy ? ' disabled' : '') + '>' +
      '<span class="key dark">E</span>' +
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-end"/></svg>' +
      '<span class="t">จบเทิร์น</span><span class="s">กระแสเลือดไหล</span></button>';
    document.getElementById('actions').innerHTML = html;

    document.getElementById('coach').textContent = st.coach(api);
    document.getElementById('log').innerHTML = G.log.slice(0, 40).map(function (l) {
      return '<li class="' + l.cls + '"><b>เทิร์น ' + l.turn + '</b> · ' + l.text + '</li>';
    }).join('');
    document.getElementById('legend').innerHTML = (st.legend || []).map(function (L) {
      var mark = (L.sprite === 'kled' && sprite('st_resting')) ? poseImg('st_resting', 22)
        : L.sprite
        ? '<svg width="18" height="20" aria-hidden="true"><use href="#' + L.sprite + '"/></svg>'
        : '<span class="' + (L.dot ? 'dot' : 'sw') + '" style="background:' + L.color + (L.border ? ';border:' + L.border : '') + '"></span>';
      return '<div>' + mark + ' ' + esc(L.text) + '</div>';
    }).join('');
    this.renderPortraits();
  };

  Game.prototype.render = function () { this.renderCells(); this.renderTokens(); this.renderPanels(); };

  /* ---------------- turn loop ---------------- */
  Game.prototype.doAction = function (id) {
    var G = this.G, api = this.api;
    if (G.over || G.busy) return;
    var a = (this.stage.actions || []).filter(function (x) { return x.id === id; })[0];
    if (!a || (a.hidden && a.hidden(api)) || a.check(api) || G.ap < a.cost) return;
    G.ap -= a.cost;
    var before = G.log.length;
    a.run(api);
    var newest = G.log.length > before ? G.log[0] : null;
    if (newest && newest.cls === 'bad') this.flash('surprised', 1200);
    else if (ACTION_POSE[id]) this.flash(ACTION_POSE[id], 1000);
    this.render();
  };

  Game.prototype.drift = function () {
    var st = this.stage, G = this.G, self = this;
    var movers = G.ents.filter(function (e) {
      return !e.gone && (e.kind === 'rbc' || (e.kind === 'plt' && e.state !== 'plug') ||
        (e.kind === 'player' && st.playerDrifts !== false && !(st.anchored && st.anchored(G))));
    });
    movers.sort(function (a, b) { return b.c - a.c; });
    movers.forEach(function (e) {
      var sp = st.speed[e.r] || 0;
      for (var i = 0; i < sp; i++) {
        if (st.onDriftStep && st.onDriftStep(self.api, e)) return;
        var nc = e.c + 1;
        if (nc >= st.cols) {
          if (e.kind !== 'player') { e.gone = true; return; }
          var rows = [e.r];
          for (var k = 1; k < st.rows - 1; k++) rows.push(k);
          for (var j = 0; j < rows.length; j++) if (!self.at(0, rows[j])) { e.c = 0; e.r = rows[j]; break; }
          e.jump = true;
          self.addLog('กระแสพาน้องเกล็ดน้อยเลยจุดเกิดเหตุไป ต้องวนกลับมาใหม่', 'bad');
          return;
        }
        if (self.at(nc, e.r)) break;
        e.c = nc;
        e.face = 1;
      }
      if (st.onDriftStep) st.onDriftStep(self.api, e);
    });
    G.ents = G.ents.filter(function (e) { return !e.gone; });
    if (st.spawn) st.spawn(this.api);
  };

  Game.prototype.endTurn = function () {
    var st = this.stage, G = this.G, api = this.api, self = this;
    if (G.over || G.busy) return;
    G.busy = true;
    st.endTurn(api);
    if (G.over) { G.busy = false; return; }
    var pl = this.player(), was = pl ? pl.c + ',' + pl.r : '';
    if (st.flowDrift !== false) this.drift();
    if (pl) {
      if (pl.jump) this.flash('upside', 1300);                  // swept past the wound
      else if (pl.c + ',' + pl.r !== was) this.flash('swim', 800); // carried along by the flow
    }
    if (st.afterDrift) st.afterDrift(api);
    if (G.over) { G.busy = false; return; }

    if (G.thromb >= st.maxT) { G.thromb = st.maxT; G.busy = false; this.finish('thrombosis'); return; }
    if (G.bleed >= st.maxB) { G.bleed = st.maxB; G.busy = false; this.finish('bleeding'); return; }

    if (st.win(api)) {
      G.held += 1;
      if (G.held >= (st.holdTurns == null ? 1 : st.holdTurns)) { G.busy = false; this.finish('win'); return; }
      if (st.holdNote) this.addLog(st.holdNote, 'good');
    } else if (G.held) {
      G.held = 0;
      if (st.lostHoldNote) this.addLog(st.lostHoldNote, 'bad');
    }

    G.turn += 1;
    G.ap = st.ap || 3;
    G.busy = false;
    this.render();
  };

  Game.prototype.finish = function (res) {
    var st = this.stage, G = this.G, self = this;
    G.over = res;
    this.posePulse = null;
    this.addLog(st.endLog ? st.endLog(res) : (res === 'win' ? 'ผ่านด่าน' : 'จบด่าน'), res === 'win' ? 'good' : 'bad');
    if (res === 'win') markCleared(st.id);
    this.render();
    var game = this.G;
    setTimeout(function () { if (self.G === game) Thrombo.summary(self, res); }, 650);
  };

  /* ---------------- overlays ---------------- */
  function overlay(id, html) {
    var ov = document.getElementById(id);
    if (!ov) { ov = h('div', { class: 'overlay', id: id, role: 'dialog', 'aria-modal': 'true' }, document.body); }
    ov.innerHTML = '<div class="sheet">' + html + '</div>';
    ov.hidden = false;
    ov.scrollTop = 0;
    return ov;
  }
  function closeOverlay(id) { var ov = document.getElementById(id); if (ov) ov.hidden = true; }

  var API = {
    stages: function () {
      return Object.keys(window.STAGES).map(function (k) { return window.STAGES[k]; })
        .sort(function (a, b) { return a.id - b.id; });
    },

    hub: function () {
      if (API.current && API.current.keyHandler) document.removeEventListener('keydown', API.current.keyHandler);
      if (API.current && API.current.flow) API.current.flow.stop();
      API.current = null;
      closeOverlay('intro'); closeOverlay('summary');
      var done = cleared();
      var cards = API.stages().map(function (s) {
        return '<button class="stage-card" type="button" data-stage="' + s.id + '">' +
          '<div class="hd"><span class="no">ด่าน ' + s.id + '</span>' +
          (done.indexOf(s.id) >= 0 ? '<span class="done">✓ ผ่านแล้ว</span>' : '<span class="ds">' + esc(s.shear) + '</span>') + '</div>' +
          '<div class="nm">' + esc(s.place) + '</div>' +
          '<div class="ds">' + esc(s.learn) + '</div></button>';
      }).join('');
      document.getElementById('app').innerHTML =
        '<div class="wrap hub">' +
        '<div class="hub-hero">' + poseImg('wave', 140, 'hero-kled') +
        '<div>' + logo('big') + '<h1>เส้นทางเกล็ดเลือด</h1>' +
        '<p class="lede">เล่นเป็นน้องเกล็ดน้อย เกล็ดเลือดหนึ่งเซลล์ที่ต้องปิดแผลให้ได้โดยไม่ทำให้หลอดเลือดอุดตัน ' +
        'แต่ละด่านสอนหนึ่งขั้นของ hemostasis เลือกด่านที่ต้องการได้เลย</p></div></div>' +
        '<div class="stages">' + cards + '</div>' +
        '<div class="hub-prog">ผ่านแล้ว <b>' + done.length + ' / ' + API.stages().length + '</b> ด่าน · กดเลข 1-9 เพื่อใช้แอ็กชัน และกด E เพื่อจบเทิร์นได้เมื่ออยู่ในด่าน</div>' +
        '<div class="hub-note">ร่างสื่อการสอนสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าตัวเลขในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · ' +
        'ความคืบหน้าเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น</div></div>';
      document.querySelector('.stages').addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-stage]');
        if (b) API.play(+b.getAttribute('data-stage'));
      });
      try { location.hash = ''; } catch (e) { /* hash is a nicety */ }
    },

    intro: function (stage, mode, resume) {
      var modes = stage.modes || [];
      var html =
        '<div class="intro-hero">' + poseImg('present', 104, 'hero-kled') +
        '<div>' + logo('small') + '<div class="eyebrow">ด่าน ' + stage.id + '</div><h1>' + esc(stage.place) + '</h1>' +
        '<div style="color:var(--fg-2)">' + esc(stage.shear) + ' · ' + esc(stage.learn) + '</div></div></div>' +
        '<p>' + stage.intro.lead + '</p>' +
        '<h2>ลำดับที่ต้องทำ</h2><ol>' + stage.intro.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
        (stage.intro.note ? '<p style="color:var(--fg-2);font-size:13px">' + stage.intro.note + '</p>' : '') +
        (modes.length > 1 ? '<div class="mode-row"><span class="mode-note">เลือกผู้ป่วย:</span>' +
          modes.map(function (m) {
            return '<button class="mode-btn" type="button" data-mode="' + m.id + '" aria-pressed="' + (m.id === mode) + '">' + esc(m.label) + '</button>';
          }).join('') + '</div><div class="mode-note" id="modeDesc">' +
          esc((modes.filter(function (m) { return m.id === mode; })[0] || modes[0]).desc) + '</div>' : '') +
        '<div class="row-btns"><button class="primary" id="btnStart" type="button">' + (resume ? 'กลับไปเล่น' : 'เริ่มด่าน') + '</button>' +
        '<button class="btn-ghost" id="btnHub2" type="button">เลือกด่านอื่น</button></div>';
      var ov = overlay('intro', html);
      ov.querySelector('#btnStart').addEventListener('click', function () {
        closeOverlay('intro');
        if (!resume) API.start(stage, API.pendingMode || mode);
      });
      ov.querySelector('#btnHub2').addEventListener('click', function () { closeOverlay('intro'); API.hub(); });
      API.pendingMode = mode;
      if (modes.length > 1) {
        ov.querySelectorAll('[data-mode]').forEach(function (b) {
          b.addEventListener('click', function () {
            var id = b.getAttribute('data-mode');
            API.pendingMode = id;
            ov.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
            var m = modes.filter(function (x) { return x.id === id; })[0];
            ov.querySelector('#modeDesc').textContent = m ? m.desc : '';
            if (resume && API.current) { closeOverlay('intro'); API.play(stage.id, id); }
          });
        });
      }
      return ov;
    },

    play: function (id, mode) {
      var stage = window.STAGES[id];
      if (!stage) { API.hub(); return; }
      if (API.current && API.current.keyHandler) document.removeEventListener('keydown', API.current.keyHandler);
      if (API.current && API.current.flow) API.current.flow.stop();
      API.current = null;
      document.getElementById('app').innerHTML = '';
      closeOverlay('summary');
      API.pendingMode = mode || (stage.modes && stage.modes[0] && stage.modes[0].id) || 'normal';
      API.intro(stage, API.pendingMode, false);
      try { location.hash = 'stage-' + id; } catch (e) { /* hash is a nicety */ }
    },

    start: function (stage, mode) {
      if (API.current && API.current.keyHandler) document.removeEventListener('keydown', API.current.keyHandler);
      if (API.current && API.current.flow) API.current.flow.stop();
      API.current = new Game(stage, mode);
      window.__T = API.current;
      return API.current;
    },

    summary: function (game, res) {
      var st = game.stage, G = game.G, sum = st.summary, win = res === 'win';
      var rows = (sum.stats(game.api) || []).map(function (r) {
        return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + esc(r[1]) + '</td></tr>';
      }).join('');
      var map = '<div class="tbl-scroll"><table class="map"><thead><tr><th>สิ่งที่เกิดในเกม</th><th>กลไกจริง</th></tr></thead><tbody>' +
        sum.map.map(function (m) { return '<tr><td>' + m[0] + '</td><td>' + m[1] + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
      var quiz = sum.quiz.map(function (q, i) {
        return '<div class="q" data-q="' + i + '"><p class="stem">' + (i + 1) + '. ' + esc(q.stem) + '</p><div class="opts">' +
          q.opts.map(function (o, j) { return '<button type="button" class="opt" data-q="' + i + '" data-o="' + j + '">' + String.fromCharCode(65 + j) + '. ' + esc(o) + '</button>'; }).join('') +
          '</div><div class="why" hidden></div></div>';
      }).join('');
      var next = window.STAGES[st.id + 1];
      var html =
        '<div class="eyebrow">สรุปการเรียนรู้ · ด่าน ' + st.id + (st.modeLabel ? ' · ' + esc(st.modeLabel(G.mode)) : '') + '</div>' +
        '<div class="result">' + poseImg(win ? 'arms_up' : res === 'bleeding' ? 'dizzy' : 'gasp', 96, 'hero-kled') +
        '<h1>' + esc(sum.title(res, game.api)) + '</h1>' +
        '<span class="tag ' + (win ? 'win' : 'lose') + '">' + (win ? '✓ ผ่านด่าน' : '✕ ยังไม่ผ่าน') + '</span></div>' +
        '<p>' + sum.lesson(res, game.api) + '</p>' +
        '<h2>ผลการเล่น</h2><table class="stats">' + rows + '</table>' +
        '<h2>เกมนี้สอนอะไร</h2>' + map +
        '<h2>เชื่อมกับคลินิก</h2>' + sum.clinic(game.api) +
        '<h2>ทบทวน ' + sum.quiz.length + ' ข้อ</h2>' + quiz +
        '<div class="row-btns">' +
        (win && next ? '<button class="primary" id="btnNext" type="button">ไปด่าน ' + next.id + '</button>' : '<button class="primary" id="btnAgain" type="button">เล่นอีกครั้ง</button>') +
        (win && next ? '<button class="btn-ghost" id="btnAgain" type="button">เล่นด่านนี้ซ้ำ</button>' : '') +
        '<button class="btn-ghost" id="btnHub3" type="button">เลือกด่าน</button>' +
        '<button class="btn-ghost" id="btnBoard" type="button">ดูกระดานสุดท้าย</button></div>' +
        '<div class="note-draft">' + sum.refs + '</div>';
      var ov = overlay('summary', html);
      ov.querySelector('#btnAgain').addEventListener('click', function () { API.play(st.id, G.mode); });
      if (ov.querySelector('#btnNext')) ov.querySelector('#btnNext').addEventListener('click', function () { API.play(next.id); });
      ov.querySelector('#btnHub3').addEventListener('click', function () { API.hub(); });
      ov.querySelector('#btnBoard').addEventListener('click', function () { closeOverlay('summary'); });
      ov.addEventListener('click', function (ev) {
        var b = ev.target.closest('.opt');
        if (!b) return;
        var qi = +b.getAttribute('data-q'), oi = +b.getAttribute('data-o'), q = sum.quiz[qi], box = b.closest('.q');
        if (box.getAttribute('data-done')) return;
        box.setAttribute('data-done', '1');
        box.querySelectorAll('.opt').forEach(function (o, j) {
          if (j === q.ans) { o.classList.add('right'); o.textContent = '✓ ' + o.textContent; }
          else if (j === oi) { o.classList.add('wrong'); o.textContent = '✕ ' + o.textContent; }
          else o.classList.add('fade');
        });
        var why = box.querySelector('.why');
        why.hidden = false;
        why.textContent = (oi === q.ans ? 'ถูกต้อง ' : 'คำตอบคือข้อ ' + String.fromCharCode(65 + q.ans) + ' ') + q.why;
      });
    },

    // the cover comes first; Join leads on to the stage picker, or straight to a linked stage
    cover: function (next) {
      var src = window.ART && window.ART.cover;
      if (!src) { next(); return; }
      var ov = document.getElementById('cover');
      if (!ov) ov = h('div', { id: 'cover', class: 'cover', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'coverTitle' }, document.body);
      ov.innerHTML =
        '<img class="cover-bg" src="' + src + '" alt="" aria-hidden="true">' +
        '<img class="cover-art" src="' + src + '" alt="">' +
        '<h1 class="sr" id="coverTitle">Cutie and Clottie — เกล็ดเลือดตัวน้อยออกปฏิบัติภารกิจห้ามเลือด</h1>' +
        '<div class="cover-cta">' +
        '<button class="join" id="btnJoin" type="button" aria-describedby="coverNote">' +
        '<span class="j1">JOIN</span><span class="j2">เข้าร่วมภารกิจ</span></button>' +
        '<p class="cover-note" id="coverNote">เกมฝึก hemostasis 6 ด่าน · เนื้อหาเป็นร่างรออาจารย์ตรวจทาน</p>' +
        '</div>';
      ov.hidden = false;
      document.documentElement.classList.add('cover-open');
      var btn = ov.querySelector('#btnJoin');
      btn.addEventListener('click', function () {
        ov.hidden = true;
        ov.innerHTML = '';
        document.documentElement.classList.remove('cover-open');
        next();
      });
      setTimeout(function () { btn.focus(); }, 60);
    },

    boot: function () {
      API.cover(function () {
        var m = /^#stage-(\d+)$/.exec(location.hash || '');
        if (m && window.STAGES[+m[1]]) API.play(+m[1]); else API.hub();
      });
      window.addEventListener('hashchange', function () {
        var mm = /^#stage-(\d+)$/.exec(location.hash || '');
        if (mm && window.STAGES[+mm[1]] && (!API.current || API.current.stage.id !== +mm[1])) API.play(+mm[1]);
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { closeOverlay('intro'); if (API.current && API.current.G.over) closeOverlay('summary'); }
      });
    },

    Game: Game,
    util: { el: el, cx: cx, cy: cy, hexDist: hexDist, esc: esc }
  };
  return API;
})();
