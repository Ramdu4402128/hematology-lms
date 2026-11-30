/* ด่าน 1 — หลอดเลือดฝอยผิวหนัง (แรงเฉือนต่ำ): ยึด collagen ตรง ๆ ด้วย GPVI และ α2β1 + vasoconstriction
   โหมดผู้ป่วย scurvy: collagen ที่ไม่ถูก hydroxylate ทำให้ผนังเปราะและยึดได้ไม่ดี */
window.STAGES[1] = (function () {
  var NEAR = 1, WALL = 0;          // the knife cut opens the vessel from above
  var SURFACE = [3, 4, 5, 6, 7], LEAK = [4, 5, 6];
  var K = window.PlugKit({ near: NEAR, surface: SURFACE, leak: LEAK, allowStack: true });

  function scurvy(api) { return api.G.mode === 'scurvy'; }

  return {
    id: 1,
    place: 'หลอดเลือดฝอยผิวหนัง',
    shear: 'แรงเฉือนต่ำ',
    learn: 'ยึด collagen ตรง ๆ ด้วย GPVI และ α2β1 และบทบาทของการหดหลอดเลือด',
    cols: 11, rows: 5, ap: 3, maxB: 18, maxT: 8, holdTurns: 2,
    art: 'stage1',
    // line the vessel wall in the picture up with the wall row of the board
    artRect: function (W, H) {
      var h = H * 1.42, w = h * 16 / 9;
      return { x: (W - w) / 2, y: -H * 0.40, w: w, h: h };
    },
    speed: { 1: 1, 2: 1, 3: 1 },
    flowTint: 0xFFC6A0, flowBase: 0.04,
    mission: 'ปิดแผล 3 ช่องของหลอดเลือดฝอยด้วยก้อนเกล็ดเลือดที่เชื่อมแน่น และให้ก้อนอยู่ได้ 1 เทิร์น',
    boardLabel: 'ภาพตัดตามยาวของหลอดเลือดฝอย ผนังบนและล่าง กระแสไหลช้าจากซ้ายไปขวา',
    holdNote: 'แผลปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว',
    lostHoldNote: 'ก้อนอุดเปิดออกอีกครั้ง',
    modes: [
      { id: 'normal', label: 'ปกติ', desc: 'โหมดปกติ: collagen สมบูรณ์ ผนังหลอดเลือดแข็งแรงตามปกติ' },
      { id: 'scurvy', label: 'ผู้ป่วยขาดวิตามินซี (scurvy)', desc: 'โหมด scurvy: collagen ขาด hydroxylation ผนังเปราะ เลือดซึมเพิ่มทุกเทิร์น และยึดเกาะได้ช้ากว่าปกติ' }
    ],
    modeLabel: function (m) { return m === 'scurvy' ? 'ผู้ป่วยขาดวิตามินซี' : 'ผู้ป่วยปกติ'; },

    terrain: function (c, r, G) {
      if (r === WALL) {
        if (LEAK.indexOf(c) >= 0) return 'leak';
        if (SURFACE.indexOf(c) >= 0) return 'collagen';
        return 'wall';
      }
      if (r === 4) return 'wall';
      return 'lumen';
    },
    anchored: function (G) {
      var p = G.ents.filter(function (e) { return e.kind === 'player'; })[0];
      return p && p.state !== 'resting';
    },
    intro: {
      lead: 'มีดบาดผิวหนังตื้น ๆ หลอดเลือดฝอยขาด เลือดซึมออกช้า ๆ ที่นี่เลือดไหลช้า แรงเฉือนต่ำ เกล็ดเลือดจึงจับ collagen ได้โดยตรงไม่ต้องรอ vWF และกล้ามเนื้อเรียบของหลอดเลือดยังหดตัวช่วยลดเลือดออกได้',
      steps: [
        'เดินขึ้นไปที่แถวชิดผนังบน ใต้ช่อง collagen ที่รอยมีดบาดเปิดไว้',
        '<b>ยึด collagen</b> ด้วย GPVI และ α2β1 ที่แรงเฉือนต่ำยึดได้ทันทีโดยไม่ต้องจับ vWF ก่อน',
        '<b>Activate</b> แล้วปล่อย <b>serotonin และ TXA₂</b> ให้หลอดเลือดหดตัว เลือดออกลดลงทันที',
        'ปล่อย <b>ADP</b> เรียกเกล็ดเลือดที่ลอยผ่านมาปิดแผลช่องที่เหลือ แล้วปล่อย <b>α-granule</b> ให้ fibrinogen เชื่อมก้อน',
        'ชนะเมื่อแผลทั้ง 3 ช่องปิดด้วยก้อนที่เชื่อมแล้ว และอยู่ได้ 1 เทิร์น'
      ],
      note: 'ด่านนี้เป็นด่านแรก กฎจึงผ่อนกว่าด่านอื่น ลองสังเกตว่าการยึด collagen ที่นี่ง่ายกว่าในด่าน 2 ซึ่งแรงเฉือนสูง'
    },

    scene: function (api, g, u) {
      // the dermis the capillary runs through, and the cut that opened it
      var band = u.cy(0, 0) + u.HH * 0.5;
      var derm = u.el('g', { opacity: '0.5' }, g);
      for (var i = 0; i < 30; i++) {
        var x = 6 + i * (u.W / 30), y = 4 + (i % 3) * 9;
        u.el('path', {
          d: 'M' + x + ' ' + y + ' q 9 5 18 0', fill: 'none',
          stroke: '#E6B49A', 'stroke-width': 1.3, opacity: 0.5
        }, derm);
      }
      var cx0 = u.cx(LEAK[0]) - 12, cx1 = u.cx(LEAK[LEAK.length - 1]) + 12;
      var cut = u.el('g', {}, g);
      u.el('path', {
        d: 'M' + cx0 + ' -2 L' + (cx0 + 16) + ' ' + band + ' L' + (cx1 - 16) + ' ' + band + ' L' + cx1 + ' -2 Z',
        fill: '#140508', opacity: 0.85
      }, cut);
      u.el('path', {
        d: 'M' + (cx0 + 7) + ' 0 L' + (cx0 + 21) + ' ' + band, fill: 'none',
        stroke: '#E8763A', 'stroke-width': 2.2, opacity: 0.75
      }, cut);
      u.el('path', {
        d: 'M' + (cx1 - 7) + ' 0 L' + (cx1 - 21) + ' ' + band, fill: 'none',
        stroke: '#E8763A', 'stroke-width': 2.2, opacity: 0.75
      }, cut);
    },
    setup: function (api) {
      var G = api.G;
      G.data = { dense: 3, alpha: 2, vaso: 0, vasoTurns: 0, alphaTurns: 0, surfaceNow: 0, stackedNow: 0 };
      G.stats = { recruited: 0, stacked: 0, adhereTurn: null, vaso: 0, adp: 0, alpha: 0 };
      api.add('player', 1, 2, { state: 'resting', face: 1 });
      [[0, 1], [3, 1], [8, 1], [9, 2]].forEach(function (p) { api.add('plt', p[0], p[1], { state: 'flow' }); });
      [[2, 2], [5, 3], [7, 2], [10, 3]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      api.log('ผิวหนังถูกมีดบาด หลอดเลือดฝอยขาด collagen ใต้ผนังถูกเผย 5 ช่อง เลือดเริ่มซึม', '');
      if (G.mode === 'scurvy') api.log('ผู้ป่วยขาดวิตามินซี collagen ไม่ถูก hydroxylate ผนังหลอดเลือดเปราะ เลือดซึมมากกว่าปกติ', 'bad');
    },

    ladder: [
      { t: 'Resting', d: 'ลอยตามกระแสที่ไหลช้า' },
      { t: 'Adhered', d: 'GPVI และ α2β1 กับ collagen' },
      { t: 'Activated', d: 'pseudopod ปล่อยแกรนูล' }
    ],
    ladderIndex: function (api) { return ['resting', 'adhered', 'activated'].indexOf(api.P().state); },
    stateName: function (s) { return { resting: 'Resting', adhered: 'Adhered', activated: 'Activated' }[s] || s; },
    warn: function (api) {
      return scurvy(api) ? 'ผนังเปราะจาก collagen ที่ผิดปกติ: Bleeding +1 ทุกเทิร์นเพิ่มจากแผลที่ยังเปิด' : '';
    },
    tileLabel: function (api, k, c) {
      if (k === 'collagen') return 'collagen';
      if (k === 'leak') return K.sealed(api, c) ? 'ปิด ✓' : 'แผล';
      return '';
    },
    cellInfo: function (api, k, c, r) {
      if (k === 'wall') return 'endothelium ปกติของหลอดเลือดฝอย ผนังบางชั้นเดียว';
      if (r === 0) return 'ผนังด้านที่ถูกมีดบาด';
      if (k === 'collagen') return 'collagen ใต้ผนังที่ถูกเผย ที่แรงเฉือนต่ำ GPVI และ α2β1 จับได้โดยตรง';
      if (k === 'leak') return K.sealed(api, c) ? 'แผลที่ปิดแล้ว' : 'แผล: เลือดซึมออก 1 หน่วยทุกเทิร์น';
      return 'ช่องหลอดเลือดฝอย กระแสพาไป 1 ช่องต่อเทิร์น เลือดไหลช้าทั้งหลอด';
    },
    balanceNote: function (api) {
      var G = api.G, open = K.openLeaks(api);
      if (G.held) return 'แผลปิดครบแล้ว รออีก 1 เทิร์นให้ก้อนอยู่ตัว';
      var add = Math.max(0, open - G.data.vasoTurns ? open - (G.data.vasoTurns > 0 ? 1 : 0) : open) + (scurvy(api) ? 1 : 0);
      return 'แผลเปิด ' + open + ' ช่อง: Bleeding +' + Math.max(0, add) + ' ตอนจบเทิร์น' +
        (G.data.vasoTurns > 0 ? ' (หลอดเลือดกำลังหดตัว ลดไป 1)' : '');
    },
    panels: function (api) {
      var G = api.G;
      return [{
        h: 'คลังแกรนูล',
        html: '<div class="kv"><span class="l">dense granule (ADP · serotonin)</span><b>' + G.data.dense + ' / 3</b>' +
          '<span class="l">α-granule (fibrinogen)</span><b>' + G.data.alpha + ' / 2</b>' +
          '<span class="l">หลอดเลือดหดตัว</span><b>' + (G.data.vasoTurns > 0 ? G.data.vasoTurns + ' เทิร์น' : 'ยังไม่หด') + '</b>' +
          '<span class="l">เกล็ดเลือดในก้อนอุด</span><b>' + K.members(api).length + '</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { sprite: 'pltSprite', text: 'เกล็ดเลือดอื่น' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดง' },
      { color: '#6B3038', text: 'ผนังหลอดเลือดฝอย' },
      { color: '#C19C68', text: 'collagen ที่ถูกเผย' },
      { color: '#C2501A', text: 'แผลที่ยังซึม' }
    ],

    actions: [
      {
        id: 'adhere', t: 'ยึด collagen', cost: 1, sub: 'GPVI · α2β1',
        check: function (api) {
          var p = api.P();
          if (p.state !== 'resting') return 'ยึดแล้ว';
          if (!K.aboveSurface(p)) return 'ต้องชิดช่อง collagen';
          if (scurvy(api) && api.G.ap < 2) return 'collagen ผิดปกติ ต้อง 2 AP';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          if (scurvy(api)) {
            G.ap -= 1;
            api.log('collagen ที่ขาด hydroxyproline จับ GPVI ได้ไม่ดี ต้องใช้เวลามากกว่าปกติจึงยึดติด', 'bad');
          }
          p.state = 'adhered';
          G.stats.adhereTurn = G.turn;
          api.log('ยึด collagen ด้วย GPVI และ α2β1 ได้ทันที ที่แรงเฉือนต่ำไม่ต้องรอ vWF มาชะลอเซลล์ก่อน', 'good');
        }
      },
      {
        id: 'activate', t: 'Activate', cost: 1, sub: 'เปลี่ยนรูปร่าง',
        check: function (api) {
          var p = api.P();
          if (p.state === 'activated') return 'ทำแล้ว';
          if (p.state !== 'adhered') return 'ต้องยึดก่อน';
          return '';
        },
        run: function (api) {
          api.P().state = 'activated';
          api.log('GPVI ส่งสัญญาณผ่าน FcRγ และ Syk ทำให้เปลี่ยนรูปร่าง แตก pseudopod และพร้อมปล่อยแกรนูล', 'good');
        }
      },
      {
        id: 'vaso', t: 'หดหลอดเลือด', cost: 1, sub: function (api) { return 'serotonin · dense ' + api.G.data.dense; },
        check: function (api) {
          if (api.P().state !== 'activated') return 'ต้อง Activated';
          if (api.G.data.vasoTurns > 0) return 'กำลังหดอยู่';
          if (api.G.data.dense < 1) return 'dense หมด';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.dense -= 1;
          G.data.vasoTurns = 3; G.stats.vaso += 1;
          api.log('ปล่อย serotonin จาก dense granule และสร้าง TXA₂ กล้ามเนื้อเรียบของหลอดเลือดหดตัว เลือดออกลดลง 1 ต่อเทิร์น 3 เทิร์น', 'good');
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
          G.fields.push({ type: 'adp', c: p.c, r: p.r, radius: 3, left: 2 });
          api.log('ปล่อย ADP เรียกเกล็ดเลือดที่ลอยผ่านในรัศมี 3 ช่องให้มาเกาะผิวแผล ทำงาน 2 เทิร์น', '')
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
          api.log('ปล่อย α-granule fibrinogen เชื่อมเกล็ดเลือดข้างเคียงผ่าน αIIbβ3 ก้อนอุดจึงปิดแผลได้จริง', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G;
      G.data.surfaceNow = 0; G.data.stackedNow = 0;
      G.ents.forEach(function (e) { K.capture(api, e); });
    },
    onDriftStep: function (api, e) { return K.capture(api, e); },
    spawn: function (api) {
      if (!api.at(0, 1) && api.rnd() < 0.6) api.add('plt', 0, 1, { state: 'flow' });
      if (!api.at(0, 2) && api.rnd() < 0.5) api.add('plt', 0, 2, { state: 'flow' });
      if (!api.at(0, 3) && api.rnd() < 0.6) api.add('rbc', 0, 3, {});
    },
    afterDrift: function (api) {
      var G = api.G;
      if (G.data.alphaTurns > 0) { K.stabilize(api); G.data.alphaTurns -= 1; }
      if (G.data.surfaceNow) api.log('ADP เรียกเกล็ดเลือดมาเกาะผิวแผลได้ ' + G.data.surfaceNow + ' เซลล์', 'good');
      if (G.data.stackedNow) api.log('ผิวแผลเต็มแล้ว เกล็ดเลือดที่เรียกเพิ่มซ้อนเข้าไปในหลอดเลือด Thrombosis +' + G.data.stackedNow, 'bad');
      G.fields.forEach(function (f) { f.left -= 1; });
      G.fields = G.fields.filter(function (f) { return f.left > 0; });
      var open = K.openLeaks(api);
      var cut = G.data.vasoTurns > 0 ? 1 : 0;
      if (G.data.vasoTurns > 0) G.data.vasoTurns -= 1;
      var add = Math.max(0, open - cut) + (scurvy(api) ? 1 : 0);
      G.bleed += add;
      if (add) {
        api.log('แผลเปิด ' + open + ' ช่อง' + (cut ? ' หลอดเลือดหดตัวช่วยลด 1' : '') +
          (scurvy(api) ? ' ผนังเปราะเพิ่มอีก 1' : '') + ' Bleeding +' + add, '');
      }
    },
    win: function (api) { return K.openLeaks(api) === 0; },
    endLog: function (res) {
      return res === 'win' ? 'ก้อนอุดเกล็ดเลือดปิดแผลหลอดเลือดฝอยได้ ผ่านด่าน 1'
        : res === 'bleeding' ? 'เลือดซึมไม่หยุด แผลยังไม่ปิด' : 'ก้อนอุดโตเกินจนหลอดเลือดฝอยตัน';
    },
    coach: function (api) {
      var G = api.G, p = api.P();
      if (G.held) return 'แผลปิดครบแล้ว กดจบเทิร์นเพื่อดูว่าก้อนอยู่ตัว';
      if (p.state === 'resting') {
        if (K.aboveSurface(p)) return 'อยู่ชิด collagen แล้ว กด ยึด collagen ได้เลย ที่แรงเฉือนต่ำไม่ต้องรอ vWF';
        return 'เดินขึ้นไปแถวชิดผนังบน แล้วเลื่อนไปอยู่ใต้ช่อง collagen ตรงรอยบาด';
      }
      if (p.state === 'adhered') return 'ยึดติดแล้ว กด Activate เพื่อเปลี่ยนรูปร่างและเปิดคลังแกรนูล';
      if (G.data.vasoTurns === 0 && G.stats.vaso === 0) return 'ลองหดหลอดเลือดก่อน เป็นกลไกแรกสุดที่ร่างกายใช้ลดเลือดออกในหลอดเลือดฝอย';
      if (K.freeSurface(api) > 0 && !G.fields.length) return 'ปล่อย ADP เรียกเกล็ดเลือดที่ลอยผ่านมาปิดช่องแผลที่เหลือ';
      if (K.members(api).some(function (e) { return !e.stable; }) && G.data.alpha > 0) return 'มีเกล็ดเลือดเกาะแล้วแต่ยังไม่เชื่อม ปล่อย α ให้ fibrinogen เชื่อมก้อน';
      return 'รอให้เกล็ดเลือดที่ถูกเรียกมาถึง แล้วเชื่อมก้อนให้ครบทั้ง 3 ช่อง';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'ห้ามเลือดหลอดเลือดฝอยได้' : res === 'bleeding' ? 'เลือดซึมจนแถบเต็ม' : 'หลอดเลือดฝอยอุดตัน';
      },
      lesson: function (res, api) {
        if (res === 'win') {
          return api.G.mode === 'scurvy'
            ? 'แม้ collagen จะผิดปกติก็ยังปิดแผลได้ แต่ใช้เวลานานกว่าและเสียเลือดมากกว่า ภาพนี้ตรงกับผู้ป่วย scurvy ที่มีจุดเลือดออกรอบรูขุมขนและเหงือกบวมเลือดออก การรักษาคือให้วิตามินซี ไม่ใช่ให้เกล็ดเลือด'
            : 'ที่แรงเฉือนต่ำ GPVI และ α2β1 จับ collagen ได้โดยตรง เมื่อรวมกับการหดหลอดเลือดและก้อนอุดที่เชื่อมด้วย fibrinogen เลือดจึงหยุด';
        }
        return res === 'bleeding'
          ? 'เลือดซึมนานเกินไป ลองยึด collagen ให้เร็วขึ้น ใช้การหดหลอดเลือดตั้งแต่ต้น และเรียกเกล็ดเลือดมาปิดช่องที่เหลือ'
          : 'เรียกเกล็ดเลือดมามากเกินกว่าที่แผลเล็ก ๆ ต้องการ ก้อนจึงซ้อนจนอุดหลอดเลือดฝอย';
      },
      stats: function (api) {
        var G = api.G, s = G.stats;
        return [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 18'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 8'],
          ['ยึด collagen', s.adhereTurn ? 'เทิร์น ' + s.adhereTurn : 'ไม่ได้ยึด'],
          ['หดหลอดเลือด', s.vaso + ' ครั้ง'],
          ['เรียกเกล็ดเลือดมาช่วย', s.recruited + ' เซลล์'],
          ['ซ้อนเกินผิวแผล', s.stacked + ' เซลล์'],
          ['ปล่อย ADP / α', s.adp + ' / ' + s.alpha + ' ครั้ง']
        ];
      },
      map: [
        ['ที่นี่ยึด collagen ได้ทันที ต่างจากด่าน 2', 'ที่ shear rate ต่ำ (หลอดเลือดฝอยราว 100–500 s⁻¹) GPVI และ α2β1 จับ collagen ได้เองโดยไม่ต้องอาศัย vWF มาชะลอเซลล์ก่อน'],
        ['หดหลอดเลือดแล้วเลือดออกลดลงทันที', 'vasoconstriction เป็นกลไกแรกของ hemostasis มาจาก myogenic reflex ร่วมกับ serotonin และ TXA₂ จากเกล็ดเลือด และ endothelin จาก endothelium'],
        ['ก้อนอุดต้องเชื่อมด้วย fibrinogen', 'αIIbβ3 ที่ถูกกระตุ้นจับ fibrinogen เป็นสะพานระหว่างเกล็ดเลือด จึงกลายเป็นก้อนอุดที่ทนแรงดัน'],
        ['โหมด scurvy: ผนังเปราะ เลือดซึมเพิ่ม', 'วิตามินซีเป็น cofactor ของ prolyl และ lysyl hydroxylase การขาดทำให้ collagen triple helix ไม่เสถียร ผนังหลอดเลือดและเนื้อเยื่อรอบข้างจึงเปราะ'],
        ['เลือดออกที่นี่เป็นแบบซึมช้า', 'ความผิดปกติของ primary hemostasis ทำให้เลือดออกทันทีหลังบาดเจ็บแบบซึมจากผิวหนังและเยื่อบุ ต่างจากความผิดปกติของ coagulation factor ที่เลือดออกช้าและลึก']
      ],
      clinic: function () {
        return '<ul><li><b>Scurvy:</b> จุดเลือดออกรอบรูขุมขน ขนม้วนงอ เหงือกบวมเลือดออก ปวดข้อจากเลือดออกใต้เยื่อหุ้มกระดูก ตรวจพบ platelet count และ coagulation ปกติ รักษาด้วยวิตามินซี</li>' +
          '<li><b>แยกจากภาวะเกล็ดเลือดต่ำ:</b> petechiae จาก ITP จะมี platelet count ต่ำชัดเจน ส่วน scurvy และ vasculitis มีเกล็ดเลือดปกติ</li>' +
          '<li><b>Bleeding time และ PFA-100:</b> ประเมิน primary hemostasis แต่ปัจจุบันใช้น้อยลงเพราะความไวต่ำ ส่วนใหญ่ใช้ประวัติเลือดออกร่วมกับการตรวจเฉพาะ</li></ul>';
      },
      quiz: [
        {
          stem: 'ในหลอดเลือดฝอยที่ shear rate ต่ำ receptor คู่ใดเพียงพอให้เกล็ดเลือดยึดผิวแผลได้โดยไม่ต้องอาศัย vWF',
          opts: ['GPVI และ α2β1 กับ collagen', 'GPIbα กับ vWF', 'αIIbβ3 กับ fibrinogen', 'PAR1 กับ thrombin'], ans: 0,
          why: 'ที่แรงเฉือนต่ำ เวลาที่เซลล์สัมผัสผิวนานพอให้ GPVI และ α2β1 จับ collagen ได้โดยตรง ส่วน GPIbα–vWF จำเป็นเมื่อ shear สูงเพราะต้องการพันธะที่เกิดเร็วมาก αIIbβ3–fibrinogen เป็นขั้น aggregation และ PAR1–thrombin เป็นขั้น amplification'
        },
        {
          stem: 'กลไกใดเป็นกลไกแรกสุดที่ลดเลือดออกทันทีหลังหลอดเลือดฝอยฉีกขาด',
          opts: ['การหดตัวของหลอดเลือด', 'การสร้าง fibrin', 'การกระตุ้น protein C', 'การสลายลิ่มเลือด'], ans: 0,
          why: 'vasoconstriction เกิดทันทีจาก myogenic reflex และสารจากเกล็ดเลือดอย่าง serotonin กับ TXA₂ ตามด้วยก้อนอุดเกล็ดเลือด แล้วจึงเป็น fibrin ส่วน protein C และ fibrinolysis เป็นระบบจำกัดและสลายลิ่ม ไม่ใช่กลไกห้ามเลือด'
        },
        {
          stem: 'ชายอายุ 46 ปี กินแต่อาหารแปรรูป มีจุดเลือดออกรอบรูขุมขน เหงือกบวมเลือดออก platelet count PT และ aPTT ปกติทั้งหมด ข้อใดน่าจะเป็นสาเหตุ',
          opts: ['ขาดวิตามินซี', 'Immune thrombocytopenia', 'Hemophilia A', 'von Willebrand disease'], ans: 0,
          why: 'ภาพจุดเลือดออกรอบรูขุมขนร่วมกับเหงือกอักเสบเลือดออก และการตรวจการแข็งตัวปกติทั้งหมด เข้าได้กับ scurvy ซึ่งความผิดปกติอยู่ที่ collagen ของผนังหลอดเลือด ไม่ใช่ที่เกล็ดเลือดหรือ coagulation factor'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · อ้างอิงหลัก: Williams Hematology ฉบับที่ 10 บท platelet adhesion; Hoffman Hematology ฉบับที่ 8 บท vascular function in hemostasis'
    }
  };
})();
