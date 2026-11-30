/* ด่าน 5 — หลอดเลือดดำในข้อเข่า (แรงเฉือนต่ำ): secondary hemostasis ตาม cell-based model
   โหมดผู้ป่วย Hemophilia A: ไม่มี FVIII จึงประกอบ tenase ไม่ได้ */
window.STAGES[5] = (function () {
  var NEAR = 5, WALL = 6, TF = [4, 5], WOUND = [6, 7, 8];
  function hem(api) { return api.G.mode === 'hemA'; }
  function onPlug(p) { return p.r === NEAR && WOUND.indexOf(p.c) >= 0; }
  function byTF(api, p) {
    return api.neighbors(p.c, p.r).some(function (n) { return api.kind(n[0], n[1]) === 'tf'; });
  }

  return {
    id: 5,
    place: 'หลอดเลือดดำในข้อเข่า',
    shear: 'แรงเฉือนต่ำ',
    learn: 'cell-based model: initiation, amplification, propagation จนได้ fibrin',
    cols: 12, rows: 7, ap: 3, maxB: 22, maxT: 10, holdTurns: 2,
    speed: { 1: 1, 2: 1, 3: 2, 4: 1, 5: 1 },
    flowTint: 0xE88C94, flowBase: 0.042,
    art: 'stage5',
    artRect: function (W, H) { var h = H * 1.15, w = h * 16 / 9; return { x: (W - w) / 2, y: H * 0.851 - h * 0.75, w: w, h: h }; },
    mission: 'ก้อนอุดเกล็ดเลือดปิดแผลไว้แล้วแต่ยังซึม ต้องสร้าง fibrin คลุมแผลทั้ง 3 ช่อง เชื่อมไขว้ด้วย FXIIIa แล้วปิดระบบให้ทัน',
    boardLabel: 'ภาพตัดของหลอดเลือดดำ ผนังล่างมีเซลล์ที่มี tissue factor และช่องแผลที่มีก้อนอุดเกล็ดเลือด',
    holdNote: 'ลิ่มเชื่อมไขว้แล้วและหยุดสร้าง thrombin รอดูอีก 1 เทิร์นว่าลิ่มอยู่ตัว',
    phases: function (api) {
      var G = api.G;
      if (!G.data.trace) return 'Initiation';
      if (api.P().state !== 'procoagulant') return 'Amplification';
      if (!G.data.cross) return 'Propagation';
      return 'Stabilization';
    },
    modes: [
      { id: 'normal', label: 'ปกติ', desc: 'โหมดปกติ: ปัจจัยครบ เล่นเพื่อเรียนลำดับของ cell-based model' },
      { id: 'hemA', label: 'Hemophilia A (FVIII <1%)', desc: 'โหมด Hemophilia A: ขั้น amplification จะไม่ได้ FVIIIa จึงประกอบ tenase ไม่ได้ จนกว่าจะให้ FVIII concentrate' }
    ],
    modeLabel: function (m) { return m === 'hemA' ? 'ผู้ป่วย Hemophilia A' : 'ผู้ป่วยปกติ'; },

    terrain: function (c, r) {
      if (r === 0) return 'wall';
      if (r === WALL) {
        if (TF.indexOf(c) >= 0) return 'tf';
        if (WOUND.indexOf(c) >= 0) return 'wound';
        return 'wall';
      }
      return 'lumen';
    },
    anchored: function (G) {
      var p = G.ents.filter(function (e) { return e.kind === 'player'; })[0];
      return p && p.state !== 'resting';
    },
    intro: {
      lead: 'ก้อนอุดเกล็ดเลือดปิดแผลไว้ได้แล้ว แต่ในหลอดเลือดดำที่เลือดไหลช้า ก้อนอุดอย่างเดียวยังซึม ต้องมีตาข่าย fibrin มาคลุมและเชื่อมไขว้ ด่านนี้น้องเกล็ดน้อยไม่ได้เป็นผู้ยึดเกาะอีกต่อไป แต่เป็น <b>ลานประกอบ</b> ให้ coagulation factor มาทำงานบนผิวเซลล์',
      steps: [
        '<b>Initiation</b> ที่เซลล์ใต้ผนังซึ่งมี tissue factor: ไปยืนชิดช่องสีม่วง แล้วกด TF–FVIIa ได้ thrombin ปริมาณน้อย',
        '<b>Amplification</b> บนตัวเรา: เข้าร่วมก้อนอุดเหนือช่องแผล แล้วรับสัญญาณ thrombin เพื่อปล่อย FVa แยก FVIII ออกจาก vWF และกระตุ้น FXI',
        '<b>Propagation</b>: พลิกผิวให้เผย phosphatidylserine แล้วประกอบ tenase (FVIIIa–FIXa) และ prothrombinase (FVa–FXa) ทั้งสองต้องใช้ Ca²⁺',
        '<b>Fibrin</b>: thrombin burst เปลี่ยน fibrinogen เป็น fibrin คลุมแผลทีละช่อง แล้วกด FXIIIa เชื่อมไขว้',
        '<b>ปิดระบบ</b>: สลาย complex ให้ TFPI, antithrombin และ protein C หยุดการสร้าง thrombin'
      ]
    },

    setup: function (api) {
      var G = api.G;
      G.data = {
        ca: 3, trace: false, thrombin: 0, fva: false, fviiia: false, fixa: false, fxa: false,
        tenase: false, pro: false, fibrin: 0, fibrinAge: 0, cross: false, shut: false
      };
      G.stats = { tf: null, join: null, amp: null, ps: null, tenase: null, pro: null, fibrinDone: null, cross: null, shut: null, bursts: 0, extend: 0, lysed: 0, treat: 0 };
      api.add('player', 2, 4, { state: 'resting', face: 1 });
      api.add('plt', 6, NEAR, { state: 'plug', stable: true });
      api.add('plt', 8, NEAR, { state: 'plug', stable: true });
      [[2, 2], [4, 2], [9, 2], [3, 4], [10, 4], [7, 1], [11, 3]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      api.log('หลอดเลือดดำในข้อเข่าฉีกขาด ก้อนอุดเกล็ดเลือดปิดแผลไว้แล้วแต่ยังซึม เลือดไหลช้า จึงเป็นที่ของลิ่มเลือดแดงที่มี fibrin และเม็ดเลือดแดงเป็นหลัก', '');
      if (G.mode === 'hemA') api.log('โหมดผู้ป่วย Hemophilia A: FVIII ในพลาสมาต่ำกว่า 1% ขั้น amplification จะไม่ได้ FVIIIa', 'bad');
    },

    ladder: [
      { t: 'Resting', d: 'ลอยตามกระแสที่ไหลช้า' },
      { t: 'อยู่ในก้อนอุด', d: 'เป็นผิวให้ factor มาเกาะ' },
      { t: 'Activated', d: 'thrombin ผ่าน PAR1 และ PAR4' },
      { t: 'Procoagulant', d: 'เผย phosphatidylserine' }
    ],
    ladderIndex: function (api) { return ['resting', 'adhered', 'activated', 'procoagulant'].indexOf(api.P().state); },
    stateName: function (s) {
      return { resting: 'Resting', adhered: 'อยู่ในก้อนอุด', activated: 'Activated ด้วย thrombin', procoagulant: 'Procoagulant (ผิว PS)' }[s] || s;
    },
    warn: function (api) {
      var G = api.G;
      if (!G.data.trace && api.P().state !== 'resting') return 'ยังไม่มี thrombin จาก initiation ต้องไปเริ่มที่เซลล์ TF ก่อน';
      if (G.data.ca === 0 && !G.data.pro) return 'Ca²⁺ ถูกยึดไว้หมด ประกอบ complex เพิ่มไม่ได้ (เลือดในหลอดที่มี citrate จึงไม่แข็งตัว)';
      return '';
    },
    badges: function (api) {
      var out = [];
      if (api.G.data.tenase) out.push({ text: 'tenase', color: '#F2B84B' });
      if (api.G.data.pro) out.push({ text: 'IIa', color: '#9FF0C8' });
      return out;
    },
    tileLabel: function (api, k, c) {
      if (k === 'tf') return 'TF';
      if (k === 'wound') {
        var i = WOUND.indexOf(c);
        return i < api.G.data.fibrin ? (api.G.data.cross ? 'ไขว้ ✓' : 'fibrin') : 'แผล';
      }
      return '';
    },
    fx: function (api, layer, u) {
      var G = api.G;
      for (var i = 0; i < G.data.fibrin; i++) {
        var c = WOUND[i], x = u.cx(c), y = u.cy(c, WALL);
        var g = u.el('g', {}, layer);
        for (var j = -1; j <= 1; j++) {
          u.el('line', {
            x1: x - 14, y1: y + j * 6 - 8, x2: x + 14, y2: y + j * 6 - 8,
            stroke: 'url(#fibrinG)', 'stroke-width': G.data.cross ? 2.6 : 1.8, 'stroke-linecap': 'round',
            opacity: G.data.cross ? 0.95 : 0.7
          }, g);
        }
        if (G.data.cross) {
          u.el('line', { x1: x - 6, y1: y - 16, x2: x - 6, y2: y - 2, stroke: '#9FF0C8', 'stroke-width': 2 }, g);
          u.el('line', { x1: x + 6, y1: y - 16, x2: x + 6, y2: y - 2, stroke: '#9FF0C8', 'stroke-width': 2 }, g);
        }
      }
    },
    cellInfo: function (api, k, c, r) {
      var G = api.G, i = WOUND.indexOf(c), covered = i >= 0 && i < G.data.fibrin;
      if (k === 'wall') return 'endothelium ปกติ มี thrombomodulin, heparan sulfate และ TFPI จึงเป็นผิวต้านการแข็งตัว';
      if (k === 'tf') return 'เซลล์ใต้ผนัง (fibroblast และ smooth muscle) ที่มี tissue factor อยู่ประจำ เป็นจุดเริ่ม initiation เมื่อผนังฉีกขาด';
      if (k === 'wound') {
        return covered
          ? (G.data.cross ? 'แผลที่คลุมด้วย fibrin ซึ่งเชื่อมไขว้แล้ว' : 'แผลที่คลุมด้วย fibrin แต่ยังไม่เชื่อมไขว้ ถูก plasmin ย่อยได้')
          : 'แผลที่มีแต่ก้อนอุดเกล็ดเลือด ยังซึม เพราะยังไม่มีตาข่าย fibrin';
      }
      return 'ช่องหลอดเลือดดำ แรงเฉือนต่ำ กระแสพาไป ' + api.stage.speed[r] + ' ช่องต่อเทิร์น เลือดคั่งช้าเป็นปัจจัยหนึ่งของ Virchow triad';
    },
    balanceNote: function (api) {
      var G = api.G, open = 3 - G.data.fibrin;
      if (G.held) return 'ลิ่มเชื่อมไขว้แล้ว รออีก 1 เทิร์นให้ลิ่มอยู่ตัว';
      var s = 'แผลที่ยังไม่มี fibrin ' + Math.max(0, open) + ' ช่อง: Bleeding +' + (open > 0 ? Math.max(1, open - 1) : 0) + ' ตอนจบเทิร์น';
      if (G.data.pro && G.data.fibrin >= 3) s += ' · ยังสร้าง thrombin ต่อ: Thrombosis +2';
      return s;
    },
    panels: function (api) {
      var G = api.G, d = G.data;
      function yn(v, label) { return v ? '<b class="yes">✓ ' + label + '</b>' : '<b class="no">✕ ' + label + '</b>'; }
      return [{
        h: 'ปัจจัยการแข็งตัวบนผิวเซลล์',
        html: '<div class="kv"><span class="l">Ca²⁺ อิสระ</span><b>' + d.ca + ' / 3</b>' +
          '<span class="l">thrombin (IIa)</span><b>' + d.thrombin + '</b>' +
          '<span class="l">FVa</span>' + yn(d.fva, d.fva ? 'พร้อม' : 'ยังไม่มี') +
          '<span class="l">FVIIIa</span>' + yn(d.fviiia, d.fviiia ? 'พร้อม' : (hem(api) ? 'ขาด' : 'ยังไม่มี')) +
          '<span class="l">FIXa</span>' + yn(d.fixa, d.fixa ? 'พร้อม' : 'ยังไม่มี') +
          '<span class="l">FXa</span>' + yn(d.fxa, d.fxa ? 'พร้อม' : 'ยังไม่มี') +
          '<span class="l">tenase</span>' + yn(d.tenase, d.tenase ? 'ประกอบแล้ว' : 'ยังไม่ประกอบ') +
          '<span class="l">prothrombinase</span>' + yn(d.pro, d.pro ? 'ประกอบแล้ว' : 'ยังไม่ประกอบ') +
          '<span class="l">fibrin คลุมแผล</span><b>' + d.fibrin + ' / 3' + (d.cross ? ' เชื่อมไขว้' : '') + '</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { sprite: 'pltSprite', text: 'เกล็ดเลือดในก้อนอุดจากด่านก่อน' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดงที่ถูกจับในลิ่ม' },
      { color: '#6B3038', text: 'endothelium ปกติ มี thrombomodulin' },
      { color: '#5A4A86', text: 'เซลล์ใต้ผนังที่มี tissue factor' },
      { color: '#C2501A', text: 'แผลที่ยังซึม ไม่มี fibrin' },
      { color: '#9FC4E8', text: 'fibrin คลุมแล้ว (เขียวมิ้นต์ = เชื่อมไขว้)' }
    ],

    actions: [
      {
        id: 'tf', t: 'TF–FVIIa', cost: 1, sub: 'initiation',
        check: function (api) {
          if (api.G.data.trace) return 'เริ่มแล้ว';
          if (!byTF(api, api.P())) return 'ต้องชิดเซลล์ TF';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.trace = true; G.data.thrombin = 1; G.data.fixa = true; G.stats.tf = G.turn;
          api.log('TF บนเซลล์ใต้ผนังจับ FVIIa ในพลาสมา เปลี่ยน FX เป็น FXa และ FIX เป็น FIXa ได้ thrombin ปริมาณน้อยบนผิวเซลล์นั้น TFPI จะปิดขั้นนี้อย่างรวดเร็ว จึงยังไม่พอทำให้เกิดลิ่ม', 'good');
        }
      },
      {
        id: 'join', t: 'เข้าร่วมก้อนอุด', cost: 1, sub: 'เหนือช่องแผล',
        check: function (api) {
          var p = api.P();
          if (p.state !== 'resting') return 'เข้าร่วมแล้ว';
          if (!onPlug(p)) return 'ต้องอยู่เหนือช่องแผล';
          return '';
        },
        run: function (api) {
          api.P().state = 'adhered';
          api.G.stats.join = api.G.turn;
          api.log('น้องเกล็ดน้อยเข้าไปอยู่ในก้อนอุดเหนือแผล พร้อมเป็นผิวให้ coagulation factor มาประกอบ', '');
        }
      },
      {
        id: 'amp', t: 'รับ thrombin', cost: 1, sub: 'amplification',
        check: function (api) {
          var p = api.P(), G = api.G;
          if (p.state === 'resting') return 'ต้องเข้าร่วมก่อน';
          if (p.state !== 'adhered') return 'ทำแล้ว';
          if (G.data.thrombin < 1) return 'ต้องมี thrombin จาก TF';
          return '';
        },
        run: function (api) {
          var G = api.G;
          api.P().state = 'activated';
          G.stats.amp = G.turn;
          G.data.fva = true; G.data.fixa = true;
          if (hem(api)) {
            api.log('thrombin ปริมาณน้อยกระตุ้นน้องเกล็ดน้อยผ่าน PAR1 และ PAR4 ปล่อย FV จาก α-granule เป็น FVa และกระตุ้น FXI เป็น FXIa ซึ่งเปลี่ยน FIX เป็น FIXa แต่ผู้ป่วยรายนี้ไม่มี FVIII ให้แยกออกจาก vWF', 'bad');
          } else {
            G.data.fviiia = true;
            api.log('thrombin ปริมาณน้อยกระตุ้นน้องเกล็ดน้อยผ่าน PAR1 และ PAR4 ปล่อย FV จาก α-granule เป็น FVa แยก FVIII ออกจาก vWF เป็น FVIIIa และกระตุ้น FXI เป็น FXIa ซึ่งเปลี่ยน FIX เป็น FIXa', 'good');
          }
        }
      },
      {
        id: 'ps', t: 'พลิกผิว PS', cost: 2, sub: 'procoagulant',
        check: function (api) {
          var p = api.P();
          if (p.state === 'procoagulant') return 'ทำแล้ว';
          if (p.state !== 'activated') return 'ต้องรับ thrombin ก่อน';
          return '';
        },
        run: function (api) {
          api.P().state = 'procoagulant';
          api.G.stats.ps = api.G.turn;
          api.log('Ca²⁺ ในเซลล์สูงขึ้น scramblase (TMEM16F) พลิก phosphatidylserine จากผิวชั้นในออกมาชั้นนอก ผิวประจุลบนี้คือลานที่ Gla domain ของ factor จะเกาะผ่าน Ca²⁺', 'good');
        }
      },
      {
        id: 'treat', t: 'ให้ FVIII', cost: 1, sub: 'factor concentrate',
        hidden: function (api) { return !hem(api); },
        check: function (api) {
          if (api.G.data.fviiia) return 'มี FVIII แล้ว';
          if (api.P().state === 'resting') return 'ต้องเข้าร่วมก่อน';
          return '';
        },
        run: function (api) {
          api.G.data.fviiia = true; api.G.stats.treat += 1;
          api.log('ให้ FVIII concentrate ทางหลอดเลือดดำ thrombin ที่มีอยู่เปลี่ยนเป็น FVIIIa ประกอบ tenase ได้แล้ว', 'good');
        }
      },
      {
        id: 'tenase', t: 'ประกอบ tenase', cost: 1, sub: 'FVIIIa–FIXa',
        check: function (api) {
          var G = api.G;
          if (G.data.tenase) return 'ประกอบแล้ว';
          if (api.P().state !== 'procoagulant') return 'ต้องมีผิว PS';
          if (!G.data.fviiia) return hem(api) ? 'ไม่มี FVIII' : 'ต้องมี FVIIIa';
          if (!G.data.fixa) return 'ต้องมี FIXa';
          if (G.data.ca < 1) return 'Ca²⁺ หมด';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.ca -= 1; G.data.tenase = true; G.data.fxa = true; G.stats.tenase = G.turn;
          api.log('ประกอบ intrinsic tenase: FVIIIa จับ FIXa บนผิว PS โดยมี Ca²⁺ เป็นสะพาน เปลี่ยน FX เป็น FXa ได้เร็วกว่า FIXa เดี่ยว ๆ หลายหมื่นเท่า ขั้นนี้คือขั้นที่ขาดใน hemophilia A และ B', 'good');
        }
      },
      {
        id: 'pro', t: 'ประกอบ prothrombinase', cost: 1, sub: 'FVa–FXa',
        check: function (api) {
          var G = api.G;
          if (G.data.pro) return 'ประกอบแล้ว';
          if (api.P().state !== 'procoagulant') return 'ต้องมีผิว PS';
          if (!G.data.fva) return 'ต้องมี FVa';
          if (!G.data.fxa) return 'ต้องมี FXa จาก tenase';
          if (G.data.ca < 1) return 'Ca²⁺ หมด';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.ca -= 1; G.data.pro = true; G.stats.pro = G.turn;
          api.log('ประกอบ prothrombinase: FVa จับ FXa บนผิว PS เปลี่ยน prothrombin เป็น thrombin จำนวนมาก (thrombin burst) ตอนจบเทิร์น', 'good');
        }
      },
      {
        id: 'fxiii', t: 'FXIIIa เชื่อมไขว้', cost: 1, sub: 'cross-link',
        check: function (api) {
          var G = api.G;
          if (G.data.cross) return 'ทำแล้ว';
          if (G.data.fibrin < 3) return 'fibrin ยังไม่คลุมครบ';
          if (G.data.thrombin < 1 && G.stats.bursts < 1) return 'ต้องมี thrombin';
          return '';
        },
        run: function (api) {
          api.G.data.cross = true; api.G.stats.cross = api.G.turn;
          api.log('thrombin กระตุ้น FXIII เป็น FXIIIa เชื่อมไขว้สาย γ และ α ของ fibrin และดึง α2-antiplasmin เข้ามา ลิ่มจึงทนต่อ plasmin และทนแรงดึง', 'good');
        }
      },
      {
        id: 'shut', t: 'ปิดระบบ', cost: 1, sub: 'anticoagulant',
        check: function (api) {
          var G = api.G;
          if (!G.data.pro && !G.data.tenase) return 'ยังไม่มี complex';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.ca += (G.data.pro ? 1 : 0) + (G.data.tenase ? 1 : 0);
          G.data.pro = false; G.data.tenase = false; G.data.shut = true; G.stats.shut = G.turn;
          api.log('ปล่อยให้ระบบยับยั้งทำงาน: antithrombin จับ thrombin และ FXa, TFPI ปิด TF–FVIIa และ thrombin ที่ไหลไปถึง endothelium ปกติจับ thrombomodulin กระตุ้น protein C ซึ่งร่วมกับ protein S ตัด FVa และ FVIIIa ลิ่มจึงไม่ลามเกินบริเวณบาดเจ็บ', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G, d = G.data;
      if (d.pro) {
        d.thrombin = Math.min(10, d.thrombin + 2);
        G.stats.bursts += 1;
        if (d.fibrin < 3) {
          d.fibrin += 1; d.fibrinAge = 0;
          if (d.fibrin === 3) G.stats.fibrinDone = G.turn;
          api.log('thrombin ตัด fibrinopeptide จาก fibrinogen เกิด fibrin monomer ที่ต่อกันเป็นสาย คลุมแผลไปแล้ว ' + d.fibrin + ' จาก 3 ช่อง', 'good');
        } else {
          G.thromb += 2; G.stats.extend += 1;
          api.log('แผลถูกคลุมหมดแล้วแต่ยังสร้าง thrombin ต่อ ลิ่มลามเข้าไปในช่องหลอดเลือดดำ Thrombosis +2', 'bad');
        }
      } else if (d.thrombin > 0) {
        d.thrombin -= 1;
      }
      if (d.trace && !d.shut) d.thrombin = Math.max(d.thrombin, 1);
      if (d.thrombin >= 8) { G.thromb += 1; api.log('thrombin ในกระแสเลือดสูงเกินกว่าที่ antithrombin จะจับไหว Thrombosis +1', 'bad'); }
      if (d.fibrin > 0 && !d.cross) {
        d.fibrinAge += 1;
        if (d.fibrinAge >= 2) {
          d.fibrin -= 1; d.fibrinAge = 0; G.stats.lysed += 1;
          api.log('fibrin ที่ยังไม่ถูก FXIIIa เชื่อมไขว้ถูก plasmin ย่อยไป 1 ช่อง', 'bad');
        }
      }
    },
    spawn: function (api) {
      [1, 2, 3, 4].forEach(function (r) { if (!api.at(0, r) && api.rnd() < 0.3) api.add('rbc', 0, r, {}); });
    },
    afterDrift: function (api) {
      var G = api.G, open = 3 - G.data.fibrin;
      if (open > 0) {
        var add = Math.max(1, open - 1);   // the platelet plug slows the ooze but cannot stop it
        G.bleed += add;
        api.log('แผลที่ยังไม่มี fibrin คลุม ' + open + ' ช่อง ก้อนอุดเกล็ดเลือดชะลอไว้ได้บางส่วน เลือดยังซึม Bleeding +' + add, '');
      }
    },
    win: function (api) { return api.G.data.fibrin >= 3 && api.G.data.cross && !api.G.data.pro; },
    endLog: function (res) {
      return res === 'win' ? 'ลิ่ม fibrin ที่เชื่อมไขว้แล้วปิดแผลได้ และการสร้าง thrombin ถูกจำกัดไว้เฉพาะบริเวณบาดเจ็บ ผ่านด่าน 5'
        : res === 'bleeding' ? 'เลือดซึมรอบก้อนอุดนานเกินไป ข้อเข่าบวมจากเลือดออกในข้อ' : 'ลิ่มลามจนอุดหลอดเลือดดำ';
    },
    coach: function (api) {
      var G = api.G, d = G.data, p = api.P();
      if (G.held) return 'ลิ่มเชื่อมไขว้แล้วและปิดระบบแล้ว กดจบเทิร์นเพื่อดูว่าลิ่มอยู่ตัว';
      if (!d.trace) return byTF(api, p)
        ? 'ยืนชิดเซลล์ TF แล้ว กด TF–FVIIa เพื่อเริ่ม initiation ขั้นนี้ให้ thrombin เพียงเล็กน้อย แต่ขาดไม่ได้'
        : 'ขั้นแรกของ secondary hemostasis เกิดบนเซลล์ที่มี tissue factor ไม่ใช่บนเกล็ดเลือด เดินไปยืนชิดช่องสีม่วงก่อน';
      if (p.state === 'resting') return 'มี thrombin ปริมาณน้อยแล้ว ไปเข้าร่วมก้อนอุดเหนือช่องแผล เพื่อเป็นผิวให้ propagation เกิดขึ้น';
      if (p.state === 'adhered') return 'กด รับ thrombin เพื่อเข้าสู่ amplification จะได้ FVa, FVIIIa และ FIXa มาใช้';
      if (p.state === 'activated') return 'ยังเป็นผิวให้ factor เกาะไม่ได้ จนกว่าจะพลิก phosphatidylserine ออกมาชั้นนอก กด พลิกผิว PS';
      if (hem(api) && !d.fviiia) return 'ผู้ป่วยรายนี้ไม่มี FVIII จึงประกอบ tenase ไม่ได้ ก้อนอุดเกล็ดเลือดปกติแต่เลือดยังซึม นี่คือภาพของ hemophilia A กด ให้ FVIII เพื่อรักษา';
      if (!d.tenase) return 'ประกอบ tenase ก่อน เพราะ FXa ที่ prothrombinase ต้องใช้มาจาก tenase เป็นหลัก';
      if (!d.pro) return 'ประกอบ prothrombinase ต่อ แล้วจบเทิร์นเพื่อให้ thrombin burst สร้าง fibrin';
      if (d.fibrin < 3) return 'thrombin burst กำลังเปลี่ยน fibrinogen เป็น fibrin ทีละช่อง จบเทิร์นต่อไปจนคลุมครบ 3 ช่อง';
      if (!d.cross) return 'fibrin คลุมครบแล้ว แต่ยังละลายได้ กด FXIIIa เชื่อมไขว้ทันที';
      if (d.pro) return 'เชื่อมไขว้แล้ว อย่าสร้าง thrombin ต่อ กด ปิดระบบ ให้ antithrombin, TFPI และ protein C ทำงาน';
      return 'ปิดระบบแล้ว กดจบเทิร์น';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'ลิ่มเลือดอยู่ตัว' : res === 'bleeding' ? 'เลือดออกในข้อจนแถบเต็ม' : 'ลิ่มลามจนหลอดเลือดดำอุดตัน';
      },
      lesson: function (res, api) {
        var hemA = api.G.mode === 'hemA';
        if (res === 'win') {
          return hemA
            ? 'หลังให้ FVIII ทดแทน ขั้น propagation กลับมาทำงาน thrombin burst เกิดขึ้น และลิ่มถูกเชื่อมไขว้ นี่คือเหตุผลที่การรักษา hemophilia A คือการเติม factor ที่ขาด ไม่ใช่การให้เกล็ดเลือด'
            : 'ลำดับครบตาม cell-based model: initiation บนเซลล์ TF, amplification บนเกล็ดเลือด, propagation บนผิว PS แล้วจึงเชื่อมไขว้และปิดระบบ';
        }
        return res === 'bleeding'
          ? (hemA
            ? 'ก้อนอุดเกล็ดเลือดปกติทุกอย่าง แต่ไม่มี FVIII จึงประกอบ tenase ไม่ได้ thrombin burst ไม่เกิด ลิ่ม fibrin ไม่ถูกสร้าง เลือดจึงซึมต่อจนเข่าบวม เป็นภาพคลาสสิกของ hemophilia A'
            : 'thrombin burst เกิดช้าเกินไป ก้อนอุดเกล็ดเลือดอย่างเดียวหยุดเลือดในหลอดเลือดดำไม่อยู่ ลองเริ่ม initiation ที่เซลล์ TF ให้เร็วขึ้นและประกอบ complex ให้ครบภายในเทิร์นเดียวกัน')
          : 'สร้าง thrombin ต่อแม้แผลถูกคลุมหมดแล้ว ในร่างกายจริงหน้าที่จำกัดขอบเขตนี้เป็นของ TFPI, antithrombin และระบบ protein C ซึ่งการขาดไปทำให้เกิด thrombophilia';
      },
      stats: function (api) {
        var G = api.G, s = G.stats;
        function tn(v) { return v ? 'เทิร์น ' + v : 'ไม่ได้ทำ'; }
        var rows = [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 22'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 10'],
          ['initiation (TF–FVIIa)', tn(s.tf)],
          ['amplification', tn(s.amp)],
          ['พลิกผิว PS', tn(s.ps)],
          ['tenase / prothrombinase', tn(s.tenase) + ' / ' + tn(s.pro)],
          ['fibrin คลุมครบ / เชื่อมไขว้', tn(s.fibrinDone) + ' / ' + tn(s.cross)],
          ['ปิดระบบ', tn(s.shut)],
          ['fibrin ที่ถูก plasmin ย่อย', s.lysed + ' ช่อง'],
          ['เทิร์นที่ลิ่มลามเกินแผล', s.extend]
        ];
        if (G.mode === 'hemA') rows.push(['ให้ FVIII concentrate', s.treat + ' ครั้ง']);
        return rows;
      },
      map: [
        ['ต้องเริ่มที่เซลล์ TF ไม่ใช่บนเกล็ดเลือด', 'initiation: TF บนเซลล์ใต้ผนังจับ FVIIa เปลี่ยน FX เป็น FXa และ FIX เป็น FIXa ได้ thrombin ปริมาณน้อย ซึ่ง TFPI ปิดอย่างรวดเร็ว'],
        ['thrombin เล็กน้อยทำให้ได้ FVa, FVIIIa, FIXa', 'amplification: thrombin กระตุ้นเกล็ดเลือดผ่าน PAR1 และ PAR4 ปล่อย FV จาก α-granule แยก FVIII ออกจาก vWF และกระตุ้น FXI เป็น FXIa'],
        ['ต้องพลิกผิว PS ก่อนจึงประกอบ complex ได้', 'phosphatidylserine ที่เผยออกชั้นนอกโดย scramblase เป็นผิวประจุลบที่ Gla domain ของ FII, FVII, FIX, FX จับผ่าน Ca²⁺'],
        ['ทุก complex ใช้ Ca²⁺', 'Ca²⁺ เป็นสะพานระหว่าง Gla domain กับฟอสโฟลิพิด จึงเป็นเหตุผลที่หลอดเก็บเลือดใส่ citrate แล้วเลือดไม่แข็งตัว และต้องเติม Ca²⁺ กลับก่อนตรวจ PT และ aPTT'],
        ['FXa ต้องมาจาก tenase ก่อน', 'propagation: FVIIIa–FIXa บนผิว PS เป็นแหล่ง FXa หลัก เร็วกว่า TF–FVIIa มาก การขาด FVIII หรือ FIX จึงทำให้ thrombin burst ไม่เกิด'],
        ['prothrombinase ทำให้เกิด thrombin burst', 'FVa–FXa บนผิว PS เปลี่ยน prothrombin เป็น thrombin เร็วขึ้นหลายแสนเท่าเทียบกับ FXa เดี่ยว ๆ'],
        ['fibrin ที่ไม่เชื่อมไขว้ถูกย่อยหายไป', 'thrombin กระตุ้น FXIII เป็น FXIIIa เชื่อมไขว้สาย γ และ α และตรึง α2-antiplasmin ลิ่มจึงทนต่อ plasmin'],
        ['เม็ดเลือดแดงติดอยู่ในตาข่าย', 'ที่แรงเฉือนต่ำในหลอดเลือดดำ ลิ่มเป็น red clot ที่มี fibrin และเม็ดเลือดแดงเป็นหลัก จึงตอบสนองต่อยาต้านการแข็งตัว ไม่ใช่ยาต้านเกล็ดเลือด'],
        ['ถ้าไม่ปิดระบบ ลิ่มลามเกินแผล', 'TFPI, antithrombin และ thrombomodulin–protein C–protein S จำกัดการแข็งตัวไว้เฉพาะที่บาดเจ็บ การขาดไป (เช่น factor V Leiden, ขาด antithrombin) ทำให้เกิด venous thrombosis']
      ],
      clinic: function (api) {
        return api.G.mode === 'hemA'
          ? '<ul><li><b>Hemophilia A:</b> X-linked ขาด FVIII เลือดออกในข้อและกล้ามเนื้อ aPTT ยาว PT ปกติ mixing study แก้ไขได้ รักษาด้วย FVIII concentrate หรือ emicizumab ซึ่งเป็น bispecific antibody ที่ทำหน้าที่แทน FVIIIa ในการจับ FIXa กับ FX</li>' +
          '<li><b>ทำไมเกล็ดเลือดปกติแต่ยังเลือดออก:</b> primary hemostasis สร้างก้อนอุดได้ แต่ไม่มี thrombin burst มาทำ fibrin ลิ่มจึงเปราะและเลือดออกซ้ำหลังหยุดไปแล้ว</li>' +
          '<li><b>แยกจาก VWD:</b> VWD เลือดออกเยื่อบุและมี FVIII ต่ำแบบทุติยภูมิ ส่วน hemophilia เลือดออกในข้อและกล้ามเนื้อ ตรวจ VWF:Ag และ VWF activity ช่วยแยก</li></ul>'
          : '<ul><li><b>ทำไม PT และ aPTT ไม่ตรงกับ cell-based model:</b> การตรวจทั้งสองเป็นแบบจำลองในหลอดทดลองที่แยก extrinsic และ intrinsic ออกจากกัน ในร่างกายทั้งสองทางทำงานร่วมกันบนผิวเซลล์ แต่ยังใช้แปลผลได้ดีในการระบุว่า factor ใดขาด</li>' +
          '<li><b>warfarin:</b> ยับยั้ง vitamin K epoxide reductase ทำให้ Gla domain ของ FII, FVII, FIX, FX ไม่สมบูรณ์ จึงเกาะผิว PS ไม่ได้ ตรงกับกฎในเกมที่ factor ต้องใช้ Ca²⁺ และผิวประจุลบ</li>' +
          '<li><b>DOAC:</b> rivaroxaban และ apixaban ยับยั้ง FXa ส่วน dabigatran ยับยั้ง thrombin โดยตรง เทียบได้กับการตัดขั้น prothrombinase และขั้น fibrin ในเกม</li>' +
          '<li>ลองเล่นซ้ำในโหมดผู้ป่วย Hemophilia A เพื่อดูว่าการขาด FVIII ตัดขั้นไหนออกไป</li></ul>';
      },
      quiz: [
        {
          stem: 'ตาม cell-based model ขั้น initiation เกิดขึ้นที่ผิวของเซลล์ใด',
          opts: ['เซลล์ใต้ผนังที่มี tissue factor', 'เกล็ดเลือดที่ถูกกระตุ้น', 'endothelium ปกติ', 'เม็ดเลือดแดง'], ans: 0,
          why: 'initiation เกิดบนเซลล์ที่มี TF (fibroblast และ smooth muscle cell ใต้ผนัง) ได้ FXa, FIXa และ thrombin ปริมาณน้อย ซึ่งถูก TFPI และ antithrombin จำกัดไว้ ส่วน propagation ที่สร้าง thrombin จำนวนมากเกิดบนผิว PS ของเกล็ดเลือดที่ถูกกระตุ้น ส่วน endothelium ปกติเป็นผิวต้านการแข็งตัว'
        },
        {
          stem: 'ชายอายุ 6 ปี เข่าบวมจากเลือดออกในข้อซ้ำ ๆ platelet count ปกติ PT ปกติ aPTT ยาว และ mixing study แก้ไขได้ ความผิดปกติอยู่ที่ขั้นใดของเกมนี้',
          opts: ['ประกอบ tenase ไม่ได้เพราะขาด FVIII หรือ FIX', 'พลิกผิว PS ไม่ได้', 'ไม่มี fibrinogen ให้เปลี่ยนเป็น fibrin', 'เกล็ดเลือดเกาะผนังไม่ได้'], ans: 0,
          why: 'aPTT ยาวโดย PT ปกติ และ mixing study แก้ไขได้ ชี้ไปที่การขาด factor ใน intrinsic pathway โดย hemophilia A (FVIII) และ B (FIX) ทำให้ประกอบ intrinsic tenase บนผิวเกล็ดเลือดไม่ได้ thrombin burst จึงไม่เกิด ลิ่มที่ได้เปราะและเลือดออกซ้ำในข้อและกล้ามเนื้อ ถ้า mixing study ไม่แก้ไขให้นึกถึง inhibitor'
        },
        {
          stem: 'ผู้ป่วยเลือดออกช้าหลังบาดเจ็บและแผลหายช้า PT, aPTT, platelet count และ fibrinogen ปกติทั้งหมด ข้อใดน่าสงสัยที่สุด',
          opts: ['ขาด FXIII', 'von Willebrand disease', 'ขาด FVII', 'DIC'], ans: 0,
          why: 'FXIII ทำงานหลังจาก fibrin เกิดแล้ว การตรวจ PT และ aPTT จึงปกติ เพราะวัดเพียงเวลาที่ลิ่มเริ่มก่อตัว ลิ่มที่ไม่ถูกเชื่อมไขว้จะละลายง่าย ทำให้เลือดออกซ้ำหลังหยุดไปแล้วและแผลหายช้า ตรวจยืนยันด้วย FXIII activity'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา และลำดับบางขั้นถูกย่อให้เล่นได้ใน 3 AP ต่อเทิร์น · อ้างอิงหลัก: Hoffman M, Monroe DM. A cell-based model of hemostasis. Thromb Haemost 2001;85:958–65; Williams Hematology ฉบับที่ 10 บท coagulation factors และ hemophilia; WFH Guidelines for the Management of Hemophilia ฉบับที่ 3 (Haemophilia 2020;26 Suppl 6:1–158)'
    }
  };
})();
