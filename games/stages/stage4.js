/* ด่าน 4 — หลอดเลือดเยื่อบุจมูก (แรงเฉือนปานกลาง): aggregation ด้วย αIIbβ3 แบบ inside-out
   โหมดผู้ป่วย Glanzmann thrombasthenia: เกาะผนังได้ แต่เชื่อมกันไม่ได้ */
window.STAGES[4] = (function () {
  var NEAR = 4, WALL = 5;
  var SURFACE = [4, 5, 6, 7, 8, 9], LEAK = [5, 6, 7];

  function glanz(api) { return api.G.mode === 'glanzmann'; }
  function anchoredEnt(e) {
    return e.kind === 'player' ? e.state !== 'resting' : (e.kind === 'plt' && e.state === 'plug');
  }
  function members(api) { return api.G.ents.filter(function (e) { return !e.gone && anchoredEnt(e); }); }
  function sealed(api, c) {
    var e = api.at(c, NEAR);
    return !!(e && anchoredEnt(e) && e.stable);
  }
  function openLeaks(api) { return LEAK.filter(function (c) { return !sealed(api, c); }).length; }
  function aboveSurface(p) { return p.r === NEAR && SURFACE.indexOf(p.c) >= 0; }
  function freeSurface(api) { return SURFACE.filter(function (c) { return !api.at(c, NEAR); }).length; }

  return {
    id: 4,
    place: 'หลอดเลือดเยื่อบุจมูก',
    shear: 'แรงเฉือนปานกลาง',
    learn: 'เปิด αIIbβ3 แบบ inside-out แล้วเชื่อมเกล็ดเลือดด้วย fibrinogen',
    cols: 12, rows: 6, ap: 3, maxB: 24, maxT: 10, holdTurns: 2,
    speed: { 1: 1, 2: 2, 3: 2, 4: 1 },
    flowTint: 0xFFB49A, flowBase: 0.06,
    art: 'stage4',
    artRect: function (W, H) { var h = H * 1.12, w = h * 16 / 9; return { x: (W - w) / 2, y: H * 0.829 - h * 0.82, w: w, h: h }; },
    mission: 'เชื่อมเกล็ดเลือดให้ปิดแผลเยื่อบุจมูกครบ 3 ช่อง และให้ก้อนอยู่ได้ 1 เทิร์น',
    boardLabel: 'ภาพตัดของหลอดเลือดในเยื่อบุจมูก',
    holdNote: 'ก้อนเชื่อมปิดแผลครบแล้ว รออีก 1 เทิร์นว่าทนแรงไหลได้',
    lostHoldNote: 'ก้อนหลุดออกอีกครั้ง',
    modes: [
      { id: 'normal', label: 'ปกติ', desc: 'โหมดปกติ: αIIbβ3 ครบและทำงานได้' },
      { id: 'glanzmann', label: 'ผู้ป่วย Glanzmann thrombasthenia', desc: 'โหมด Glanzmann: ขาด αIIbβ3 เกล็ดเลือดเกาะผนังได้ตามปกติแต่เชื่อมกันไม่ได้ ต้องใช้การรักษาแทน' }
    ],
    modeLabel: function (m) { return m === 'glanzmann' ? 'ผู้ป่วย Glanzmann' : 'ผู้ป่วยปกติ'; },

    terrain: function (c, r) {
      if (r === 0) return 'wall';
      if (r === WALL) {
        if (LEAK.indexOf(c) >= 0) return 'leak';
        if (SURFACE.indexOf(c) >= 0) return 'vwf';
        return 'wall';
      }
      return 'lumen';
    },
    anchored: function (G) {
      var p = G.ents.filter(function (e) { return e.kind === 'player'; })[0];
      return p && p.state !== 'resting';
    },
    intro: {
      lead: 'เยื่อบุจมูกมีหลอดเลือดฝอยหนาแน่นและบอบบาง เลือดกำเดาจึงออกง่าย ด่านนี้เกล็ดเลือดเกาะผนังได้เองอยู่แล้ว ปัญหาคือเกาะแล้วต่างคนต่างอยู่ ถ้าไม่เชื่อมกันเป็นร่างแห แรงไหลจะพัดหลุดไปทีละเซลล์',
      steps: [
        'เดินไปยึดผิวแผลแล้ว <b>Activate</b>',
        '<b>เปิด αIIbβ3</b> สัญญาณจากภายในเซลล์เปลี่ยนรูป integrin ให้พร้อมจับ (inside-out signaling)',
        '<b>เชื่อม fibrinogen</b> เชื่อมตัวเราเข้ากับเกล็ดเลือดที่อยู่ติดกัน ใช้ได้ 3 ครั้ง',
        'เกล็ดเลือดที่เกาะอยู่แต่ยังไม่ถูกเชื่อมจะถูกกระแสพัดหลุดภายใน 3 เทิร์น',
        'ชนะเมื่อแผลทั้ง 3 ช่องมีเกล็ดเลือดที่เชื่อมแล้ว และอยู่ได้ 1 เทิร์น'
      ],
      note: 'ในโหมด Glanzmann จะเปิด αIIbβ3 ไม่ได้เลย ต้องใช้การรักษาแทน ลองสังเกตว่าเกล็ดเลือดยังเกาะผนังได้ตามปกติ ปัญหาอยู่ที่ขั้นเชื่อมเท่านั้น'
    },

    scene: function (api, g, u) {
      // ciliated nasal mucosa: the hairs and the mucus sheen on the inner surface
      var band = u.cy(0, 0) + u.HH * 0.5;
      var muc = u.el('g', {}, g);
      u.el('rect', { x: 0, y: band - 6, width: u.W, height: 8, fill: '#9FD8D0', opacity: 0.22 }, muc);
      for (var i = 0; i < 46; i++) {
        var x = 5 + i * (u.W / 46), wob = Math.sin(i * 0.7) * 3;
        u.el('path', {
          d: 'M' + x + ' ' + band + ' q ' + wob + ' -7 ' + (wob * 1.4) + ' -13', fill: 'none',
          stroke: '#CFF0E8', 'stroke-width': 1.2, opacity: 0.5, 'stroke-linecap': 'round'
        }, muc);
      }
      for (var j = 0; j < 7; j++) {
        u.el('ellipse', {
          cx: 30 + j * (u.W / 7), cy: band - 10, rx: 13, ry: 5,
          fill: '#CFF0E8', opacity: 0.14
        }, muc);
      }
    },
    setup: function (api) {
      var G = api.G;
      G.data = { integrin: false, fib: 3, tnx: 1, tnxTurns: 0, washed: 0, transfuse: 1 };
      G.stats = { adhered: 0, bridges: 0, washed: 0, transfuse: 0, tnx: 0, integrinTurn: null };
      api.add('player', 1, 4, { state: 'resting', face: 1 });
      [[0, 4], [2, 4], [6, 1], [9, 4]].forEach(function (p) { api.add('plt', p[0], p[1], { state: 'flow' }); });
      [[3, 2], [7, 3], [10, 2], [5, 3]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      api.log('เยื่อบุจมูกถลอก หลอดเลือดฝอยใต้เยื่อบุขาด 3 ช่อง vWF และ collagen ถูกเผย เกล็ดเลือดเริ่มมาเกาะเอง', '');
      if (G.mode === 'glanzmann') api.log('ผู้ป่วยรายนี้เป็น Glanzmann thrombasthenia ขาด αIIbβ3 จึงเชื่อมเกล็ดเลือดเข้าด้วยกันไม่ได้', 'bad');
    },

    ladder: [
      { t: 'Resting', d: 'ลอยตามกระแส' },
      { t: 'Adhered', d: 'เกาะผิวแผลด้วย GPIb และ GPVI' },
      { t: 'Activated', d: 'เปลี่ยนรูปร่าง พร้อมเปิด integrin' },
      { t: 'Aggregating', d: 'αIIbβ3 จับ fibrinogen เชื่อมเพื่อน' }
    ],
    ladderIndex: function (api) {
      var p = api.P();
      if (p.state === 'resting') return 0;
      if (p.state === 'adhered') return 1;
      return api.G.data.integrin ? 3 : 2;
    },
    stateName: function (s) { return { resting: 'Resting', adhered: 'Adhered', activated: 'Activated' }[s] || s; },
    warn: function (api) {
      var loose = members(api).filter(function (e) { return e.kind === 'plt' && !e.stable; }).length;
      return loose ? 'มีเกล็ดเลือดเกาะอยู่แต่ยังไม่ถูกเชื่อม ' + loose + ' เซลล์ ถ้าไม่เชื่อมภายใน 3 เทิร์นจะถูกพัดหลุด' : '';
    },
    tileLabel: function (api, k, c) {
      if (k === 'vwf') return 'vWF';
      if (k === 'leak') return sealed(api, c) ? 'ปิด ✓' : 'แผล';
      return '';
    },
    cellInfo: function (api, k, c, r) {
      if (k === 'wall') return 'เยื่อบุจมูกและผนังหลอดเลือดปกติ';
      if (k === 'vwf') return 'ผิวแผลที่มี collagen และ vWF เกล็ดเลือดเกาะได้เอง';
      if (k === 'leak') return sealed(api, c) ? 'แผลที่ปิดด้วยก้อนเกล็ดเลือดที่เชื่อมแล้ว' : 'แผลที่ยังเปิด เลือดกำเดาไหล 1 หน่วยต่อเทิร์น';
      return 'ช่องหลอดเลือด กระแสพาไป ' + api.stage.speed[r] + ' ช่องต่อเทิร์น';
    },
    balanceNote: function (api) {
      var G = api.G, open = openLeaks(api);
      if (G.held) return 'ปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว';
      return 'แผลเปิด ' + open + ' ช่อง: Bleeding +' + Math.max(0, open - (G.data.tnxTurns > 0 ? 1 : 0)) + ' ตอนจบเทิร์น';
    },
    panels: function (api) {
      var G = api.G;
      var loose = members(api).filter(function (e) { return !e.stable; }).length;
      var fixed = members(api).filter(function (e) { return e.stable; }).length;
      return [{
        h: 'การเชื่อมก้อน',
        html: '<div class="kv"><span class="l">αIIbβ3</span>' +
          (G.data.integrin ? '<b class="yes">✓ เปิดแล้ว</b>' : '<b class="no">✕ ' + (glanz(api) ? 'ขาด' : 'ยังปิด') + '</b>') +
          '<span class="l">fibrinogen ที่ใช้เชื่อมได้</span><b>' + G.data.fib + ' / 3</b>' +
          '<span class="l">เกล็ดเลือดที่เชื่อมแล้ว</span><b>' + fixed + '</b>' +
          '<span class="l">เกาะแต่ยังไม่เชื่อม</span><b>' + loose + '</b>' +
          '<span class="l">ถูกพัดหลุดไปแล้ว</span><b>' + G.stats.washed + '</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { sprite: 'pltSprite', text: 'เกล็ดเลือดที่เกาะผิวแผล' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดง' },
      { color: '#C19C68', text: 'ผิวแผลที่มี collagen และ vWF' },
      { color: '#C2501A', text: 'แผลที่ยังเปิด' },
      { color: '#FFF3C9', dot: true, text: 'ขีดสองข้างเซลล์ = เชื่อมด้วย fibrinogen แล้ว' }
    ],

    actions: [
      {
        id: 'adhere', t: 'เกาะผิวแผล', cost: 1, sub: 'GPIb · GPVI',
        check: function (api) {
          var p = api.P();
          if (p.state !== 'resting') return 'เกาะแล้ว';
          if (!aboveSurface(p)) return 'ต้องอยู่บนผิวแผล';
          return '';
        },
        run: function (api) {
          api.P().state = 'adhered';
          api.G.stats.adhered += 1;
          api.log('เกาะผิวแผลด้วย GPIb กับ vWF และ GPVI กับ collagen ขั้นนี้ปกติดีในผู้ป่วย Glanzmann เช่นกัน', 'good');
        }
      },
      {
        id: 'activate', t: 'Activate', cost: 1, sub: 'เปลี่ยนรูปร่าง',
        check: function (api) {
          var p = api.P();
          if (p.state === 'activated') return 'ทำแล้ว';
          if (p.state !== 'adhered') return 'ต้องเกาะก่อน';
          return '';
        },
        run: function (api) {
          api.P().state = 'activated';
          api.log('สัญญาณจาก collagen และ ADP ทำให้เปลี่ยนรูปร่างและเตรียมเปิด integrin', 'good');
        }
      },
      {
        id: 'integrin', t: 'เปิด αIIbβ3', cost: 1, sub: 'inside-out',
        check: function (api) {
          if (api.G.data.integrin) return 'เปิดแล้ว';
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (glanz(api)) return 'ขาด αIIbβ3';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.integrin = true; G.stats.integrinTurn = G.turn;
          api.log('talin และ kindlin-3 จับหางของ β3 ภายในเซลล์ เปลี่ยนรูป αIIbβ3 จาก bent เป็น extended พร้อมจับ fibrinogen (inside-out signaling)', 'good');
        }
      },
      {
        id: 'bridge', t: 'เชื่อม fibrinogen', cost: 1, sub: function (api) { return 'เหลือ ' + api.G.data.fib + ' ครั้ง'; },
        check: function (api) {
          var G = api.G;
          if (!G.data.integrin) return glanz(api) ? 'ไม่มี αIIbβ3' : 'ต้องเปิด αIIbβ3 ก่อน';
          if (G.data.fib < 1) return 'fibrinogen หมด';
          var p = api.P();
          var near = members(api).filter(function (e) { return e !== p && api.dist(e, p) <= 1 && !e.stable; });
          if (!near.length) return 'ไม่มีเพื่อนข้าง ๆ';
          return '';
        },
        run: function (api) {
          var G = api.G, p = api.P();
          G.data.fib -= 1;
          p.stable = true;
          var n = 0;
          members(api).forEach(function (e) {
            if (api.dist(e, p) <= 1 && !e.stable) { e.stable = true; n += 1; }
          });
          // fibrinogen bridges spread through the whole contiguous network, not just one pair
          var grew = true;
          while (grew) {
            grew = false;
            members(api).forEach(function (e) {
              if (!e.stable) return;
              members(api).forEach(function (f) {
                if (!f.stable && api.dist(e, f) <= 1) { f.stable = true; n += 1; grew = true; }
              });
            });
          }
          G.stats.bridges += n;
          api.log('fibrinogen ตัวหนึ่งจับ αIIbβ3 ของเซลล์สองเซลล์พร้อมกัน เชื่อมเพิ่มได้ ' + n + ' เซลล์ ก้อนจึงกลายเป็นร่างแหแทนที่จะเป็นเซลล์เดี่ยว ๆ', 'good');
        }
      },
      {
        id: 'transfuse', t: 'ให้เกล็ดเลือด', cost: 2, sub: function (api) { return api.G.data.transfuse + ' ถุง'; },
        hidden: function (api) { return !glanz(api); },
        check: function (api) {
          if (api.G.data.transfuse < 1) return 'ให้ไปแล้ว';
          if (api.G.bleed < 5) return 'ยังไม่มีข้อบ่งชี้';
          if (freeSurface(api) < 1) return 'ผิวแผลเต็มแล้ว';
          return '';
        },
        run: function (api) {
          var G = api.G, placed = 0;
          G.data.transfuse -= 1; G.stats.transfuse += 1; G.data.donor = true;
          LEAK.concat(SURFACE).forEach(function (c) {
            if (placed >= 2) return;
            if (!api.at(c, NEAR)) {
              var e = api.add('plt', c, NEAR, { state: 'plug', stable: true });
              e.jump = true; placed += 1;
            }
          });
          members(api).forEach(function (e) { if (e.r === NEAR) e.stable = true; });
          api.log('ให้เกล็ดเลือดจากผู้บริจาคที่มี αIIbβ3 ปกติ ' + placed + ' เซลล์ เชื่อมก้อนแทนเซลล์ของผู้ป่วยได้ เกล็ดเลือดของผู้บริจาคยังไหลเวียนอยู่ เซลล์ที่มาเกาะต่อจากนี้จึงเชื่อมกันได้ ข้อควรระวังคือผู้ป่วยอาจสร้างแอนติบอดีต่อ αIIbβ3 ในภายหลัง', 'good');
        }
      },
      {
        id: 'tnx', t: 'tranexamic acid', cost: 1, sub: function (api) { return api.G.data.tnx + ' ครั้ง'; },
        check: function (api) {
          if (api.G.data.tnx < 1) return 'ใช้ไปแล้ว';
          if (api.G.data.tnxTurns > 0) return 'ออกฤทธิ์อยู่';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.tnx -= 1; G.data.tnxTurns = 3; G.stats.tnx += 1;
          api.log('ให้ tranexamic acid ลดการสลายลิ่มที่เยื่อบุ เลือดออกลดลง 1 ต่อเทิร์น 3 เทิร์น', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G;
      // platelets that never got bridged are torn off by the flow
      var lost = 0;
      G.ents.forEach(function (e) {
        if (e.kind === 'plt' && e.state === 'plug' && !e.stable) {
          e.age += 1;
          if (e.age >= 3) { e.gone = true; lost += 1; }
        }
      });
      if (lost) {
        G.stats.washed += lost;
        api.log('เกล็ดเลือดที่เกาะอยู่แต่ไม่ได้เชื่อมกับเพื่อน ถูกกระแสพัดหลุดไป ' + lost + ' เซลล์', 'bad');
      }
      G.ents = G.ents.filter(function (e) { return !e.gone; });
    },
    onDriftStep: function (api, e) {
      // adhesion itself works fine: a platelet drifting along the exposed surface sticks
      if (e.kind !== 'plt' || e.state !== 'flow' || e.r !== NEAR) return false;
      var spot = null;
      for (var i = 0; i < SURFACE.length; i++) {
        var c = SURFACE[i];
        if (c >= e.c && !api.at(c, NEAR)) { spot = c; break; }
      }
      if (spot === null) return false;
      e.c = spot; e.state = 'plug'; e.stable = !!api.G.data.donor; e.age = 0; e.jump = true;
      api.G.stats.adhered += 1;
      api.G.data.adheredNow = (api.G.data.adheredNow || 0) + 1;
      return true;
    },
    spawn: function (api) {
      if (!api.at(0, 4) && api.rnd() < 0.85) api.add('plt', 0, 4, { state: 'flow' });
      if (!api.at(0, 1) && api.rnd() < 0.4) api.add('plt', 0, 1, { state: 'flow' });
      if (!api.at(0, 2) && api.rnd() < 0.5) api.add('rbc', 0, 2, {});
      if (!api.at(0, 3) && api.rnd() < 0.5) api.add('rbc', 0, 3, {});
    },
    afterDrift: function (api) {
      var G = api.G;
      if (G.data.adheredNow) {
        api.log('เกล็ดเลือดลอยมาเกาะผิวแผลเองอีก ' + G.data.adheredNow + ' เซลล์ ขั้นเกาะผนังไม่ใช่ปัญหาของด่านนี้', '');
        G.data.adheredNow = 0;
      }
      var open = openLeaks(api), cut = G.data.tnxTurns > 0 ? 1 : 0;
      if (G.data.tnxTurns > 0) G.data.tnxTurns -= 1;
      var add = Math.max(0, open - cut);
      G.bleed += add;
      if (add) api.log('แผลเปิด ' + open + ' ช่อง' + (cut ? ' ยาช่วยไว้ 1' : '') + ' Bleeding +' + add, '');
    },
    win: function (api) { return openLeaks(api) === 0; },
    endLog: function (res) {
      return res === 'win' ? 'ก้อนเกล็ดเลือดที่เชื่อมกันด้วย fibrinogen ปิดแผลได้ ผ่านด่าน 4'
        : res === 'bleeding' ? 'เลือดกำเดาไหลไม่หยุด เกล็ดเลือดเกาะแล้วแต่ไม่เป็นก้อน' : 'ก้อนโตเกินจนอุดหลอดเลือด';
    },
    coach: function (api) {
      var G = api.G, p = api.P();
      if (G.held) return 'ปิดครบแล้ว กดจบเทิร์นเพื่อดูว่าก้อนทนแรงไหลได้';
      if (p.state === 'resting') return aboveSurface(p) ? 'กด เกาะผิวแผล ได้เลย' : 'เดินไปที่แถวชิดผนังล่างบนผิวแผล';
      if (p.state === 'adhered') return 'กด Activate ก่อน แล้วจึงเปิด integrin ได้';
      if (!G.data.integrin) {
        return glanz(api)
          ? 'ผู้ป่วยรายนี้ไม่มี αIIbβ3 เชื่อมเองไม่ได้ ให้เกล็ดเลือดจากผู้บริจาคและใช้ tranexamic acid ช่วย'
          : 'กด เปิด αIIbβ3 เพื่อให้ integrin เปลี่ยนเป็นรูปที่จับ fibrinogen ได้';
      }
      var loose = members(api).filter(function (e) { return !e.stable; }).length;
      if (loose) return 'มีเกล็ดเลือดเกาะอยู่ข้าง ๆ ' + loose + ' เซลล์ รีบเชื่อม fibrinogen ก่อนจะถูกพัดหลุด';
      if (openLeaks(api)) return 'รอให้เกล็ดเลือดลอยมาเกาะช่องที่ยังเปิด แล้วค่อยเชื่อม';
      return 'เชื่อมครบแล้ว กดจบเทิร์น';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'เลือดกำเดาหยุด' : res === 'bleeding' ? 'เลือดกำเดาไหลจนแถบเต็ม' : 'ก้อนอุดตันหลอดเลือด';
      },
      lesson: function (res, api) {
        if (res === 'win') {
          return api.G.mode === 'glanzmann'
            ? 'เกล็ดเลือดของผู้ป่วยเกาะผนังได้ตามปกติ แต่เชื่อมกันไม่ได้ จึงต้องใช้เกล็ดเลือดจากผู้บริจาคร่วมกับยาต้านการสลายลิ่ม นี่คือหลักการรักษา Glanzmann thrombasthenia'
            : 'การเกาะผนังทำให้เกล็ดเลือดอยู่ถูกที่ แต่สิ่งที่ทำให้เป็นก้อนอุดจริงคือ αIIbβ3 ที่ถูกเปิดแล้วจับ fibrinogen เชื่อมเซลล์เข้าด้วยกันเป็นร่างแห';
        }
        return res === 'bleeding'
          ? 'เกล็ดเลือดเกาะผนังได้เรื่อย ๆ แต่ถูกพัดหลุดเพราะไม่ได้เชื่อมกัน ภาพนี้คือสิ่งที่เกิดเมื่อ αIIbβ3 ใช้งานไม่ได้'
          : 'เชื่อมก้อนมากเกินกว่าที่แผลต้องการจนก้อนลามเข้าไปในหลอดเลือด';
      },
      stats: function (api) {
        var G = api.G, s = G.stats;
        return [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 24'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 10'],
          ['เปิด αIIbβ3', s.integrinTurn ? 'เทิร์น ' + s.integrinTurn : 'ไม่ได้เปิด'],
          ['เชื่อมเกล็ดเลือดได้', s.bridges + ' เซลล์'],
          ['ถูกพัดหลุดเพราะไม่ได้เชื่อม', s.washed + ' เซลล์'],
          ['ให้เกล็ดเลือด / tranexamic acid', s.transfuse + ' / ' + s.tnx + ' ครั้ง']
        ];
      },
      map: [
        ['เกล็ดเลือดลอยมาเกาะผิวแผลเองได้', 'ขั้น adhesion อาศัย GPIb–vWF และ GPVI–collagen ซึ่งปกติดีใน Glanzmann thrombasthenia'],
        ['ต้องเปิด αIIbβ3 ก่อนจึงเชื่อมได้', 'inside-out signaling: talin และ kindlin-3 จับหาง β3 ทำให้ integrin เปลี่ยนจากรูปงอเป็นรูปยืดที่จับ ligand ได้ การขาด kindlin-3 ทำให้เกิด leukocyte adhesion deficiency type III'],
        ['fibrinogen หนึ่งโมเลกุลเชื่อมสองเซลล์', 'fibrinogen เป็น dimer ที่มีตำแหน่งจับ αIIbβ3 ทั้งสองปลาย จึงเป็นสะพานระหว่างเกล็ดเลือด ที่ shear สูง vWF ทำหน้าที่นี้ด้วย'],
        ['เซลล์ที่ไม่ถูกเชื่อมถูกพัดหลุด', 'การยึดเกาะอย่างเดียวทนแรงเฉือนได้ไม่นาน ก้อนอุดที่มั่นคงต้องมีทั้งการเกาะและการเชื่อมระหว่างเซลล์'],
        ['ให้เกล็ดเลือดจากผู้บริจาคแล้วเชื่อมได้', 'เกล็ดเลือดปกติมี αIIbβ3 ครบ จึงทำหน้าที่แทนได้ แต่การให้ซ้ำ ๆ เสี่ยงต่อการสร้าง alloantibody ต่อ αIIbβ3 หรือ HLA']
      ],
      clinic: function () {
        return '<ul><li><b>Glanzmann thrombasthenia:</b> ถ่ายทอดแบบ autosomal recessive ขาดหรือผิดปกติของ αIIbβ3 เลือดออกเยื่อบุตั้งแต่เด็ก เลือดกำเดา เลือดออกตามไรฟัน ประจำเดือนมามาก platelet count และขนาดปกติ</li>' +
          '<li><b>Aggregometry:</b> ไม่จับกลุ่มกับ ADP, collagen, epinephrine และ arachidonic acid แต่จับกลุ่ม (agglutinate) กับ ristocetin ได้ปกติ ซึ่งตรงข้ามกับ Bernard–Soulier</li>' +
          '<li><b>การรักษา:</b> มาตรการเฉพาะที่ ยาต้านการสลายลิ่ม ให้เกล็ดเลือดเมื่อจำเป็น และ rFVIIa ในผู้ที่มี alloantibody ต่อ αIIbβ3</li></ul>';
      },
      quiz: [
        {
          stem: 'ผู้ป่วยเด็กเลือดกำเดาออกบ่อยและเลือดออกตามไรฟัน platelet count และขนาดปกติ aggregometry ไม่ตอบสนองต่อ ADP collagen และ epinephrine แต่ตอบสนองต่อ ristocetin ปกติ ข้อใดถูกต้อง',
          opts: ['Glanzmann thrombasthenia จากการขาด αIIbβ3', 'Bernard–Soulier syndrome จากการขาด GPIb', 'von Willebrand disease ชนิด 1', 'Immune thrombocytopenia'], ans: 0,
          why: 'ristocetin ทำให้เกิด agglutination ผ่าน vWF กับ GPIb ซึ่งไม่ต้องใช้ αIIbβ3 ผู้ป่วย Glanzmann จึงตอบสนองต่อ ristocetin ปกติแต่ไม่จับกลุ่มกับ agonist อื่น ส่วน Bernard–Soulier ตรงกันข้ามและมีเกล็ดเลือดใหญ่กับจำนวนต่ำ'
        },
        {
          stem: 'inside-out signaling ของ αIIbβ3 หมายถึงอะไร',
          opts: ['สัญญาณภายในเซลล์ผ่าน talin และ kindlin เปลี่ยนรูป integrin ให้จับ ligand ได้', 'fibrinogen จับ integrin แล้วส่งสัญญาณเข้าเซลล์', 'integrin เคลื่อนจากแกรนูลมาที่ผิวเซลล์', 'integrin ถูกตัดด้วยเอนไซม์'], ans: 0,
          why: 'สัญญาณจาก agonist ทำให้ talin และ kindlin-3 จับหางไซโทพลาสซึมของ β3 แยกหางของสองหน่วยออกจากกัน integrin จึงเปลี่ยนเป็นรูปยืดที่มี affinity สูง ส่วนการที่ ligand จับแล้วส่งสัญญาณกลับเข้าเซลล์เรียก outside-in ซึ่งทำให้ลิ่มหดตัว'
        },
        {
          stem: 'ทำไมเกล็ดเลือดที่เกาะผนังได้แต่ไม่เชื่อมกันจึงหยุดเลือดไม่ได้',
          opts: ['ก้อนอุดที่ไม่มีสะพานระหว่างเซลล์ทนแรงเฉือนไม่ได้ จึงถูกพัดหลุด', 'เซลล์ที่เกาะผนังไม่ปล่อยแกรนูล', 'การเกาะผนังทำให้เลือดออกมากขึ้น', 'fibrin ไม่สามารถเกิดได้เลย'], ans: 0,
          why: 'การเกาะเป็นเพียงการตรึงเซลล์กับผนัง แต่ก้อนอุดที่ปิดแผลได้ต้องเป็นร่างแหของเซลล์ที่เชื่อมกันด้วย fibrinogen ผ่าน αIIbβ3 และต่อมาถูกเสริมด้วย fibrin จาก secondary hemostasis'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · อ้างอิงหลัก: Williams Hematology ฉบับที่ 10 บท platelet aggregation และ Glanzmann thrombasthenia; Hoffman Hematology ฉบับที่ 8'
    }
  };
})();
