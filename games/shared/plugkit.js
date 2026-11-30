/* Shared helpers for the platelet-plug stages: who counts as anchored, which wound tiles
   are sealed, and where a recruited platelet lands. */
window.PlugKit = function (cfg) {
  var NEAR = cfg.near, SURFACE = cfg.surface, LEAK = cfg.leak;

  function anchoredEnt(e) {
    return e.kind === 'player'
      ? (e.state === 'adhered' || e.state === 'activated' || e.state === 'procoagulant')
      : (e.kind === 'plt' && e.state === 'plug');
  }
  function members(api) {
    return api.G.ents.filter(function (e) { return !e.gone && anchoredEnt(e); });
  }
  function needsBridge(e) { return cfg.bridge !== false && !e.stable; }
  function sealed(api, c) {
    var e = api.at(c, NEAR);
    return !!(e && anchoredEnt(e) && !needsBridge(e));
  }
  function openLeaks(api) {
    return LEAK.filter(function (c) { return !sealed(api, c); }).length;
  }
  function stabilize(api) {
    var p = api.P();
    members(api).forEach(function (e) {
      if (e.kind === 'plt' || p.state === 'activated' || p.state === 'procoagulant') e.stable = true;
    });
  }
  function findTarget(api, e) {
    var free = [];
    SURFACE.forEach(function (c) { if (!api.at(c, NEAR)) free.push([c, NEAR, LEAK.indexOf(c) >= 0 ? 0 : 1]); });
    if (free.length) {
      free.sort(function (a, b) {
        return a[2] - b[2] || api.dist(e, { c: a[0], r: a[1] }) - api.dist(e, { c: b[0], r: b[1] });
      });
      return free[0];
    }
    if (cfg.allowStack === false) return null;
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
    cand.sort(function (a, b) {
      return b[1] - a[1] || api.dist(e, { c: a[0], r: a[1] }) - api.dist(e, { c: b[0], r: b[1] });
    });
    return cand[0];
  }
  function capture(api, e) {
    if (e.kind !== 'plt' || e.state !== 'flow') return false;
    var G = api.G;
    if (!G.fields.some(function (f) { return api.dist(e, f) <= f.radius; })) return false;
    var t = findTarget(api, e);
    if (!t) return false;
    e.c = t[0]; e.r = t[1]; e.state = 'plug'; e.stable = false; e.age = 0; e.jump = false;
    G.stats.recruited = (G.stats.recruited || 0) + 1;
    if (t[1] < NEAR) {
      G.thromb += 1;
      G.stats.stacked = (G.stats.stacked || 0) + 1;
      G.data.stackedNow = (G.data.stackedNow || 0) + 1;
    } else {
      G.data.surfaceNow = (G.data.surfaceNow || 0) + 1;
    }
    return true;
  }
  return {
    near: NEAR, surface: SURFACE, leak: LEAK,
    anchoredEnt: anchoredEnt, members: members, sealed: sealed, openLeaks: openLeaks,
    stabilize: stabilize, findTarget: findTarget, capture: capture,
    aboveSurface: function (p) { return p.r === NEAR && SURFACE.indexOf(p.c) >= 0; },
    freeSurface: function (api) { return SURFACE.filter(function (c) { return !api.at(c, NEAR); }).length; }
  };
};
