/* ด่าน 6 — หลอดเลือดทั่วร่างขณะติดเชื้อรุนแรง: DIC
   แผลจริงหนึ่งแห่งที่ต้องปิด ขณะที่ tissue factor ทั่วร่างสร้างลิ่มเล็ก ๆ กินปัจจัยการแข็งตัวไปเรื่อย ๆ */
window.STAGES[6] = (function () {
  var NEAR = 5, WALL = 6, TF = [2, 3, 10, 11], WOUND = [6, 7];

  function sealedCount(api) { return api.G.data.sealed.length; }
  function isSealed(api, c) { return api.G.data.sealed.indexOf(c) >= 0; }
  function clots(api) { return api.G.ents.filter(function (e) { return !e.gone && e.kind === 'clot'; }); }
  function atWound(p) { return p.r === NEAR && WOUND.indexOf(p.c) >= 0; }
  function spawnRate(api) {
    var G = api.G;
    if (!G.data.abxTurn) return 1;                       // untreated sepsis: a new microthrombus every turn
    var since = G.turn - G.data.abxTurn;
    if (since >= 4) return 0;
    if (since >= 2) return 0.5;
    return 1;
  }

  return {
    id: 6,
    place: 'หลอดเลือดทั่วร่างขณะติดเชื้อรุนแรง',
    shear: 'แรงเฉือนผสม · DIC',
    learn: 'สมดุลสุดท้าย: ปิดแผลจริง ขณะที่ต้องหยุดการแข็งตัวทั่วร่างและรักษาต้นเหตุ',
    cols: 13, rows: 7, ap: 3, maxB: 26, maxT: 16, holdTurns: 2,
    speed: { 1: 2, 2: 2, 3: 3, 4: 2, 5: 1 },
    flowTint: 0xE0A0A8, flowBase: 0.07,
    art: 'stage6',
    artRect: function (W, H) { var h = H * 1.1, w = h * 16 / 9; return { x: (W - w) / 2, y: H * 0.851 - h * 0.86, w: w, h: h }; },
    mission: 'ปิดแผลจริง 2 ช่อง กำจัดลิ่มเล็กให้เหลือไม่เกิน 1 และต้องรักษาต้นเหตุคือการติดเชื้อ แล้วประคองไว้ 1 เทิร์น',
    boardLabel: 'ภาพตัดของหลอดเลือดขณะติดเชื้อรุนแรง มีเซลล์ที่แสดง tissue factor กระจายและลิ่มเล็กในช่องหลอดเลือด',
    holdNote: 'คุมได้แล้ว ประคองอีก 1 เทิร์นให้แน่ใจว่าไม่กลับมาอีก',
    lostHoldNote: 'สถานการณ์กลับแย่ลงอีกครั้ง',
    phases: function (api) {
      var G = api.G;
      if (!G.data.abxTurn) return 'ยังไม่ได้รักษาต้นเหตุ';
      var since = G.turn - G.data.abxTurn;
      return since >= 4 ? 'ต้นเหตุถูกควบคุมแล้ว' : 'ยาปฏิชีวนะเริ่มออกฤทธิ์ (' + since + '/4)';
    },

    terrain: function (c, r) {
      if (r === 0) return 'wall';
      if (r === WALL) {
        if (WOUND.indexOf(c) >= 0) return 'wound';
        if (TF.indexOf(c) >= 0) return 'tf';
        return 'wall';
      }
      return 'lumen';
    },
    anchored: function () { return false; },
    playerDrifts: false,
    intro: {
      lead: 'ผู้ป่วยติดเชื้อในกระแสเลือดรุนแรง monocyte และ endothelium ทั่วร่างแสดง tissue factor ออกมา การแข็งตัวจึงเกิดขึ้นทุกที่พร้อมกัน ลิ่มเล็ก ๆ อุดหลอดเลือดฝอยและกินปัจจัยการแข็งตัวกับเกล็ดเลือดจนหมด สุดท้ายผู้ป่วยทั้งลิ่มอุดและเลือดออกพร้อมกัน',
      steps: [
        'มีแผลจริงอยู่ 2 ช่องที่ต้องปิดด้วย fibrin ซึ่งใช้ fibrinogen จากคลังที่กำลังถูกกินไปเรื่อย ๆ',
        'ทุกเทิร์นลิ่มเล็กจะเกิดเพิ่ม แต่ละลิ่มกิน fibrinogen และเกล็ดเลือดอย่างละ 1 และดัน Thrombosis ขึ้น',
        'เมื่อคลังเหลือน้อย เลือดจะออกเพิ่มเองจากภาวะ consumption coagulopathy',
        '<b>รักษาต้นเหตุ</b> คือสิ่งเดียวที่หยุดวงจรนี้ได้จริง ยาต้านการแข็งตัวและการให้ส่วนประกอบเลือดเป็นเพียงการประคอง',
        'ชนะเมื่อแผลปิดครบ ลิ่มเล็กเหลือไม่เกิน 1 และรักษาต้นเหตุแล้ว โดยประคองไว้ได้ 1 เทิร์น'
      ],
      note: 'ด่านนี้ไม่มีลำดับตายตัว ต้องเลือกลำดับความสำคัญเอง เหมือนการดูแลผู้ป่วย DIC จริง'
    },

    scene: function (api, g, u) {
      var germs = u.el('g', { opacity: '0.75' }, g);
      for (var i = 0; i < 16; i++) {
        var x = 20 + (i * 137) % (u.W - 40);
        var y = u.cy(0, 1) + ((i * 73) % Math.max(1, u.HH * 3.2));
        var rod = u.el('g', { transform: 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + ((i * 37) % 180) + ')' }, germs);
        u.el('rect', { x: -5, y: -2, width: 10, height: 4, rx: 2, fill: '#7FE3A0', opacity: 0.55 }, rod);
      }
    },

    setup: function (api) {
      var G = api.G;
      G.data = { fg: 12, plt: 12, sealed: [], abxTurn: 0, hepTurns: 0, give: 2, tpa: 2, spawnAcc: 0 };
      G.stats = { spawned: 0, lysed: 0, sealed: 0, gives: 0, abx: null, hep: 0, lowTurns: 0 };
      api.add('player', 1, 3, { state: 'resting', face: 1 });
      [[4, 2], [8, 3]].forEach(function (p) { api.add('clot', p[0], p[1], {}); });
      [[2, 2], [6, 2], [9, 4], [11, 3], [3, 4]].forEach(function (p) { api.add('rbc', p[0], p[1], {}); });
      [[7, 1], [10, 1]].forEach(function (p) { api.add('plt', p[0], p[1], { state: 'flow' }); });
      api.log('ติดเชื้อในกระแสเลือดรุนแรง tissue factor ถูกแสดงออกทั่วร่าง ลิ่มเล็กเริ่มเกิดในหลอดเลือดฝอยแล้ว 2 จุด', 'bad');
    },

    ladder: [
      { t: 'คุมต้นเหตุ', d: 'ให้ยาปฏิชีวนะและควบคุมแหล่งติดเชื้อ' },
      { t: 'ลดลิ่มเล็ก', d: 'ยาต้านการแข็งตัวและการสลายลิ่ม' },
      { t: 'ปิดแผลจริง', d: 'ใช้ fibrinogen ปิดจุดที่เลือดออก' },
      { t: 'ประคองคลัง', d: 'ให้ส่วนประกอบเลือดเมื่อเลือดออก' }
    ],
    ladderIndex: function (api) {
      var G = api.G;
      if (!G.data.abxTurn) return 0;
      if (clots(api).length > 1) return 1;
      if (sealedCount(api) < 2) return 2;
      return 3;
    },
    stateName: function () { return 'เกล็ดเลือดในภาวะติดเชื้อ'; },
    warn: function (api) {
      var d = api.G.data;
      if (d.fg <= 2 || d.plt <= 2) return 'คลัง fibrinogen และเกล็ดเลือดเหลือน้อย เลือดออกเพิ่มเองจาก consumption coagulopathy';
      if (!d.abxTurn) return 'ยังไม่ได้รักษาต้นเหตุ ลิ่มเล็กจะเกิดใหม่ทุกเทิร์น';
      return '';
    },
    tileLabel: function (api, k, c) {
      if (k === 'tf') return 'TF';
      if (k === 'wound') return isSealed(api, c) ? 'ปิด ✓' : 'แผล';
      return '';
    },
    cellInfo: function (api, k, c, r) {
      if (k === 'wall') return 'endothelium ที่ถูกไซโตไคน์กระตุ้น ผิวต้านการแข็งตัวเสียไปบางส่วน';
      if (k === 'tf') return 'monocyte และ endothelium ที่แสดง tissue factor จากการติดเชื้อ จุดกำเนิดของลิ่มเล็กทั่วร่าง';
      if (k === 'wound') return isSealed(api, c) ? 'แผลที่ปิดด้วย fibrin แล้ว' : 'แผลจริงที่ยังเลือดออก เช่น รอยเจาะเส้นหรือแผลผ่าตัด';
      return 'ช่องหลอดเลือด กระแสพาไป ' + api.stage.speed[r] + ' ช่องต่อเทิร์น';
    },
    balanceNote: function (api) {
      var G = api.G, d = G.data, open = 2 - sealedCount(api), n = clots(api).length;
      var bl = open + (d.fg <= 2 ? 2 : 0) + (d.plt <= 2 ? 1 : 0);
      var th = Math.max(0, Math.ceil(n / 2) - (d.hepTurns > 0 ? 1 : 0));
      return 'ลิ่มเล็ก ' + n + ' จุด: Thrombosis +' + th + ' · แผลเปิด ' + open + ' ช่อง: Bleeding +' + bl + ' ตอนจบเทิร์น';
    },
    panels: function (api) {
      var G = api.G, d = G.data;
      return [{
        h: 'คลังที่กำลังถูกใช้ไป',
        html: '<div class="kv"><span class="l">fibrinogen</span><b' + (d.fg <= 2 ? ' class="no"' : '') + '>' + d.fg + '</b>' +
          '<span class="l">เกล็ดเลือด</span><b' + (d.plt <= 2 ? ' class="no"' : '') + '>' + d.plt + '</b>' +
          '<span class="l">ลิ่มเล็กในหลอดเลือด</span><b>' + clots(api).length + '</b>' +
          '<span class="l">แผลจริงที่ปิดแล้ว</span><b>' + sealedCount(api) + ' / 2</b>' +
          '<span class="l">ยาต้านการแข็งตัว</span><b>' + (d.hepTurns > 0 ? 'ออกฤทธิ์ ' + d.hepTurns : 'ยังไม่ได้ให้') + '</b>' +
          '<span class="l">ส่วนประกอบเลือดที่เหลือ</span><b>' + d.give + ' ชุด</b></div>'
      }];
    },
    legend: [
      { sprite: 'kled', text: 'น้องเกล็ดน้อย (ผู้เล่น)' },
      { color: '#5A2230', dot: true, text: 'ลิ่มเล็กในหลอดเลือด (microthrombus)' },
      { sprite: 'rbcSprite', text: 'เม็ดเลือดแดง บางส่วนถูกตัดเป็น schistocyte' },
      { color: '#5A4A86', text: 'เซลล์ที่แสดง tissue factor จากการติดเชื้อ' },
      { color: '#C2501A', text: 'แผลจริงที่ยังเลือดออก' }
    ],

    actions: [
      {
        id: 'abx', t: 'รักษาต้นเหตุ', cost: 2, sub: 'ยาปฏิชีวนะ · ควบคุมแหล่งติดเชื้อ',
        check: function (api) { return api.G.data.abxTurn ? 'ให้แล้ว' : ''; },
        run: function (api) {
          var G = api.G;
          G.data.abxTurn = G.turn; G.stats.abx = G.turn;
          api.log('ให้ยาปฏิชีวนะและควบคุมแหล่งติดเชื้อ นี่คือการรักษา DIC ที่แท้จริง ภายใน 4 เทิร์นการสร้างลิ่มเล็กจะค่อย ๆ หยุด', 'good');
        }
      },
      {
        id: 'seal', t: 'ปิดแผลด้วย fibrin', cost: 2, sub: 'ใช้ fibrinogen 2',
        check: function (api) {
          var p = api.P(), G = api.G;
          if (sealedCount(api) >= 2) return 'ปิดครบแล้ว';
          if (!atWound(p)) return 'ต้องอยู่เหนือแผลจริง';
          if (isSealed(api, p.c)) return 'ช่องนี้ปิดแล้ว';
          if (G.data.fg < 2) return 'fibrinogen ไม่พอ';
          return '';
        },
        run: function (api) {
          var p = api.P(), G = api.G;
          G.data.fg -= 2; G.data.sealed.push(p.c); G.stats.sealed += 1;
          api.log('ใช้ fibrinogen ที่เหลือสร้าง fibrin ปิดแผลจริงได้ 1 ช่อง ในผู้ป่วย DIC ทรัพยากรนี้มีจำกัดเพราะถูกใช้ไปกับลิ่มทั่วร่าง', 'good');
        }
      },
      {
        id: 'hep', t: 'ยาต้านการแข็งตัว', cost: 1, sub: 'heparin ขนาดต่ำ',
        check: function (api) {
          if (api.G.data.hepTurns > 0) return 'ออกฤทธิ์อยู่';
          if (api.G.data.plt <= 2) return 'เกล็ดเลือดต่ำเกินไป';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.hepTurns = 3; G.stats.hep += 1;
          api.log('ให้ heparin ขนาดต่ำ เร่งการทำงานของ antithrombin ลดการเกิดลิ่มใหม่ ใช้ในผู้ป่วย DIC ที่อาการเด่นเป็นลิ่มอุด ไม่ใช่รายที่เลือดออกมาก', '');
        }
      },
      {
        id: 'tpa', t: 'สลายลิ่มเล็ก', cost: 1, sub: function (api) { return 'เหลือ ' + api.G.data.tpa + ' ครั้ง'; },
        check: function (api) {
          if (api.G.data.tpa < 1) return 'ใช้ครบแล้ว';
          if (!clots(api).length) return 'ไม่มีลิ่มเล็ก';
          return '';
        },
        run: function (api) {
          var G = api.G, list = clots(api).slice(0, 2);
          G.data.tpa -= 1;
          list.forEach(function (e) { e.gone = true; });
          G.stats.lysed += list.length;
          G.bleed += 1;
          api.log('กระตุ้นการสลายลิ่มเฉพาะที่ ละลายลิ่มเล็กไป ' + list.length + ' จุด แต่ FDP ที่เกิดขึ้นรบกวนการทำงานของเกล็ดเลือดและ fibrin ทำให้เลือดออกเพิ่ม Bleeding +1', '');
          G.ents = G.ents.filter(function (e) { return !e.gone; });
        }
      },
      {
        id: 'give', t: 'ให้ส่วนประกอบเลือด', cost: 2, sub: function (api) { return api.G.data.give + ' ชุด'; },
        check: function (api) {
          var G = api.G;
          if (G.data.give < 1) return 'ใช้หมดแล้ว';
          if (G.data.fg > 4 && G.data.plt > 4 && G.bleed < 6) return 'ยังไม่มีข้อบ่งชี้';
          return '';
        },
        run: function (api) {
          var G = api.G;
          G.data.give -= 1; G.data.fg += 4; G.data.plt += 4; G.stats.gives += 1;
          api.log('ให้ cryoprecipitate และเกล็ดเลือดตามข้อบ่งชี้คือผู้ป่วยเลือดออกหรือค่าต่ำมาก ไม่ใช่ให้เพียงเพราะตัวเลขผิดปกติ fibrinogen และเกล็ดเลือดเพิ่มอย่างละ 4', 'good');
        }
      }
    ],

    endTurn: function (api) {
      var G = api.G, d = G.data;
      var n = clots(api).length;
      // every microthrombus eats fibrinogen and platelets, and pushes the thrombosis bar
      if (n) {
        var eat = Math.min(Math.ceil(n / 2), d.fg), eatP = Math.min(Math.ceil(n / 3), d.plt);
        d.fg -= eat; d.plt -= eatP;
        var th = Math.max(0, Math.ceil(n / 2) - (d.hepTurns > 0 ? 1 : 0));
        G.thromb += th;
        api.log('ลิ่มเล็ก ' + n + ' จุดกิน fibrinogen ' + eat + ' และเกล็ดเลือด ' + eatP + ' Thrombosis +' + th +
          (d.hepTurns > 0 ? ' (ยาต้านการแข็งตัวช่วยลดไว้ 1)' : ''), th ? 'bad' : '');
      }
      if (d.hepTurns > 0) d.hepTurns -= 1;

      // new microthrombi keep appearing until the infection is controlled
      var rate = spawnRate(api);
      d.spawnAcc += rate;
      while (d.spawnAcc >= 1) {
        d.spawnAcc -= 1;
        var spots = [];
        for (var c = 0; c < api.cols; c++) {
          for (var r = 1; r < api.rows - 1; r++) if (!api.at(c, r)) spots.push([c, r]);
        }
        if (!spots.length) break;
        var pick = spots[Math.floor(api.rnd() * spots.length)];
        api.add('clot', pick[0], pick[1], {});
        G.stats.spawned += 1;
      }
      if (rate > 0) {
        api.log('tissue factor ที่ยังถูกแสดงออกทั่วร่างทำให้เกิดลิ่มเล็กขึ้นอีก', 'bad');
      } else {
        var left = clots(api);
        if (left.length) {
          left[0].gone = true;
          G.ents = G.ents.filter(function (e) { return !e.gone; });
          api.log('เมื่อต้นเหตุถูกคุมแล้ว tissue factor ลดลง ระบบสลายลิ่มของร่างกายค่อย ๆ เปิดหลอดเลือดฝอยคืนได้เอง 1 จุด', 'good');
        }
      }
    },
    spawn: function (api) {
      if (!api.at(0, 3) && api.rnd() < 0.5) api.add('rbc', 0, 3, {});
      if (!api.at(0, 2) && api.rnd() < 0.4) api.add('rbc', 0, 2, {});
      if (!api.at(0, 1) && api.rnd() < 0.3) api.add('plt', 0, 1, { state: 'flow' });
    },
    afterDrift: function (api) {
      var G = api.G, d = G.data;
      var open = 2 - sealedCount(api);
      var low = (d.fg <= 2 ? 2 : 0) + (d.plt <= 2 ? 1 : 0);
      if (low) G.stats.lowTurns += 1;
      var add = open + low;
      G.bleed += add;
      if (add) {
        api.log('แผลจริงที่ยังเปิด ' + open + ' ช่อง' + (low ? ' และคลังที่หมดลงทำให้เลือดออกเพิ่มอีก ' + low : '') + ' Bleeding +' + add,
          low ? 'bad' : '');
      }
    },
    win: function (api) {
      return sealedCount(api) >= 2 && clots(api).length <= 1 && !!api.G.data.abxTurn && spawnRate(api) === 0;
    },
    endLog: function (res) {
      return res === 'win' ? 'คุมต้นเหตุได้ ลิ่มเล็กหยุดเกิด และแผลจริงถูกปิด ผ่านด่านสุดท้าย'
        : res === 'bleeding' ? 'ปัจจัยการแข็งตัวถูกใช้จนหมด ผู้ป่วยเลือดออกทุกที่' : 'ลิ่มเล็กอุดหลอดเลือดทั่วร่างจนอวัยวะล้มเหลว';
    },
    coach: function (api) {
      var G = api.G, d = G.data, p = api.P(), n = clots(api).length;
      if (G.held) return 'คุมได้แล้ว ประคองอีก 1 เทิร์น';
      if (!d.abxTurn) return 'อย่าเพิ่งไล่ตามลิ่มทีละจุด DIC จะไม่หยุดจนกว่าจะรักษาต้นเหตุ กด รักษาต้นเหตุ ก่อน';
      if (d.fg <= 2 || d.plt <= 2) return 'คลังเหลือน้อยและผู้ป่วยกำลังเลือดออก ตอนนี้มีข้อบ่งชี้ให้ส่วนประกอบเลือดแล้ว';
      if (sealedCount(api) < 2 && atWound(p) && d.fg >= 2) return 'อยู่เหนือแผลจริงแล้ว ใช้ fibrinogen ปิดแผลช่องนี้';
      if (sealedCount(api) < 2) return 'เดินไปที่แผลจริงตรงกลางผนังล่าง แล้วปิดด้วย fibrin';
      if (n > 1) return 'เหลือลิ่มเล็ก ' + n + ' จุด ใช้ยาต้านการแข็งตัวหรือสลายลิ่มช่วย แต่ระวังว่าการสลายลิ่มทำให้เลือดออกเพิ่ม';
      return 'รอให้ยาปฏิชีวนะออกฤทธิ์จนลิ่มหยุดเกิด แล้วประคองให้ทั้งสองแถบไม่เต็ม';
    },

    summary: {
      title: function (res) {
        return res === 'win' ? 'คุม DIC ได้' : res === 'bleeding' ? 'เลือดออกทุกที่จากการใช้ปัจจัยจนหมด' : 'ลิ่มอุดทั่วร่างจนอวัยวะล้มเหลว';
      },
      lesson: function (res) {
        return res === 'win'
          ? 'สิ่งที่หยุด DIC ได้จริงคือการรักษาต้นเหตุ ส่วนการให้ส่วนประกอบเลือดและยาต้านการแข็งตัวเป็นการประคองระหว่างรอ และต้องเลือกตามอาการของผู้ป่วย ไม่ใช่ตามตัวเลขอย่างเดียว'
          : res === 'bleeding'
            ? 'fibrinogen และเกล็ดเลือดถูกใช้ไปกับลิ่มเล็กทั่วร่างจนไม่เหลือให้ปิดแผลจริง นี่คือ consumption coagulopathy ที่ทำให้ผู้ป่วย DIC เลือดออกทั้งที่กำลังเกิดลิ่ม'
            : 'ลิ่มเล็กเกิดเร็วกว่าที่กำจัดได้ เพราะต้นเหตุยังอยู่ ผลคืออวัยวะขาดเลือดจากลิ่มในหลอดเลือดฝอย';
      },
      stats: function (api) {
        var G = api.G, s = G.stats, d = G.data;
        return [
          ['จำนวนเทิร์น', G.turn],
          ['Bleeding สุดท้าย', G.bleed + ' / 26'],
          ['Thrombosis สุดท้าย', G.thromb + ' / 16'],
          ['รักษาต้นเหตุ', s.abx ? 'เทิร์น ' + s.abx : 'ไม่ได้ทำ'],
          ['ลิ่มเล็กที่เกิดทั้งหมด / ที่สลายไป', s.spawned + ' / ' + s.lysed + ' จุด'],
          ['แผลจริงที่ปิดได้', s.sealed + ' / 2 ช่อง'],
          ['ให้ส่วนประกอบเลือด / ยาต้านการแข็งตัว', s.gives + ' / ' + s.hep + ' ครั้ง'],
          ['เทิร์นที่คลังเหลือน้อย', s.lowTurns],
          ['fibrinogen และเกล็ดเลือดที่เหลือ', d.fg + ' / ' + d.plt]
        ];
      },
      map: [
        ['ลิ่มเล็กเกิดขึ้นเองทุกเทิร์น', 'ในภาวะติดเชื้อรุนแรง ไซโตไคน์ทำให้ monocyte และ endothelium แสดง tissue factor ทั่วร่าง การแข็งตัวจึงเริ่มพร้อมกันหลายจุดแทนที่จะเริ่มเฉพาะที่บาดเจ็บ'],
        ['ลิ่มเล็กกิน fibrinogen และเกล็ดเลือด', 'consumption coagulopathy: ปัจจัยการแข็งตัวและเกล็ดเลือดถูกใช้ไปจนพร่อง ผู้ป่วยจึงเลือดออกทั้งที่กำลังเกิดลิ่ม PT และ aPTT ยาว fibrinogen ต่ำ D-dimer สูง'],
        ['เม็ดเลือดแดงถูกตัดเมื่อไหลผ่านตาข่าย fibrin', 'microangiopathic hemolytic anemia เห็น schistocyte ในสเมียร์เลือด'],
        ['การสลายลิ่มทำให้เลือดออกเพิ่ม', 'plasmin ที่ทำงานมากเกินย่อย fibrin และ fibrinogen ได้ FDP ซึ่งรบกวนการรวมตัวของ fibrin และการทำงานของเกล็ดเลือด'],
        ['ยาต้านการแข็งตัวลดลิ่มใหม่แต่ไม่หยุดต้นเหตุ', 'heparin ขนาดต่ำพิจารณาในรายที่อาการเด่นเป็นลิ่มอุด เช่น purpura fulminans หรือลิ่มในหลอดเลือดใหญ่ ไม่ใช่ในรายที่เลือดออกเด่น'],
        ['ให้ส่วนประกอบเลือดเมื่อมีข้อบ่งชี้', 'ให้เมื่อผู้ป่วยเลือดออกหรือจะทำหัตถการ ไม่ใช่ให้ตามตัวเลขเพียงอย่างเดียว เป้าหมายคือ fibrinogen และเกล็ดเลือดในระดับที่ห้ามเลือดได้'],
        ['ชนะได้ก็ต่อเมื่อรักษาต้นเหตุแล้ว', 'DIC เป็นภาวะทุติยภูมิเสมอ การรักษาหลักคือจัดการโรคที่เป็นต้นเหตุ เช่น การติดเชื้อ ภาวะแทรกซ้อนทางสูติกรรม หรือมะเร็ง']
      ],
      clinic: function () {
        return '<ul><li><b>เกณฑ์ช่วยวินิจฉัย:</b> ISTH DIC score ใช้ platelet count, PT prolongation, fibrinogen และ fibrin-related marker เช่น D-dimer ร่วมกับโรคที่เป็นต้นเหตุ</li>' +
          '<li><b>แยกจากภาวะอื่น:</b> TTP มี schistocyte และเกล็ดเลือดต่ำเช่นกันแต่ PT และ fibrinogen มักปกติ ส่วนโรคตับมี factor ต่ำแต่ FVIII มักไม่ต่ำ</li>' +
          '<li><b>หลักการรักษา:</b> รักษาต้นเหตุเป็นหลัก ประคับประคองด้วยส่วนประกอบเลือดตามอาการเลือดออก และพิจารณา heparin เฉพาะรายที่อาการเด่นเป็นลิ่มอุด</li></ul>';
      },
      quiz: [
        {
          stem: 'การรักษาที่สำคัญที่สุดของ DIC คือข้อใด',
          opts: ['รักษาโรคที่เป็นต้นเหตุ', 'ให้ heparin ทุกราย', 'ให้เกล็ดเลือดจนค่าปกติ', 'ให้ยาต้านการสลายลิ่มทุกราย'], ans: 0,
          why: 'DIC เป็นภาวะทุติยภูมิ ตราบใดที่ต้นเหตุยังอยู่ การแข็งตัวทั่วร่างก็ดำเนินต่อ การให้ส่วนประกอบเลือดใช้เมื่อผู้ป่วยเลือดออกหรือจะทำหัตถการ heparin พิจารณาเฉพาะรายที่อาการเด่นเป็นลิ่มอุด และยาต้านการสลายลิ่มโดยทั่วไปหลีกเลี่ยงเพราะอาจทำให้ลิ่มอุดแย่ลง'
        },
        {
          stem: 'ผู้ป่วยติดเชื้อรุนแรง มีเลือดซึมรอบรอยเจาะเส้นและปลายนิ้วคล้ำ platelet ต่ำ PT ยาว fibrinogen ต่ำ D-dimer สูงมาก กลไกใดอธิบายภาวะเลือดออกได้ดีที่สุด',
          opts: ['ปัจจัยการแข็งตัวและเกล็ดเลือดถูกใช้ไปกับลิ่มทั่วร่าง', 'ไขกระดูกสร้างเกล็ดเลือดไม่ได้', 'มี inhibitor ต่อ FVIII', 'ขาดวิตามินเค'], ans: 0,
          why: 'ภาพนี้คือ consumption coagulopathy ของ DIC การแข็งตัวที่เกิดทั่วร่างใช้ fibrinogen, factor และเกล็ดเลือดไปจนพร่อง ร่วมกับ fibrinolysis ที่ตามมา ทำให้ทั้งลิ่มอุดและเลือดออกพร้อมกัน'
        },
        {
          stem: 'เม็ดเลือดแดงรูปร่างแตกหัก (schistocyte) ใน DIC เกิดจากอะไร',
          opts: ['เม็ดเลือดแดงไหลผ่านตาข่าย fibrin ในหลอดเลือดฝอย', 'ภูมิคุ้มกันทำลายเม็ดเลือดแดง', 'เยื่อหุ้มเซลล์ผิดปกติแต่กำเนิด', 'ม้ามโตกักเม็ดเลือดแดง'], ans: 0,
          why: 'ตาข่าย fibrin ในหลอดเลือดฝอยตัดเม็ดเลือดแดงที่ไหลผ่าน เกิดเป็น microangiopathic hemolytic anemia ซึ่งพบได้ทั้งใน DIC, TTP และ HUS จึงต้องใช้ผลตรวจการแข็งตัวร่วมกับบริบททางคลินิกในการแยก'
        }
      ],
      refs: 'ร่างเนื้อหาสำหรับอาจารย์ตรวจทาน ยังไม่ผ่านการรับรอง · ค่าในเกมปรับเพื่อการเล่น ไม่ใช่ค่าทางสรีรวิทยา · อ้างอิงหลัก: Williams Hematology ฉบับที่ 10 บท disseminated intravascular coagulation; ISTH DIC scoring system (Taylor FB et al. Thromb Haemost 2001;86:1327–30); Levi M, Sivapalaratnam S. Disseminated intravascular coagulation: an update (Expert Rev Hematol 2018)'
    }
  };
})();
