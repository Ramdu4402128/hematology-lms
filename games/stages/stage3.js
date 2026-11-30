/* ด่าน 3 — แผลถอนฟัน (แรงเฉือนปานกลาง): การปล่อยแกรนูล ADP, TXA₂ และการเรียกพวกเป็นลูกโซ่
   โหมดผู้ป่วย δ-storage pool disease: ไม่มี dense granule ให้ปล่อย */
window.STAGES[3] = (function () {
  var NEAR = 4, WALL = 5;
  var SURFACE = [4, 5, 6, 7, 8, 9], LEAK = [5, 6, 7, 8];
  var K = window.PlugKit({ near: NEAR, surface: SURFACE, leak: LEAK, allowStack: true });
  function spd(api) { return api.G.mode === 'spd'; }

  return {
    id: 3,
    place: 'เบ้าฟันหลังถอนฟัน',
    shear: 'แรงเฉือนปานกลาง',
    learn: 'ปล่อยแกรนูล ADP และ TXA₂ เรียกเกล็ดเลือดเป็นลูกโซ่จนปิดเบ้าฟัน',
    cols: 12, rows: 6, ap: 3, maxB: 24, maxT: 10, holdTurns: 2,
    speed: { 1: 1, 2: 2, 3: 2, 4: 1 },
    flowTint: 0xFFBE96, flowBase: 0.06,
    art: 'stage3',
    artRect: function (W, H) { var h = H * 1.12, w = h * 16 / 9; return { x: (W - w) / 2, y: H * 0.829 - h * 0.80, w: w, h: h }; },
    mission: 'ปิดแผลเบ้าฟัน 4 ช่องด้วยก้อนเกล็ดเลือดที่เชื่อมแน่น และให้ก้อนอยู่ได้ 1 เทิร์น',
    boardLabel: 'ภาพตัดของหลอดเลือดในเบ้าฟันหลังถอนฟัน',
    holdNote: 'เบ้าฟันถูกปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว',
    lostHoldNote: 'ก้อนอุดเปิดออกอีกครั้ง',
    modes: [
      { id: 'normal', label: 'ปกติ', desc: 'โหมดปกติ: dense granule และ α-granule ครบ' },
      { id: 'spd', label: 'ผู้ป่วย δ-storage pool disease', desc: 'โหมด δ-storage pool: ไม่มี dense granule ให้ปล่อย ADP จึงเหลือเพียง TXA₂ และยาช่วย' }
    ],
    modeLabel: function (m) { return m === 'spd' ? 'ผู้ป่วย δ-storage pool' : 'ผู้ป่วยปกติ'; },

    terrain: function (c, r) {
      if (r === 0) return 'wall';
      if (r === WALL) {
        if (LEAK.indexOf(c) >= 0) return 'leak';
        if (SURFACE.indexOf(c) >= 0) return 'collagen';
        return 'wall';
      }
      return 'lumen';
    },
    anchored: function (G) {
      var p = G.ents.filter(function (e) { return e.kind === 'player'; })[0];
      return p && p.state !== 'resting';
    },
    intro: {
      lead: 'หลังถอนฟัน เบ้าฟันเปิดกว้างกว่าแผลมีดบาดมาก เกล็ดเลือดเพียงเซลล์เดียวปิดไม่ไหว ด่านนี้สอนว่าเกล็ดเลือดเรียกพวกอย่างไร และทำไมการเรียกพวกจึงเป็นปฏิกิริยาลูกโซ่',
      steps: [
        'เดินไปยึด collagen ที่ขอบเบ้าฟัน แล้ว <b>Activate</b>',
        'ปล่อย <b>ADP</b> จาก dense granule และสร้าง <b>TXA₂</b> ผ่าน COX-1 เพื่อเรียกเกล็ดเลือดที่ลอยผ่าน',
        'ถ้ามีสัญญาณพร้อมกันตั้งแต่ 2 ชุด เกล็ดเลือดที่ถูกเรียกจะปล่อยแกรนูลของตัวเองต่อ เกิดเป็น <b>ลูกโซ่</b>',
        'ปล่อย <b>α-granule</b> ให้ fibrinogen เชื่อมก้อน เบ้าฟันจึงจะนับว่าปิด',
        'มียา <b>tranexamic acid</b> ใช้ได้ 1 ครั้ง ลดเลือดออก 1 ต่อเทิร์น 3 เทิร์น'
      ],
      note: 'ในโหมด δ-storage pool disease จะไม่มี ADP ให้ปล่อย ลองดูว่าการขาดเพียงแกรนูลชนิดเดียวทำให้ห้ามเลือดยากขึ้นแค่ไหน'
    },

    scene: function (api, g, u) {
      // the tooth that has just come out, sitting in the gum above the socket
      var midX = u.cx(LEAK[Math.floor(LEAK.length / 2)]);
      var tooth = u.el('g', { opacity: '0.92', transform: 'translate(' + midX.toFixed(1) + ',4)' }, g);
      u.el('path', {
        d: 'M-19 0 h38 q3 13 -6 22 q-4 4 -6 11 q-2 7 -7 7 q-5 0 -7 -7 q-2 -7 -6 -11 q-9 -9 -6 -22 z',
        fill: '#F2E9D8', stroke: '#C2AE8C', 'stroke-width': 1.4, 'stroke-linejoin': 'round'
      }, tooth);
      u.el('path', { d: 'M-9 5 q4 8 1 16', fill: 'none', stroke: '#D8C9AE', 'stroke-width': 1.8 }, tooth);
      u.el('path', { d: 'M8 5 q-3 8 0 16', fill: 'none', stroke: '#D8C9AE', 'stroke-width': 1.8 }, tooth);
      var blood = u.el('g', { opacity: '0.6' }, g);
      for (var i = 0; i < 3; i++) {
        var x = midX - 14 + i * 14;
        u.el('path', {
          d: 'M' + x + ' 30 q 3 10 0 18', fill: 'none',
          stroke: '#C2501A', 'stroke-width': 2, 'stroke-linecap': 'round'
        }, blood);
      }
    },
    setup: function (api) {
      var G = api.G;
      G.data = {
        dense: G.mode === 'spd' ? 0 : 3, alpha: 2, txaCd: 0, txa: 2, alphaTurns: 0,
        txaLeft: 0, surfaceNow: 0, stackedNow: 0, chain: 0, tnx: 1, tnxTurns: 0
      };
      G.stats = { recruited: 0, stacked: 0, chain: 0, adp: 0, txa: 0, alpha: 0, tnx: 0, adhereTurn: null };
      api.add('player', 1, 2, { state: 'resting', face: 1 });
      [[0, 4], [3, 4], [5, 1], [8, 4], [10, 1], [2, 1]].forEach(function (p) { api.add('plt', p[0], p[1], { state: 'flow' }); });
      [[2, 3], [6, 2], [9, 3], [11, 2], [4, 2]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      api.log('ถอนฟันเสร็จ เบ้าฟันเปิด 4 ช่อง collagen ใต้เยื่อบุถูกเผย เลือดไหลซึมตลอดเวลา', '');
      if (G.mode === 'spd') api.log('ผู้ป่วยรายนี้เป็น δ-storage pool disease ไม่มี dense granule ให้ปล่อย ADP', 'bad');
    },

    ladder: [
      { t: 'Resting', d: 'ลอยตามกระแส' },
      { t: 'Adhered', d: 'ยึด collagen ที่ขอบเบ้าฟัน' },
      { t: 'Activated', d: 'ปล่อยแกรนูล เรียกพวก' }
    ],
    ladderIndex: function (api) { return ['resting', 'adhered', 'activated'].indexOf(api.P().state); },
    stateName: function (s) { return { resting: 'Resting', adhered: 'Adhered', activated: 'Activated' }[s] || s; },
    warn: function (api) {
      return spd(api) && api.P().state === 'activated'
        ? 'ไม่มี ADP ให้ปล่อย ต้องอาศัย TXA₂ และยาช่วย การเรียกพวกจึงช้ากว่าปกติ' : '';
    },
    tileLabel: function (api, k, c) {
      if (k === 'collagen') return 'collagen';
      if (k === 'leak') return K.sealed(api, c) ? 'ปิด ✓' : 'แผล';
      return '';
    },
    cellInfo: function (api, k, c, r) {
      if (k === 'wall') return 'เยื่อบุช่องปากและผนังหลอดเลือดปกติ';
      if (k === 'collagen') return 'collagen ที่ขอบเบ้าฟัน จุดที่เกล็ดเลือดยึดเกาะได้';
      if (k === 'leak') return K.sealed(api, c) ? 'ช่องที่ปิดแล้ว' : 'เบ้าฟันที่ยังเปิด เลือดซึม 1 หน่วยต่อเทิร์น';
      return 'ช่องหลอดเลือด กระแสพาไป ' + api.stage.speed[r] + ' ช่องต่อเทิร์น';
    },
    balanceNote: function (api) {
      var G = api.G, open = K.openLeaks(api);
      if (G.held) return 'ปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว';
      var add = open > 0 ? Math.max(1, open - 1 - (G.data.tnxTurns > 0 ? 1 : 0)) : 0;
      var s = 'แผลเปิด ' + open + ' ช่อง: Bleeding +' + add + ' ตอนจบเทิร์น';
      if (G.fields.length && K.freeSurface(api) === 0) s += ' · ผิวแผลเต็มแต่สัญญาณยังทำงาน ' + G.fields.length + ' ชุด: Thrombosis +' + G.fields.length;
      return s;
    },
    panels: function (api) {
      var G = api.G;
      return [{
        h: 'คลังแกรนูลและยา',
        html: '<div class="kv"><span class="l">dense granule (ADP)</span><b>' + G.data.dense + (spd(api) ? ' (ขาด)' : ' / 3') + '</b>' +
          '<span class="l">TXA₂</span><b>' + (G.data.txaCd ? 'คูลดาวน์ ' + G.data.txaCd : G.data.txa + ' ครั้ง') + '</b>' +
          '<span class="l">α-granule (fibrinogen)</span><b>' + G.data.alpha + ' / 2</b>' +
          '<span class="l">tranexamic acid</span><b>' + (G.data.tnxTurns > 0 ? 'ออกฤทธิ์ ' + G.data.tnxTurns : G.data.tnx + ' ครั้ง') + '</b>' +
          '<span class="l">ลูกโซ่ที่เกิดขึ้น</span><b>' + G.stats.chain + ' ครั้ง</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { sprite: 'pltSprite', text: 'เกล็ดเลือดอื่น' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดง' },
      { color: '#C19C68', text: 'collagen ขอบเบ้าฟัน' },
      { color: '#C2501A', text: 'เบ้าฟันที่ยังเปิด' },
      { color: 'rgba(242,184,75,.5)', text: 'วงสัญญาณ ADP และ TXA₂' }
    ],

    actions: [
      {
        id: 'adhere', t: 'ยึด collagen', cost: 1, sub: 'GPVI · α2β1',
        check: function (api) {
          var p = api.P();
          if (p.state !== 'resting') return 'ยึดแล้ว';
          if (!K.aboveSurface(p)) return 'ต้องชิดขอบเบ้าฟัน';
          return '';
        },
        run: function (api) {
          api.P().state = 'adhered';
          api.G.stats.adhereTurn = api.G.turn;
          api.log('ยึด collagen ที่ขอบเบ้าฟันได้ ที่แรงเฉือนปานกลาง vWF ช่วยชะลอเซลล์บางส่วนแล้ว GPVI จึงจับได้', 'good');
        }
      },
      {
        id: 'activate', t: 'Activate', cost: 1, sub: 'เปิดคลังแกรนูล',
        check: function (api) {
          var p = api.P();
          if (p.state === 'activated') return 'ทำแล้ว';
          if (p.state !== 'adhered') return 'ต้องยึดก่อน';
          return '';
        },
        run: function (api) {
          api.P().state = 'activated';
          api.log('เปลี่ยนรูปร่าง แตก pseudopod แกรนูลเคลื่อนเข้าหาศูนย์กลางเซลล์เตรียมปล่อยออกนอกเซลล์', 'good');
        }
      },
      {
        id: 'adp', t: 'ปล่อย ADP', cost: 1,
        sub: function (api) { return spd(api) ? 'ไม่มี dense granule' : 'dense ' + api.G.data.dense + '/3'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.dense < 1) return spd(api) ? 'ไม่มี dense granule' : 'dense หมด';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          G.data.dense -= 1; G.stats.adp += 1;
          G.fields.push({ type: 'adp', c: p.c, r: p.r, radius: 3, left: 2 });
          api.log('ปล่อย ADP จาก dense granule จับ P2Y1 และ P2Y12 ของเกล็ดเลือดที่ผ่านมา รัศมี 3 ช่อง', '');
        }
      },
      {
        id: 'txa', t: 'TXA₂', cost: 1,
        sub: function (api) { return api.G.data.txaCd > 0 ? 'คูลดาวน์ ' + api.G.data.txaCd : 'COX-1 ' + api.G.data.txa + ' ครั้ง'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.txaCd > 0) return 'คูลดาวน์ ' + api.G.data.txaCd;
          if (api.G.data.txa < 1) return 'สร้างต่อไม่ไหว';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          G.data.txa -= 1; G.data.txaCd = 2; G.thromb += 1; G.stats.txa += 1;
          G.fields.push({ type: 'txa', c: p.c, r: p.r, radius: 4, left: 2 });
          api.log('COX-1 เปลี่ยน arachidonic acid เป็น TXA₂ เรียกพวกผ่าน TP receptor รัศมี 4 ช่อง และหดหลอดเลือด Thrombosis +1', '');
        }
      },
      {
        id: 'alpha', t: 'ปล่อย α', cost: 1, sub: function (api) { return 'α ' + api.G.data.alpha + '/2'; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.alpha < 1) return 'α หมด';
          if (!K.members(api).some(function (e) { return !e.stable; })) return 'ยังไม่มีเซลล์ที่ต้องเชื่อม';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.alpha -= 1; G.data.alphaTurns = 2; G.stats.alpha += 1;
          K.stabilize(api);
          api.log('ปล่อย α-granule: fibrinogen, vWF, FV และ PDGF ก้อนอุดเชื่อมกันแน่นขึ้น ผลอยู่ 2 เทิร์น', 'good');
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
          api.log('ให้ tranexamic acid บ้วนปาก ยายับยั้ง lysine binding site ของ plasminogen ลิ่มที่เกิดแล้วจึงไม่ถูกสลายเร็วเกินไป เลือดออกลดลง 1 ต่อเทิร์น', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G;
      G.data.surfaceNow = 0; G.data.stackedNow = 0;
      G.ents.forEach(function (e) { K.capture(api, e); });
      // secondary wave: two signals at once make the recruited platelets release their own granules
      if (G.fields.length >= 2 && K.freeSurface(api) > 0) {
        var flowing = G.ents.filter(function (e) { return e.kind === 'plt' && e.state === 'flow'; });
        if (flowing.length) {
          var e = flowing[0], t = K.findTarget(api, e);
          if (t) {
            e.c = t[0]; e.r = t[1]; e.state = 'plug'; e.stable = false; e.jump = false;
            G.stats.recruited += 1; G.stats.chain += 1; G.data.chain += 1;
            api.log('เกล็ดเลือดที่ถูกเรียกปล่อยแกรนูลของตัวเองต่อ เกิดการเรียกพวกเป็นลูกโซ่ ได้เพิ่มอีก 1 เซลล์', 'good');
          }
        }
      }
    },
    onDriftStep: function (api, e) { return K.capture(api, e); },
    spawn: function (api) {
      if (!api.at(0, 4) && api.rnd() < 0.7) api.add('plt', 0, 4, { state: 'flow' });
      if (!api.at(0, 1) && api.rnd() < 0.55) api.add('plt', 0, 1, { state: 'flow' });
      if (!api.at(0, 2) && api.rnd() < 0.5) api.add('rbc', 0, 2, {});
      if (!api.at(0, 3) && api.rnd() < 0.5) api.add('rbc', 0, 3, {});
    },
    afterDrift: function (api) {
      var G = api.G;
      if (G.data.alphaTurns > 0) { K.stabilize(api); G.data.alphaTurns -= 1; }
      if (G.data.surfaceNow) api.log('สัญญาณเรียกเกล็ดเลือดมาเกาะเบ้าฟันได้ ' + G.data.surfaceNow + ' เซลล์', 'good');
      if (G.data.stackedNow) api.log('ผิวแผลเต็มแล้ว เกล็ดเลือดที่เรียกเพิ่มซ้อนเข้าไปในหลอดเลือด Thrombosis +' + G.data.stackedNow, 'bad');
      if (G.fields.length && K.freeSurface(api) === 0) {
        G.thromb += G.fields.length;
        api.log('ผิวแผลเต็มแล้วแต่สัญญาณยังทำงาน ' + G.fields.length + ' ชุด ก้อนจึงโตเกินบริเวณ Thrombosis +' + G.fields.length, 'bad');
      }
      G.fields.forEach(function (f) { f.left -= 1; });
      G.fields = G.fields.filter(function (f) { return f.left > 0; });
      if (G.data.txaCd > 0) G.data.txaCd -= 1;
      var open = K.openLeaks(api), cut = G.data.tnxTurns > 0 ? 1 : 0;
      if (G.data.tnxTurns > 0) G.data.tnxTurns -= 1;
      var add = open > 0 ? Math.max(1, open - 1 - cut) : 0;   // ก้อนอุดที่ปิดไปแล้วช่วยชะลอเลือดไว้ส่วนหนึ่ง
      G.bleed += add;
      if (add) api.log('เบ้าฟันที่ยังเปิด ' + open + ' ช่อง' + (cut ? ' ยาลดการสลายลิ่มช่วยไว้ 1' : '') + ' Bleeding +' + add, '');
    },
    win: function (api) { return K.openLeaks(api) === 0; },
    endLog: function (res) {
      return res === 'win' ? 'เบ้าฟันถูกปิดด้วยก้อนอุดเกล็ดเลือดที่เชื่อมแน่น ผ่านด่าน 3'
        : res === 'bleeding' ? 'เลือดซึมจากเบ้าฟันไม่หยุด' : 'ก้อนอุดโตเกินจนอุดหลอดเลือด';
    },
    coach: function (api) {
      var G = api.G, p = api.P();
      if (G.held) return 'ปิดครบแล้ว กดจบเทิร์นเพื่อดูว่าก้อนอยู่ตัว';
      if (p.state === 'resting') return K.aboveSurface(p) ? 'กด ยึด collagen ที่ขอบเบ้าฟันได้เลย' : 'เดินไปที่แถวชิดผนังล่าง ตรงขอบเบ้าฟันที่มี collagen';
      if (p.state === 'adhered') return 'กด Activate เพื่อเปิดคลังแกรนูล';
      if (spd(api) && G.data.txaCd === 0 && K.freeSurface(api) > 0) return 'ไม่มี ADP ให้ปล่อย ใช้ TXA₂ แทน และอย่าลืม tranexamic acid ช่วยลดเลือดออกระหว่างรอ';
      if (G.fields.length === 0 && K.freeSurface(api) > 0) return 'ปล่อยสัญญาณเรียกพวก ถ้ามีสองชุดพร้อมกันจะเกิดการเรียกเป็นลูกโซ่';
      if (G.fields.length === 1 && K.freeSurface(api) > 1) return 'มีสัญญาณชุดเดียว ลองเพิ่มอีกชุดให้เกิดลูกโซ่ แต่ระวัง Thrombosis ขึ้นตามจำนวนสัญญาณ';
      if (K.members(api).some(function (e) { return !e.stable; }) && G.data.alpha > 0) return 'มีเกล็ดเลือดเกาะแล้วแต่ยังไม่เชื่อม ปล่อย α ให้ fibrinogen เชื่อมก้อน';
      return 'ดูว่าเหลือช่องไหนยังเปิด แล้วเลือกว่าจะเรียกเพิ่มหรือเชื่อมก้อนที่มีอยู่';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'ปิดเบ้าฟันได้' : res === 'bleeding' ? 'เลือดซึมจากเบ้าฟันจนแถบเต็ม' : 'ก้อนอุดโตจนหลอดเลือดตัน';
      },
      lesson: function (res, api) {
        if (res === 'win') {
          return api.G.mode === 'spd'
            ? 'แม้ไม่มี dense granule ก็ยังปิดเบ้าฟันได้ แต่ต้องพึ่ง TXA₂ และยาต้านการสลายลิ่ม นี่คือเหตุผลที่ผู้ป่วย storage pool disease เลือดออกนานหลังถอนฟันทั้งที่ platelet count ปกติ'
            : 'การเรียกพวกเป็น positive feedback ยิ่งมีสัญญาณพร้อมกันหลายชุด เกล็ดเลือดที่ถูกเรียกก็ยิ่งปล่อยแกรนูลต่อ ก้อนอุดจึงโตได้เร็วพอจะปิดแผลใหญ่';
        }
        return res === 'bleeding'
          ? 'สัญญาณเรียกพวกมาไม่ทัน เบ้าฟันเป็นแผลใหญ่ที่ต้องใช้เกล็ดเลือดหลายเซลล์ ลองปล่อยสัญญาณให้เร็วและใช้ยาต้านการสลายลิ่มช่วย'
          : 'ปล่อยสัญญาณค้างไว้หลายชุดนานเกินไป ก้อนจึงโตเกินบริเวณที่ต้องการ';
      },
      stats: function (api) {
        var G = api.G, s = G.stats;
        return [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 24'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 10'],
          ['เกล็ดเลือดที่เรียกมาได้', s.recruited + ' เซลล์'],
          ['เกิดการเรียกเป็นลูกโซ่', s.chain + ' ครั้ง'],
          ['ปล่อย ADP / TXA₂ / α', s.adp + ' / ' + s.txa + ' / ' + s.alpha + ' ครั้ง'],
          ['ใช้ tranexamic acid', s.tnx + ' ครั้ง'],
          ['ซ้อนเกินผิวแผล', s.stacked + ' เซลล์']
        ];
      },
      map: [
        ['ADP และ TXA₂ เรียกเกล็ดเลือดที่ลอยผ่าน', 'ADP จาก dense granule ออกฤทธิ์ผ่าน P2Y1 (เปลี่ยนรูปร่าง) และ P2Y12 (คงการกระตุ้น) ส่วน TXA₂ ที่ COX-1 สร้างออกฤทธิ์ผ่าน TP receptor ทั้งคู่กระจายออกจากจุดบาดเจ็บเป็นวง'],
        ['สองสัญญาณพร้อมกันทำให้เกิดลูกโซ่', 'เกล็ดเลือดที่ถูกกระตุ้นปล่อยแกรนูลของตัวเองต่อ จึงเป็น positive feedback ที่ขยายก้อนอุดอย่างรวดเร็ว (secondary aggregation wave ที่เห็นในกราฟ aggregometry)'],
        ['TXA₂ มีคูลดาวน์', 'TXA₂ สลายตัวเร็วมาก ครึ่งชีวิตราว 30 วินาที ฤทธิ์จึงจำกัดอยู่เฉพาะที่และช่วงสั้น ๆ'],
        ['ยา tranexamic acid ลดเลือดออก', 'ยาจับ lysine binding site ของ plasminogen ขัดขวางการสลาย fibrin ใช้บ้วนปากหลังถอนฟันในผู้ป่วยที่มีความผิดปกติของการห้ามเลือด'],
        ['โหมด δ-storage pool: ไม่มี ADP', 'dense granule เก็บ ADP, ATP, serotonin, polyphosphate และ Ca²⁺ เมื่อขาดไป การขยายสัญญาณจะอ่อน เลือดออกแบบเยื่อบุและออกนานหลังหัตถการ'],
        ['แอสไพรินจะทำให้ด่านนี้ยากขึ้น', 'แอสไพรินยับยั้ง COX-1 แบบถาวรตลอดอายุเกล็ดเลือด ตัดเส้นทาง TXA₂ ทิ้ง จึงรวมกับ storage pool disease แล้วเลือดออกมากขึ้นชัดเจน']
      ],
      clinic: function () {
        return '<ul><li><b>δ-storage pool disease:</b> เลือดออกเยื่อบุ ประจำเดือนมามาก เลือดออกนานหลังถอนฟัน platelet count ปกติ ตรวจ aggregometry พบ secondary wave หายไป ยืนยันด้วย dense granule content หรือ whole-mount electron microscopy</li>' +
          '<li><b>พบร่วมกับกลุ่มอาการ:</b> Hermansky–Pudlak (ผิวเผือกและพังผืดในปอด) และ Chédiak–Higashi</li>' +
          '<li><b>การดูแลก่อนทำหัตถการ:</b> หลีกเลี่ยง NSAID และแอสไพริน ใช้ tranexamic acid เฉพาะที่ พิจารณา DDAVP หรือให้เกล็ดเลือดในรายที่เลือดออกมาก</li></ul>';
      },
      quiz: [
        {
          stem: 'secondary aggregation wave ที่เห็นใน platelet aggregometry เกิดจากอะไร',
          opts: ['การปล่อยแกรนูลของเกล็ดเลือดที่ถูกกระตุ้นต่อเป็นลูกโซ่', 'การจับ collagen ด้วย GPVI', 'การยึด vWF ด้วย GPIb', 'การสร้าง fibrin จาก thrombin'], ans: 0,
          why: 'คลื่นแรกคือการเปลี่ยนรูปร่างและจับกลุ่มชั่วคราวจาก agonist ที่ใส่เข้าไป ส่วนคลื่นที่สองมาจาก ADP และ TXA₂ ที่เกล็ดเลือดเองปล่อยออกมา ผู้ป่วย storage pool disease และผู้ที่ได้รับแอสไพรินจึงมีคลื่นที่สองหายไป'
        },
        {
          stem: 'ผู้ป่วยเลือดออกนานหลังถอนฟัน platelet count ปกติ PT และ aPTT ปกติ aggregometry พบ secondary wave หายไปทั้งกับ ADP และ epinephrine ข้อใดเข้าได้มากที่สุด',
          opts: ['δ-storage pool disease หรือผลของแอสไพริน', 'Glanzmann thrombasthenia', 'Bernard–Soulier syndrome', 'von Willebrand disease ชนิด 3'], ans: 0,
          why: 'Glanzmann จะไม่จับกลุ่มเลยกับทุก agonist ยกเว้น ristocetin ส่วน Bernard–Soulier ตอบสนองต่อ ristocetin ผิดปกติและมีเกล็ดเลือดใหญ่ ส่วน VWD ชนิด 3 จะมี ristocetin cofactor activity ต่ำและ FVIII ต่ำ'
        },
        {
          stem: 'ข้อใดอธิบายฤทธิ์ของ tranexamic acid ได้ถูกต้อง',
          opts: ['ยับยั้งการจับ fibrin ของ plasminogen จึงชะลอการสลายลิ่ม', 'กระตุ้นให้เกล็ดเลือดจับกลุ่มมากขึ้น', 'เพิ่มการสร้าง thrombin', 'ทดแทน factor ที่ขาด'], ans: 0,
          why: 'tranexamic acid เป็น lysine analogue จับ lysine binding site ของ plasminogen ทำให้ plasminogen เกาะ fibrin ไม่ได้ ลิ่มที่เกิดแล้วจึงอยู่ได้นานขึ้น มีประโยชน์มากในเยื่อบุช่องปากซึ่งมี fibrinolytic activity สูง'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · อ้างอิงหลัก: Williams Hematology ฉบับที่ 10 บท platelet granules และ inherited platelet function disorders; Hoffman Hematology ฉบับที่ 8'
    }
  };
})();
