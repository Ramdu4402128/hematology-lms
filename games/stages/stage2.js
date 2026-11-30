/* ด่าน 2 — แขนงหลอดเลือดแดงเล็ก (แรงเฉือนสูง): GPIb–vWF ก่อน แล้วจึงยึด collagen */
window.STAGES[2] = (function () {
  var EXPOSED = [5, 6, 7, 8, 9], LEAK = [6, 7, 8], NEAR = 5, WALL = 6;

  function sealedAt(api, c) {
    var e = api.at(c, NEAR);
    return !!(e && anchoredEnt(e) && e.stable);
  }
  function anchoredEnt(e) {
    return e.kind === 'player' ? (e.state === 'adhered' || e.state === 'activated') : (e.kind === 'plt' && e.state === 'plug');
  }
  function members(api) {
    return api.G.ents.filter(function (e) { return !e.gone && anchoredEnt(e); });
  }
  function openLeaks(api) {
    return LEAK.filter(function (c) { return !sealedAt(api, c); }).length;
  }
  function aboveExposed(p) { return p.r === NEAR && EXPOSED.indexOf(p.c) >= 0; }
  function stabilize(api) {
    var p = api.P();
    members(api).forEach(function (e) { if (e.kind === 'plt' || p.state === 'activated') e.stable = true; });
  }
  function findTarget(api, e) {
    var free = [];
    EXPOSED.forEach(function (c) { if (!api.at(c, NEAR)) free.push([c, NEAR, LEAK.indexOf(c) >= 0 ? 0 : 1]); });
    if (free.length) {
      free.sort(function (a, b) { return a[2] - b[2] || api.dist(e, { c: a[0], r: a[1] }) - api.dist(e, { c: b[0], r: b[1] }); });
      return free[0];
    }
    var seen = {}, cand = [];
    members(api).forEach(function (m) {
      api.neighbors(m.c, m.r).forEach(function (n) {
        var k = n[0] + ',' + n[1];
        if (seen[k]) return;
        seen[k] = 1;
        if (api.kind(n[0], n[1]) === 'lumen' && n[1] < NEAR && !api.at(n[0], n[1])) cand.push(n);
      });
    });
    if (!cand.length) return null;
    cand.sort(function (a, b) { return b[1] - a[1] || api.dist(e, { c: a[0], r: a[1] }) - api.dist(e, { c: b[0], r: b[1] }); });
    return cand[0];
  }
  function capture(api, e) {
    if (e.kind !== 'plt' || e.state !== 'flow') return false;
    var G = api.G;
    if (!G.fields.some(function (f) { return api.dist(e, f) <= f.radius; })) return false;
    var t = findTarget(api, e);
    if (!t) return false;
    e.c = t[0]; e.r = t[1]; e.state = 'plug'; e.stable = false; e.age = 0; e.jump = false;
    G.stats.recruited += 1;
    if (t[1] < NEAR) { G.thromb += 1; G.stats.stacked += 1; G.data.stackedNow += 1; }
    else G.data.surfaceNow += 1;
    return true;
  }

  return {
    id: 2,
    place: 'แขนงหลอดเลือดแดงเล็ก',
    shear: 'แรงเฉือนสูง',
    learn: 'ยึด vWF ด้วย GPIb แล้วกลิ้งตามสาย ก่อนจะยึด collagen ให้แน่น',
    cols: 12, rows: 7, ap: 3, maxB: 16, maxT: 10, holdTurns: 2,
    speed: { 1: 1, 2: 2, 3: 3, 4: 2, 5: 1 },
    flowTint: 0xFFB184, flowBase: 0.085,
    art: 'stage2',
    artRect: function (W, H) { var h = H * 1.15, w = h * 16 / 9; return { x: (W - w) / 2, y: H * 0.851 - h * 0.76, w: w, h: h }; },
    mission: 'ปิดแผล 3 ช่องด้วยก้อนเกล็ดเลือดที่เชื่อมแน่น และให้ก้อนอยู่ได้ 1 เทิร์น ก่อนแถบใดแถบหนึ่งเต็ม',
    boardLabel: 'ภาพตัดตามยาวของหลอดเลือดแดงเล็ก ผนังบนและล่าง กระแสไหลจากซ้ายไปขวา',
    holdNote: 'แผลปิดครบ 3 ช่อง ก้อนอุดต้องทนแรงเฉือนได้อีก 1 เทิร์น',
    lostHoldNote: 'ก้อนอุดเปิดออกอีกครั้ง',

    terrain: function (c, r) {
      if (r === 0) return 'wall';
      if (r === WALL) {
        if (LEAK.indexOf(c) >= 0) return 'leak';
        if (EXPOSED.indexOf(c) >= 0) return 'vwf';
        return 'wall';
      }
      return 'lumen';
    },
    anchored: function (G) {
      var p = G.ents.filter(function (e) { return e.kind === 'player'; })[0];
      return p && p.state !== 'resting';
    },
    intro: {
      lead: 'ผนังหลอดเลือดแดงเล็กฉีกขาด collagen ใต้ endothelium ถูกเผย และ vWF ในพลาสมามาเกาะบน collagen แล้ว เลือดรั่วออกทุกเทิร์น น้องเกล็ดน้อยต้องพาตัวเองไปปิดแผลให้ทัน โดยไม่เรียกเพื่อนมากจนหลอดเลือดตัน',
      steps: [
        'เทิร์นละ <b>3 AP</b> แตะช่องในหลอดเลือดเพื่อเดินไป ช่องละ 1 AP',
        'กด <b>จบเทิร์น</b> แล้วกระแสเลือดจะพาเซลล์ที่ยังไม่ยึดเกาะไปทางขวา กลางหลอดไหล 3 ช่อง ชิดผนังไหล 1 ช่อง',
        'ไปให้ถึงแถวชิดผนังล่าง เหนือช่อง vWF แล้ว <b>จับ vWF</b> ก่อน จากนั้นจึง <b>ยึด collagen</b> ได้',
        'เมื่อยึดแน่นแล้ว <b>Activate</b> ปล่อย ADP หรือ TXA₂ เรียกเกล็ดเลือดที่ผ่านมาช่วย แล้วปล่อย α-granule ให้ fibrinogen เชื่อมก้อนให้แน่น',
        'ชนะเมื่อแผลทั้ง 3 ช่องปิดด้วยก้อนที่เชื่อมแล้ว และอยู่ได้ 1 เทิร์น โดย Bleeding ไม่ถึง 16 และ Thrombosis ไม่ถึง 10'
      ],
      note: 'การ activate และการปล่อยแกรนูลย้อนกลับไม่ได้ เหมือนเกล็ดเลือดจริงที่ไม่มีนิวเคลียสและเติมแกรนูลใหม่ไม่ได้'
    },

    setup: function (api) {
      var G = api.G;
      G.data = { dense: 3, alpha: 2, txaCd: 0, vaso: 0, alphaTurns: 0, surfaceNow: 0, stackedNow: 0 };
      G.stats = { failCollagen: 0, recruited: 0, stacked: 0, emboli: 0, wraps: 0, detach: 0, tetherTurn: null, adhereTurn: null, adp: 0, txa: 0, alpha: 0 };
      api.add('player', 1, 2, { state: 'resting', face: 1 });
      [[0, 5], [2, 5], [3, 4], [6, 1], [9, 1], [10, 5]].forEach(function (p) { api.add('plt', p[0], p[1], { state: 'flow' }); });
      [[0, 3], [2, 3], [4, 2], [5, 3], [7, 3], [8, 2], [9, 4], [11, 3], [3, 2], [10, 2]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      api.log('ผนังหลอดเลือดแดงเล็กฉีกขาด collagen ถูกเผย 5 ช่อง vWF ในพลาสมาเกาะบน collagen แล้ว', '');
    },

    ladder: [
      { t: 'Resting', d: 'รูปจาน ลอยตามกระแส' },
      { t: 'Adhered · จับ vWF', d: 'GPIbα–vWF A1 กลิ้งช้า ๆ' },
      { t: 'Adhered · ยึดแน่น', d: 'GPVI และ α2β1 กับ collagen' },
      { t: 'Activated', d: 'pseudopod ปล่อยแกรนูล TXA₂' }
    ],
    ladderIndex: function (api) { return ['resting', 'tethered', 'adhered', 'activated'].indexOf(api.P().state); },
    stateName: function (s) {
      return { resting: 'Resting', tethered: 'Adhered (จับ vWF กำลังกลิ้ง)', adhered: 'Adhered (ยึดแน่น)', activated: 'Activated' }[s] || s;
    },
    warn: function (api) {
      return api.P().state === 'tethered'
        ? 'พันธะ GPIb–vWF จับ-ปล่อยเร็ว จบเทิร์นแล้วจะกลิ้งไป 1 ช่อง ถ้าพ้นแนว vWF จะหลุด' : '';
    },
    tileLabel: function (api, k, c) {
      if (k === 'vwf') return 'vWF';
      if (k === 'leak') return sealedAt(api, c) ? 'ปิด ✓' : 'แผล';
      return '';
    },
    cellInfo: function (api, k, c, r) {
      if (k === 'wall') return 'endothelium ปกติ ปล่อย NO และ PGI₂ เกล็ดเลือดจึงไม่เกาะ';
      if (k === 'vwf') return 'collagen ใต้ endothelium ที่ถูกเผย มี vWF เกาะอยู่ ยังไม่รั่ว';
      if (k === 'leak') return sealedAt(api, c) ? 'แผลที่ปิดแล้วด้วยก้อนเกล็ดเลือดที่เชื่อมแน่น' : 'แผล: ผนังขาด เลือดรั่วออก 1 หน่วยทุกเทิร์น มี collagen และ vWF';
      return 'ช่องหลอดเลือด (lumen) แถวนี้กระแสพาไป ' + api.stage.speed[r] + ' ช่องต่อเทิร์น' +
        (r === 1 || r === 5 ? ' ชิดผนัง ไหลช้าแต่ shear rate สูงสุด' : r === 3 ? ' กลางหลอด ไหลเร็วที่สุด' : '');
    },
    balanceNote: function (api) {
      var G = api.G, open = openLeaks(api);
      if (G.held) return 'แผลปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว' + (G.fields.length ? ' · สัญญาณเรียกพวกยังทำงาน Thrombosis +' + G.fields.length : '');
      var s = 'แผลเปิด ' + open + ' ช่อง: Bleeding +' + Math.max(0, open - G.data.vaso) + ' ตอนจบเทิร์น';
      if (G.fields.length) s += ' · สัญญาณเรียกพวก ' + G.fields.length + ' ชุด: Thrombosis +' + G.fields.length;
      return s;
    },
    panels: function (api) {
      var G = api.G;
      return [{
        h: 'คลังแกรนูล',
        html: '<div class="kv"><span class="l">dense granule (ADP)</span><b>' + G.data.dense + ' / 3</b>' +
          '<span class="l">α-granule (fibrinogen)</span><b>' + G.data.alpha + ' / 2</b>' +
          '<span class="l">TXA₂ คูลดาวน์</span><b>' + (G.data.txaCd ? G.data.txaCd + ' เทิร์น' : 'พร้อม') + '</b>' +
          '<span class="l">เกล็ดเลือดในก้อนอุด</span><b>' + members(api).length + '</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { sprite: 'pltSprite', text: 'เกล็ดเลือดอื่นที่ลอยผ่านและที่อยู่ในก้อนอุด' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดง ไหลค่อนกลางหลอด' },
      { dot: false, color: '#6B3038', text: 'endothelium ปกติ' },
      { dot: false, color: '#C19C68', text: 'collagen ที่ถูกเผย มี vWF เกาะ (สีเขียวมิ้นต์)' },
      { dot: false, color: '#C2501A', text: 'แผล: ผนังขาด เลือดรั่ว' }
    ],

    actions: [
      {
        id: 'tether', t: 'จับ vWF', cost: 1, sub: 'GPIb',
        check: function (api) {
          var p = api.P();
          if (p.state === 'tethered') return 'กำลังจับอยู่';
          if (p.state !== 'resting') return 'ยึดแล้ว';
          if (!aboveExposed(p)) return 'ต้องชิดช่อง vWF';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          p.state = 'tethered';
          if (G.stats.tetherTurn === null) G.stats.tetherTurn = G.turn;
          api.log('น้องเกล็ดน้อยจับ vWF ด้วย GPIbα หยุดลอยแล้ว แต่พันธะนี้จับ-ปล่อยเร็ว จึงยังกลิ้งไปตามสายช้า ๆ', 'good');
        }
      },
      {
        id: 'collagen', t: 'ยึด collagen', cost: 2, sub: 'GPVI · α2β1',
        check: function (api) {
          var p = api.P();
          if (p.state === 'adhered' || p.state === 'activated') return 'ยึดแน่นแล้ว';
          if (p.state === 'tethered') return '';
          if (aboveExposed(p)) return '';
          return 'ต้องชิดช่อง collagen';
        },
        trap: function (api) { return api.P().state === 'resting'; },
        run: function (api) {
          var p = api.P(), G = api.G;
          if (p.state === 'resting') {
            G.stats.failCollagen += 1;
            if (p.c + 1 < api.cols && !api.at(p.c + 1, p.r)) p.c += 1;
            api.log('ยึด collagen ไม่ติด แรงเฉือนสูงพัดเซลล์ไป 1 ช่องก่อนที่ GPVI และ α2β1 จะจับได้ ต้องให้ GPIb จับ vWF ชะลอเซลล์ไว้ก่อน', 'bad');
            return;
          }
          p.state = 'adhered';
          G.stats.adhereTurn = G.turn;
          api.log('ยึดแน่นกับ collagen ด้วย GPVI และ α2β1 หยุดกลิ้งแล้ว', 'good');
        }
      },
      {
        id: 'activate', t: 'Activate', cost: 1, sub: 'เปลี่ยนรูปร่าง',
        check: function (api) {
          var p = api.P();
          if (p.state === 'activated') return 'ทำแล้ว';
          if (p.state !== 'adhered') return 'ต้องยึดแน่นก่อน';
          return '';
        },
        run: function (api) {
          api.P().state = 'activated';
          api.log('สัญญาณจาก GPVI ทำให้น้องเกล็ดน้อย activate แตกขาเป็น pseudopod และ αIIbβ3 เปลี่ยนเป็นแบบพร้อมจับ fibrinogen ย้อนกลับไม่ได้แล้ว', 'good');
        }
      },
      {
        id: 'adp', t: 'ปล่อย ADP', cost: 1, sub: function (api) { return 'dense ' + api.G.data.dense + '/3'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.dense < 1) return 'dense หมด';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          G.data.dense -= 1; G.stats.adp += 1;
          G.fields.push({ type: 'adp', c: p.c, r: p.r, radius: 2, left: 2 });
          api.log('ปล่อย dense granule ADP จับ P2Y1 และ P2Y12 ของเกล็ดเลือดที่ผ่านในรัศมี 2 ช่อง ทำงาน 2 เทิร์น', '');
        }
      },
      {
        id: 'txa', t: 'TXA₂', cost: 1, sub: function (api) { return api.G.data.txaCd > 0 ? 'คูลดาวน์ ' + api.G.data.txaCd : 'COX-1'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.txaCd > 0) return 'คูลดาวน์ ' + api.G.data.txaCd;
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          G.data.txaCd = 2; G.data.vaso = 1; G.thromb += 1; G.stats.txa += 1;
          G.fields.push({ type: 'txa', c: p.c, r: p.r, radius: 3, left: 2 });
          api.log('สร้าง TXA₂ ผ่าน COX-1 เรียกพวกผ่าน TP receptor รัศมี 3 ช่อง และหดหลอดเลือด เลือดออกเทิร์นนี้ลด 1 แต่ Thrombosis +1', '');
        }
      },
      {
        id: 'alpha', t: 'ปล่อย α', cost: 1, sub: function (api) { return 'α ' + api.G.data.alpha + '/2'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.alpha < 1) return 'α หมด';
          if (!members(api).some(function (e) { return !e.stable; })) return 'ยังไม่มีเซลล์ที่ต้องเชื่อม';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.alpha -= 1; G.data.alphaTurns = 2; G.stats.alpha += 1;
          stabilize(api);
          api.log('ปล่อย α-granule fibrinogen และ vWF เป็นสะพานระหว่าง αIIbβ3 ของเกล็ดเลือดข้างเคียง ก้อนอุดเชื่อมแน่นขึ้น ผลอยู่ 2 เทิร์น', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G;
      G.data.surfaceNow = 0; G.data.stackedNow = 0;
      G.ents.forEach(function (e) { capture(api, e); });
      var emb = 0;
      G.ents.forEach(function (e) {
        if (e.kind === 'plt' && e.state === 'plug' && e.r < NEAR && !e.stable && e.age >= 1) { e.gone = true; emb += 1; }
      });
      if (emb) {
        G.thromb += emb; G.stats.emboli += emb;
        api.log('แรงเฉือนฉีกเกล็ดเลือดชั้นนอกที่ยังไม่เชื่อมหลุดไป ' + emb + ' เซลล์ เป็น embolus ไปอุดปลายน้ำ Thrombosis +' + emb, 'bad');
      }
      G.ents = G.ents.filter(function (e) { return !e.gone; });
      G.ents.forEach(function (e) { if (e.kind === 'plt' && e.state === 'plug') e.age += 1; });
    },
    onDriftStep: function (api, e) { return capture(api, e); },
    spawn: function (api) {
      var G = api.G;
      if (!api.at(0, 5) && api.rnd() < 0.7) api.add('plt', 0, 5, { state: 'flow' });
      if (!api.at(0, 1) && api.rnd() < 0.45) api.add('plt', 0, 1, { state: 'flow' });
      if (!api.at(0, 4)) { var x = api.rnd(); if (x < 0.45) api.add('plt', 0, 4, { state: 'flow' }); else if (x < 0.8) api.add('rbc', 0, 4, {}); }
      if (!api.at(0, 2)) { var y = api.rnd(); if (y < 0.15) api.add('plt', 0, 2, { state: 'flow' }); else if (y < 0.75) api.add('rbc', 0, 2, {}); }
      if (!api.at(0, 3) && api.rnd() < 0.65) api.add('rbc', 0, 3, {});
    },
    afterDrift: function (api) {
      var G = api.G, p = api.P();
      if (p.state === 'tethered') {
        var nc = p.c + 1;
        if (nc < api.cols && EXPOSED.indexOf(nc) >= 0 && !api.at(nc, NEAR)) {
          p.c = nc; p.face = 1;
          api.log('น้องเกล็ดน้อยกลิ้งตามสาย vWF ไป 1 ช่อง (translocation)', '');
        } else if (nc >= api.cols || EXPOSED.indexOf(nc) < 0) {
          p.state = 'resting'; G.stats.detach += 1;
          api.log('สุดแนว vWF แล้ว GPIb หลุดจาก vWF น้องเกล็ดน้อยลอยไปกับกระแสอีกครั้ง', 'bad');
        }
      }
      if (G.data.alphaTurns > 0) { stabilize(api); G.data.alphaTurns -= 1; }
      if (G.data.surfaceNow) api.log('สัญญาณเรียกพวกจับเกล็ดเลือดมาเกาะผิวแผลได้ ' + G.data.surfaceNow + ' เซลล์', 'good');
      if (G.data.stackedNow) api.log('ผิวแผลเต็มแล้ว เกล็ดเลือดที่ถูกเรียกเพิ่มอีก ' + G.data.stackedNow + ' เซลล์ซ้อนเข้าไปในช่องหลอดเลือด Thrombosis +' + G.data.stackedNow, 'bad');
      if (G.fields.length) {
        G.thromb += G.fields.length;
        api.log('สัญญาณเรียกพวกยังทำงาน ' + G.fields.length + ' ชุด ก้อนอุดโตต่อ Thrombosis +' + G.fields.length, '');
      }
      G.fields.forEach(function (f) { f.left -= 1; });
      G.fields = G.fields.filter(function (f) { return f.left > 0; });
      if (G.data.txaCd > 0) G.data.txaCd -= 1;
      var open = openLeaks(api), add = Math.max(0, open - G.data.vaso);
      G.data.vaso = 0;
      G.bleed += add;
      if (add) api.log('แผลเปิด ' + open + ' ช่อง Bleeding +' + add, '');
    },
    win: function (api) { return openLeaks(api) === 0; },
    endLog: function (res) {
      return res === 'win' ? 'ก้อนอุดเกล็ดเลือดอยู่ตัว แผลหยุดรั่ว ผ่านด่าน 2'
        : res === 'bleeding' ? 'เลือดออกมากเกินไป แผลยังไม่ปิด' : 'ก้อนอุดโตจนหลอดเลือดปลายน้ำขาดเลือด';
    },
    coach: function (api) {
      var G = api.G, p = api.P();
      if (G.held) return G.fields.length
        ? 'แผลปิดครบแล้ว อย่าเรียกพวกเพิ่ม สัญญาณที่ยังค้างอยู่จะทำให้ก้อนโตต่อ กดจบเทิร์นได้เลย'
        : 'แผลปิดครบแล้ว รอให้ก้อนอุดทนแรงเฉือนได้ 1 เทิร์น กดจบเทิร์น';
      if (p.state === 'resting') {
        if (G.stats.failCollagen && aboveExposed(p)) return 'ที่แรงเฉือนสูง collagen จับเซลล์ไม่ทัน ต้องจับ vWF ด้วย GPIb ก่อน';
        if (aboveExposed(p)) return 'อยู่ชิดช่อง vWF แล้ว กด จับ vWF ให้ GPIb ชะลอตัวเราไว้';
        if (p.r === NEAR) return p.c < EXPOSED[0]
          ? 'ชิดผนังแล้ว แถวนี้ไหลช้าที่สุด ค่อย ๆ เดินไปทางขวาจนอยู่เหนือช่อง vWF'
          : 'เลยแนว vWF มาแล้ว กระแสจะพาไปจนวนกลับมาใหม่';
        if (p.r === 3) return 'กลางหลอดเลือดไหลเร็วที่สุด ถ้าจบเทิร์นตรงนี้จะถูกพาไป 3 ช่อง ลองลงไปชิดผนังล่าง';
        return 'ลงไปให้ถึงแถวที่ชิดผนังล่าง ตรงนั้นไหลช้าที่สุด ส่วนกลางหลอดเลือดแดงเป็นที่ของเม็ดเลือดแดง';
      }
      if (p.state === 'tethered') return 'จับ vWF ได้แล้ว แต่ยังกลิ้งอยู่ กด ยึด collagen (2 AP) ให้หยุดนิ่ง';
      if (p.state === 'adhered') return 'ยึดแน่นแล้ว กด Activate ให้สัญญาณจาก GPVI เปลี่ยนรูปร่างและเปิดการทำงานของ αIIbβ3';
      var unstable = members(api).some(function (e) { return !e.stable && e.r === NEAR && LEAK.indexOf(e.c) >= 0; });
      var free = EXPOSED.filter(function (c) { return !api.at(c, NEAR); }).length;
      if (!G.fields.length && free > 0 && members(api).length < 3) return 'Activated แล้ว ปล่อย ADP หรือ TXA₂ เพื่อเรียกเกล็ดเลือดที่ลอยผ่านมาเกาะผิวแผล';
      if (unstable && G.data.alpha > 0 && G.data.alphaTurns === 0) return 'มีเกล็ดเลือดเกาะผิวแผลแล้วแต่ยังไม่เชื่อมกัน ปล่อย α ให้ fibrinogen เป็นสะพาน แผลจึงจะนับว่าปิด';
      if (free === 0 && G.fields.length) return 'ผิวแผลเต็มแล้ว ถ้ายังเรียกพวก เกล็ดเลือดจะซ้อนเข้าไปในช่องหลอดเลือด ระวัง Thrombosis';
      return 'ดูแผลที่ยังเปิด แล้วตัดสินใจว่าจะเรียกพวกเพิ่มหรือรอ เรียกมากไปหลอดเลือดจะตัน';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'ปิดแผลสำเร็จ' : res === 'bleeding' ? 'เลือดออกจนแถบเต็ม' : 'หลอดเลือดอุดตัน';
      },
      lesson: function (res) {
        return res === 'win'
          ? 'น้องเกล็ดน้อยใช้ลำดับที่ถูกต้อง: จับ vWF ก่อน ยึด collagen แล้วจึง activate เรียกพวก และเชื่อมก้อนด้วย fibrinogen'
          : res === 'bleeding'
            ? 'แผลยังเปิดนานเกินไป ส่วนใหญ่เกิดจากการเสียเวลาไปกับกลางหลอดเลือดที่ไหลเร็ว การยึด collagen โดยไม่จับ vWF ก่อน หรือการไม่เชื่อมก้อนด้วย fibrinogen'
            : 'เรียกพวกมากเกินกว่าที่แผลต้องการ ก้อนจึงซ้อนเข้าไปในช่องหลอดเลือดและหลุดเป็น embolus ลิ่มเลือดในหลอดเลือดแดงเป็นแบบ platelet-rich (white clot) จึงเป็นเหตุผลที่ป้องกันด้วยยาต้านเกล็ดเลือด';
      },
      stats: function (api) {
        var G = api.G, s = G.stats;
        return [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 16'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 10'],
          ['จับ vWF ครั้งแรก', s.tetherTurn ? 'เทิร์น ' + s.tetherTurn : 'ไม่ได้จับ'],
          ['ยึด collagen โดยยังไม่จับ vWF', s.failCollagen + ' ครั้ง'],
          ['หลุดจาก vWF / ถูกพาเลยแผล', s.detach + ' / ' + s.wraps + ' ครั้ง'],
          ['เกล็ดเลือดที่เรียกมาช่วย', s.recruited + ' เซลล์'],
          ['ซ้อนเกินผิวแผล / หลุดเป็น embolus', s.stacked + ' / ' + s.emboli + ' เซลล์'],
          ['ปล่อย ADP / TXA₂ / α', s.adp + ' / ' + s.txa + ' / ' + s.alpha + ' ครั้ง']
        ];
      },
      map: [
        ['กลางหลอดไหล 3 ช่อง ชิดผนังไหล 1 ช่อง', 'การไหลแบบ laminar ความเร็วเป็นพาราโบลา shear rate สูงสุดที่ผนัง ในหลอดเลือดแดงเล็กประมาณ 1,000–5,000 s⁻¹ เทียบกับหลอดเลือดดำราว 20–200 s⁻¹'],
        ['เม็ดเลือดแดงอยู่ค่อนกลาง เกล็ดเลือดอยู่ชิดผนัง', 'margination เม็ดเลือดแดงที่ไหลรวมกลางหลอดดันเกล็ดเลือดออกไปชั้นนอก'],
        ['ยึด collagen ตรง ๆ ไม่ติด ต้องจับ vWF ก่อน', 'vWF เกาะ collagen ผ่าน A3 domain แรงเฉือนยืดโมเลกุลให้เผย A1 domain ให้ GPIbα จับ พันธะนี้เร็วพอที่จะจับเซลล์ที่ไหลเร็ว ส่วน GPVI และ α2β1 จับช้าเกินไปเมื่อ shear สูงกว่าราว 1,000 s⁻¹'],
        ['จับ vWF แล้วยังกลิ้งไปตามสาย', 'GPIbα–vWF มี on/off rate สูง เกล็ดเลือดจึง translocate ไปบนผิวจนกว่าจะยึดแน่นด้วย GPVI, α2β1 และ integrin ที่ถูกกระตุ้น'],
        ['Activate ย้อนกลับไม่ได้', 'สัญญาณจาก GPVI (และ GPIb) ทำให้เปลี่ยนรูปร่าง ปล่อยแกรนูล และเปลี่ยน αIIbβ3 เป็นแบบ high-affinity (inside-out signaling)'],
        ['ADP และ TXA₂ เรียกพวก', 'ADP จาก dense granule ผ่าน P2Y1/P2Y12 และ TXA₂ จาก COX-1 ผ่าน TP receptor เป็น positive feedback ที่ขยายก้อน TXA₂ ยังหดหลอดเลือด'],
        ['ต้องเชื่อมด้วย fibrinogen แผลจึงปิด', 'aggregation อาศัย αIIbβ3 จับ fibrinogen และ vWF เป็นสะพานระหว่างเซลล์ ที่ shear สูง vWF มีบทบาทมากในการเชื่อม'],
        ['เรียกมากเกิน ก้อนซ้อนในช่องหลอดเลือดและหลุด', 'ชั้นนอกของ thrombus ไม่เสถียรและหลุดเป็น embolus ได้ ลิ่มเลือดแดงจึงเป็น platelet-rich และตอบสนองต่อยาต้านเกล็ดเลือด']
      ],
      clinic: function () {
        return '<ul><li><b>von Willebrand disease:</b> vWF น้อยหรือทำงานผิดปกติ เกล็ดเลือดจับผิวแผลไม่ได้ในหลอดเลือดที่ shear สูง จึงเลือดออกเยื่อบุ เช่น เลือดกำเดา ประจำเดือนมามาก เลือดออกหลังถอนฟัน vWF ยังพา FVIII ในพลาสมา บางชนิดจึงมี FVIII ต่ำร่วมด้วย</li>' +
          '<li><b>Bernard–Soulier syndrome:</b> ขาด GPIb-IX-V ภาพทางคลินิกคล้ายกันเพราะสะดุดที่ขั้นเดียวกัน แต่มี macrothrombocytopenia</li>' +
          '<li>บอสของด่านนี้ในเกมเต็ม: เลือดกำเดาไหลนานและประจำเดือนมามาก → von Willebrand disease</li></ul>';
      },
      quiz: [
        {
          stem: 'ในหลอดเลือดแดงเล็กที่ shear rate สูง ขั้นแรกที่ทำให้เกล็ดเลือดหยุดลอยบนผิวแผลอาศัยคู่ใด',
          opts: ['GPIbα กับ A1 domain ของ vWF', 'GPVI กับ collagen', 'αIIbβ3 กับ fibrinogen', 'P2Y12 กับ ADP'], ans: 0,
          why: 'พันธะ GPIbα–vWF A1 เกิดและแตกเร็วมาก จึงจับเซลล์ที่ไหลเร็วได้ทัน แต่ยึดไม่แน่น เซลล์จึงกลิ้ง (translocation) จนกว่า GPVI และ α2β1 จะจับ collagen และ integrin ถูกกระตุ้น ส่วน αIIbβ3–fibrinogen และ ADP–P2Y12 เป็นขั้น aggregation และ amplification'
        },
        {
          stem: 'ตำแหน่งใดในหลอดเลือดที่ไหลแบบ laminar มีความเร็วการไหลต่ำที่สุด แต่ shear rate สูงที่สุด',
          opts: ['ชิดผนังหลอดเลือด', 'กลางหลอดเลือด', 'ทุกตำแหน่งเท่ากัน'], ans: 0,
          why: 'ความเร็วเป็นรูปพาราโบลา ต่ำสุดที่ผนังและสูงสุดตรงกลาง shear rate คือความชันของความเร็วตามรัศมี จึงสูงสุดที่ผนัง ตรงกับตำแหน่งที่เกล็ดเลือดต้องยึดเกาะพอดี และเม็ดเลือดแดงที่ไหลค่อนกลางดันเกล็ดเลือดออกไปชิดผนัง (margination)'
        },
        {
          stem: 'หญิงอายุ 19 ปี เลือดกำเดาไหลนานตั้งแต่เด็กและประจำเดือนมามาก platelet count ปกติ PT ปกติ ข้อใดเข้ากันที่สุด',
          opts: ['von Willebrand disease', 'Hemophilia A', 'Immune thrombocytopenia'], ans: 0,
          why: 'เลือดออกเยื่อบุแบบ mucocutaneous ร่วมกับเกล็ดเลือดปกติชี้ไปที่ความผิดปกติของ primary hemostasis โดย VWD พบบ่อยที่สุด ตรวจ VWF:Ag, VWF platelet-binding activity และ FVIII:C ต่อ Hemophilia A มักเลือดออกในข้อและกล้ามเนื้อ ITP มี platelet count ต่ำ'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกม (AP, ความเร็ว, ขนาดแถบ) ปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · อ้างอิงหลัก: Williams Hematology ฉบับที่ 10 บท platelet adhesion และ von Willebrand factor; Hoffman Hematology ฉบับที่ 8; ASH ISTH NHF WFH 2021 guidelines on the diagnosis of von Willebrand disease (Blood Adv 2021;5:280–300)'
    }
  };
})();
