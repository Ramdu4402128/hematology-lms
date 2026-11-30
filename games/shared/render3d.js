/* Isometric 3D renderer — a prototype that replaces only the board drawing.
   The rules, panels, coach, summary and quiz all come from the same engine and stage modules
   as the 2D build. The hex layer stays as a transparent SVG on top so that keyboard focus,
   aria labels and taps keep working exactly as before. */
(function () {
  'use strict';
  if (!window.THREE || !window.Thrombo) return;
  var THREE = window.THREE;
  var SQ3 = Math.sqrt(3);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wx(c) { return c * 1.5; }
  function wz(c, r) { return r * SQ3 + (c & 1 ? SQ3 / 2 : 0); }

  // three-step toon ramp
  function toonRamp() {
    var data = new Uint8Array([80, 150, 225, 255]);
    var tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }
  var RAMP = null;
  function toon(color, extra) {
    var o = { color: new THREE.Color(color), gradientMap: RAMP };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new THREE.MeshToonMaterial(o);
  }
  function outlineOf(mesh, scale) {
    var o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x1A0A0C, side: THREE.BackSide }));
    o.scale.multiplyScalar(scale || 1.07);
    o.position.copy(mesh.position);
    o.rotation.copy(mesh.rotation);
    return o;
  }

  var TILE = {
    wall: { color: 0x8A4049, h: 1.15 },
    lumen: { color: 0x4A1E28, h: 0.12 },
    collagen: { color: 0xD9B07A, h: 0.5 },
    vwf: { color: 0x36A795, h: 0.5 },
    leak: { color: 0xD15A1E, h: 0.34 },
    wound: { color: 0xD15A1E, h: 0.34 },
    tf: { color: 0x6E5A9E, h: 0.6 }
  };
  function tileSpec(k) { return TILE[k] || TILE.lumen; }
  function tileH(stage, kind, r) {
    if (kind === 'wall' && r === stage.rows - 1) return 0.4;
    return tileSpec(kind).h;
  }

  /* ---------------- character models ---------------- */
  function kledModel() {
    var g = new THREE.Group();
    var skin = toon(0xF0A454), skinDark = toon(0xD5832F);
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), skin);
    body.scale.set(1, 1.06, 0.95);
    body.position.y = 0.5;
    body.castShadow = true;
    g.add(outlineOf(body, 1.08));
    g.add(body);
    [-1, 1].forEach(function (s) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skinDark);
      ear.position.set(s * 0.3, 0.88, -0.02);
      ear.castShadow = true;
      g.add(ear);
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 4, 10), skinDark);
      arm.position.set(s * 0.46, 0.4, 0.02);
      arm.rotation.z = s * 0.3;
      g.add(arm);
      var foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinDark);
      foot.scale.set(1, 0.7, 1.15);
      foot.position.set(s * 0.19, 0.1, 0.06);
      g.add(foot);
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), new THREE.MeshBasicMaterial({ color: 0xF7ECDB }));
      eye.position.set(s * 0.17, 0.56, 0.37);
      eye.scale.set(1, 1.12, 0.6);
      g.add(eye);
      var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), new THREE.MeshBasicMaterial({ color: 0x19120F }));
      pupil.position.set(s * 0.165, 0.555, 0.43);
      pupil.scale.set(1, 1.1, 0.5);
      g.add(pupil);
      var spark = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
      spark.position.set(s * 0.13, 0.605, 0.46);
      g.add(spark);
    });
    var mouth = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8E2130 }));
    mouth.scale.set(1.25, 0.8, 0.5);
    mouth.position.set(0, 0.41, 0.44);
    g.add(mouth);

    // pseudopods appear when the platelet activates
    var pods = new THREE.Group();
    for (var i = 0; i < 8; i++) {
      var a = Math.PI / 4 * i;
      var pod = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), skinDark);
      pod.position.set(Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.18, Math.sin(a) * 0.46);
      pod.scale.set(1.3, 0.7, 0.7);
      pod.rotation.y = -a;
      pods.add(pod);
    }
    pods.visible = false;
    pods.name = 'pods';
    g.add(pods);
    var halo = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 28),
      new THREE.MeshBasicMaterial({ color: 0xF2B84B, transparent: true, opacity: 0.22 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.02;
    g.add(halo);
    return g;
  }
  function pltModel() {
    var g = new THREE.Group();
    var m = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 12), toon(0xEBD8A8));
    m.scale.set(1, 0.42, 1);
    m.position.y = 0.16;
    m.castShadow = true;
    g.add(m);
    return g;
  }
  function rbcModel() {
    var g = new THREE.Group();
    var m = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 14), toon(0xA33039));
    m.scale.set(1, 0.4, 1);
    m.position.y = 0.2;
    m.castShadow = true;
    g.add(m);
    var dip = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.09, 8, 18), toon(0x6E1F27));
    dip.rotation.x = Math.PI / 2;
    dip.position.y = 0.3;
    g.add(dip);
    return g;
  }
  function clotModel() {
    var g = new THREE.Group();
    var m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), toon(0x55202B));
    m.position.y = 0.3;
    m.castShadow = true;
    g.add(m);
    return g;
  }
  function modelFor(kind) {
    if (kind === 'player') return kledModel();
    if (kind === 'plt') return pltModel();
    if (kind === 'rbc') return rbcModel();
    if (kind === 'clot') return clotModel();
    return pltModel();
  }

  /* ---------------- renderer ---------------- */
  var Game = window.Thrombo.Game;
  var proto = Game.prototype;

  proto.buildBoard = function () {
    var st = this.stage, self = this;
    var board = document.querySelector('.board');
    board.classList.add('is3d');
    RAMP = RAMP || toonRamp();

    var canvas = document.createElement('canvas');
    canvas.className = 'scene3d';
    canvas.setAttribute('aria-hidden', 'true');
    board.insertBefore(canvas, board.firstChild);

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x120A0D, 26, 46);

    var cw = (st.cols - 1) * 1.5, cz = (st.rows - 1) * SQ3;
    var center = new THREE.Vector3(cw / 2, 0, cz / 2);
    var cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
    cam.position.set(center.x + 15, 13, center.z + 15);
    cam.lookAt(center);

    scene.add(new THREE.HemisphereLight(0xFFE0C2, 0x50202A, 1.5));
    var key = new THREE.DirectionalLight(0xFFF0D6, 2.1);
    key.position.set(center.x + 8, 15, center.z + 3);
    key.target.position.copy(center);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    var sc = key.shadow.camera;
    sc.left = -cw * 0.8; sc.right = cw * 0.8; sc.top = cz * 1.3; sc.bottom = -cz * 1.3;
    sc.near = 1; sc.far = 60;
    key.shadow.bias = -0.0015;
    scene.add(key); scene.add(key.target);
    var rim = new THREE.DirectionalLight(0x9FC2FF, 0.75);
    rim.position.set(center.x - 10, 7, center.z - 12);
    scene.add(rim);

    // the lumen floor under everything, so the vessel reads as a channel
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(cw + 10, cz + 10),
      new THREE.MeshToonMaterial({ color: 0x2A1018, gradientMap: RAMP })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, -0.04, center.z);
    floor.receiveShadow = true;
    scene.add(floor);

    // one instanced hex for the whole board
    var hex = new THREE.CylinderGeometry(0.92, 0.92, 1, 6, 1);
    hex.rotateY(Math.PI / 6);
    hex.translate(0, 0.5, 0);
    var tiles = new THREE.InstancedMesh(hex, toon(0xFFFFFF), st.cols * st.rows);
    tiles.castShadow = true; tiles.receiveShadow = true;
    scene.add(tiles);

    var dummy = new THREE.Object3D(), col = new THREE.Color();
    this.tileIndex = {};
    var i = 0;
    for (var c = 0; c < st.cols; c++) {
      for (var r = 0; r < st.rows; r++) {
        var kind = this.api.kind(c, r), spec = tileSpec(kind);
        dummy.position.set(wx(c), 0, wz(c, r));
        dummy.scale.set(1, tileH(st, kind, r), 1);
        dummy.updateMatrix();
        tiles.setMatrixAt(i, dummy.matrix);
        tiles.setColorAt(i, col.setHex(spec.color));
        this.tileIndex[c + ',' + r] = i;
        i += 1;
      }
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;

    this.three = {
      renderer: renderer, scene: scene, cam: cam, tiles: tiles, dummy: dummy, color: new THREE.Color(),
      center: center, cw: cw, cz: cz, canvas: canvas, board: board, tokens: {}, fields: new THREE.Group(), t0: performance.now()
    };
    scene.add(this.three.fields);

    // transparent hex layer on top: taps, focus ring and screen-reader labels
    this.svg = document.getElementById('svg');
    this.svg.innerHTML = '';
    this.tokEls = {};        // the 2D walk code keeps a handle here; 3D has none
    this.gCells = window.Thrombo.util.el('g', {}, this.svg);
    this.cellEls = {};
    for (var c2 = 0; c2 < st.cols; c2++) {
      for (var r2 = 0; r2 < st.rows; r2++) {
        var g = window.Thrombo.util.el('g', { class: 'cell', 'data-c': c2, 'data-r': r2, role: 'button', tabindex: '-1' }, this.gCells);
        window.Thrombo.util.el('polygon', { points: '0,0' }, g);
        this.cellEls[c2 + ',' + r2] = g;
      }
    }

    var host = document.querySelector('.a-board');
    if (host && !host.querySelector('.proto-note')) {
      var note = document.createElement('div');
      note.className = 'proto-note';
      note.innerHTML = 'ต้นแบบ 3D ของด่าน 1 · กติกา ตัวเลข และเนื้อหาทั้งหมดเหมือนเวอร์ชัน 2D ทุกประการ ' +
        'เปลี่ยนเฉพาะวิธีวาดกระดาน ช่องหกเหลี่ยมโปร่งใสที่ทับอยู่ยังกดและใช้คีย์บอร์ดได้เหมือนเดิม';
      host.appendChild(note);
    }
    this.resize3d();
    if (window.ResizeObserver) new ResizeObserver(function () { self.resize3d(); }).observe(board);
    else window.addEventListener('resize', function () { self.resize3d(); });

    var loop = function () {
      self.three.raf = requestAnimationFrame(loop);
      self.tick3d();
    };
    loop();
  };

  proto.resize3d = function () {
    var t = this.three;
    if (!t) return;
    var rect = t.board.getBoundingClientRect();
    var w = Math.max(240, rect.width - 16), h = Math.max(230, Math.round(w * 0.47));
    t.canvas.style.width = w + 'px';
    t.canvas.style.height = h + 'px';
    t.renderer.setSize(w, h, false);
    // fit the whole board: project its bounding box into camera space and frame that
    t.cam.updateMatrixWorld(true);
    var inv = t.cam.matrixWorldInverse, v = new THREE.Vector3();
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    var xs = [-1.1, t.cw + 1.1], ys = [0, 1.2], zs = [-1.1, t.cz + 1.1];
    for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) for (var c = 0; c < 2; c++) {
      v.set(xs[a], ys[b], zs[c]).applyMatrix4(inv);
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
    var pad = 0.25;
    var halfW = (maxX - minX) / 2 + pad, halfH = (maxY - minY) / 2 + pad;
    var aspect = w / h;
    if (halfW / halfH > aspect) halfH = halfW / aspect; else halfW = halfH * aspect;
    var mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    t.cam.left = mx - halfW; t.cam.right = mx + halfW;
    t.cam.top = my + halfH; t.cam.bottom = my - halfH;
    t.cam.updateProjectionMatrix();
    this.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    this.svg.style.position = 'absolute';
    this.svg.style.left = t.canvas.offsetLeft + 'px';
    this.svg.style.top = t.canvas.offsetTop + 'px';
    this.svg.style.width = w + 'px';
    this.svg.style.height = h + 'px';
    this.syncOverlay();
  };

  // project each hex outline into screen space so the taps line up with what is drawn
  proto.syncOverlay = function () {
    var t = this.three, st = this.stage;
    if (!t) return;
    var rect = t.canvas.getBoundingClientRect(), w = rect.width, h = rect.height;
    var v = new THREE.Vector3();
    for (var key in this.cellEls) {
      var parts = key.split(','), c = +parts[0], r = +parts[1];
      var kind = this.api.kind(c, r), top = tileH(st, kind, r);
      var pts = [];
      for (var k = 0; k < 6; k++) {
        var a = Math.PI / 3 * k + Math.PI / 6;
        v.set(wx(c) + Math.cos(a) * 0.92, top, wz(c, r) + Math.sin(a) * 0.92);
        v.project(t.cam);
        pts.push(((v.x + 1) / 2 * w).toFixed(1) + ',' + ((1 - v.y) / 2 * h).toFixed(1));
      }
      this.cellEls[key].querySelector('polygon').setAttribute('points', pts.join(' '));
      var label = this.cellEls[key].querySelector('text');
      if (label) {
        v.set(wx(c), top, wz(c, r));
        v.project(t.cam);
        label.setAttribute('x', ((v.x + 1) / 2 * w).toFixed(1));
        label.setAttribute('y', ((1 - v.y) / 2 * h + 4).toFixed(1));
      }
    }
  };

  proto.tick3d = function () {
    var t = this.three;
    if (!t) return;
    var now = performance.now(), dt = Math.min(0.05, (now - (t.last || now)) / 1000);
    t.last = now;
    for (var id in t.tokens) {
      var tok = t.tokens[id];
      var k = reduced ? 1 : 1 - Math.pow(0.0001, dt);
      tok.group.position.lerp(tok.target, k);
      if (tok.walking) {
        tok.phase += dt * 11;
        tok.group.position.y = Math.abs(Math.sin(tok.phase)) * 0.12;
        var sq = 1 + Math.sin(tok.phase * 2) * 0.05;
        tok.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      } else if (tok.group.position.y !== 0) {
        tok.group.position.y *= 0.8;
        tok.group.scale.set(1, 1, 1);
      }
      if (tok.faceTo !== undefined) {
        var d = tok.faceTo - tok.group.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        tok.group.rotation.y += d * (reduced ? 1 : Math.min(1, dt * 10));
      }
    }
    t.fields.children.forEach(function (f) { f.rotation.z += dt * 0.5; });
    t.renderer.render(t.scene, t.cam);
  };

  proto.paintScene = function () { /* the scene is built in buildBoard */ };

  proto.renderCells = function () {
    var st = this.stage, api = this.api, reach = this.reachable(), t = this.three;
    for (var key in this.cellEls) {
      var g = this.cellEls[key], c = +g.getAttribute('data-c'), r = +g.getAttribute('data-r');
      var k = api.kind(c, r), mv = !!reach[key];
      g.setAttribute('class', 'cell k-' + k + (mv ? ' movable' : ''));
      g.setAttribute('tabindex', mv ? '0' : '-1');
      g.setAttribute('aria-label', this.cellInfo(c, r) + (mv ? ' · แตะเพื่อเดินมาที่นี่ (' + reach[key] + ' AP)' : ''));
      var label = st.tileLabel ? st.tileLabel(api, k, c, r) : '';
      var txt = g.querySelector('text');
      if (label) {
        if (!txt) txt = window.Thrombo.util.el('text', { x: 0, y: 0 }, g);
        txt.textContent = label;
      } else if (txt) txt.remove();
      // tiles that changed kind (a wound that sealed) need their colour refreshed
      if (t) {
        var idx = this.tileIndex[key], spec = tileSpec(k);
        t.tiles.setColorAt(idx, t.color.setHex(spec.color));
      }
    }
    if (t && t.tiles.instanceColor) t.tiles.instanceColor.needsUpdate = true;
    this.syncOverlay();

    // signal fields drawn as rings on the floor
    if (t) {
      while (t.fields.children.length) t.fields.remove(t.fields.children[0]);
      (this.G.fields || []).forEach(function (f) {
        var ring = new THREE.Mesh(
          new THREE.RingGeometry((f.radius + 0.2) * 1.45, (f.radius + 0.42) * 1.45, 48),
          new THREE.MeshBasicMaterial({ color: f.type === 'txa' ? 0xFF9F6B : 0xF2B84B, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(wx(f.c), 0.06, wz(f.c, f.r));
        t.fields.add(ring);
      });
    }
  };

  proto.renderTokens = function () {
    var t = this.three, self = this, alive = {};
    if (!t) return;
    this.G.ents.forEach(function (e) {
      if (e.gone) return;
      alive[e.id] = 1;
      var tok = t.tokens[e.id];
      if (!tok) {
        var group = modelFor(e.kind);
        group.scale.setScalar(e.kind === 'player' ? 1.65 : 1.25);
        group.position.set(wx(e.c), 0, wz(e.c, e.r));
        t.scene.add(group);
        tok = t.tokens[e.id] = { group: group, target: new THREE.Vector3(), phase: 0 };
      }
      tok.target.set(wx(e.c), 0, wz(e.c, e.r));
      if (e.jump) { tok.group.position.copy(tok.target); e.jump = false; }
      if (e.kind === 'player') {
        tok.walking = self.G.busy;
        tok.faceTo = e.face === -1 ? -Math.PI * 0.75 : Math.PI * 0.25;
        tok.group.scale.setScalar(1.65);
        var pods = tok.group.getObjectByName('pods');
        if (pods) pods.visible = (e.state === 'activated' || e.state === 'procoagulant');
      }
      if (e.kind === 'plt') {
        tok.group.scale.setScalar(e.state === 'plug' ? 1.35 : 1.15);
        tok.group.children[0].material.color.setHex(e.stable ? 0xFFF0C4 : 0xD9C28C);
      }
    });
    Object.keys(t.tokens).forEach(function (id) {
      if (!alive[id]) {
        t.scene.remove(t.tokens[id].group);
        delete t.tokens[id];
      }
    });
  };
})();
