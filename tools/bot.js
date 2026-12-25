// Paste in the browser console (or inject) to auto-play: botPlay(runs, skill)
window.botPlay = (N, k) => { HEIGHTS.ready(); GAME.save.mute = true;
  const C = CORE, out = []; let since = 0; GAME.setPaused(false);
  for (let r = 0; r < N && GAME.save.cleared < 10 && !(k.until && performance.now() > k.until); r++) {
    const before = GAME.save.cleared, coins0 = GAME.save.coins; { const l = CORE.CARDS.filter(q => q.need <= GAME.save.cleared); GAME.drive(k.card || (GAME.save.runs ? l[Math.floor(Math.random() * l.length)].id : undefined)); } const K = GAME.keys, miss = (Math.random() - .5) * 2 * k.err; let n = 0, lane = 0, bad = false;
    while (GAME.mode !== 'done' && n++ < 24000) {
      if (k.until && performance.now() > k.until) { GAME.endRun(); break; } const c = GAME.c, m = GAME.mode; K.L = K.R = false; if (![c.x, c.y, c.vx, c.pitch].every(isFinite)) { bad = true; break; }
      if (m === 'ramp') { K.U = true; const t = (GAME.ramp.L - c.s) / Math.max(5, c.v); if (t < .03 + Math.abs(miss) && !GAME.g.judged) { GAME.down('X'); K.X = false; } }
      if (m === 'air' && !c.crashed) { K.U = K.D = K.X = false; if (c.fuel > 0 && (c.vy > -2 || c.y > 40)) GAME.down('X');
        const tl = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 28 * c.y))) / 14; if (k.flip && tl > 2.4 && c.fuel <= .05) GAME.down('D'); else if (C.wrap(c.pitch) < -.1 && tl < 1.6) GAME.down('D'); else if (C.wrap(c.pitch) > .4 && tl < 1.6) GAME.down('U'); }
      if (m === 'air') { K.E = false; if (k.steer && GAME.g.grab) GAME.down('E'); } if (k.steer && m === 'air' && (GAME.g.mark || GAME.g.hole)) { const z = (GAME.g.hole || GAME.g.mark).z - c.z; if (Math.abs(z) > 3) K[z > 0 ? 'R' : 'L'] = true; }
      GAME.frame(1 / 60, false);
    }
    for (const q in K) K[q] = false; since++; const g = GAME.g, s = GAME.save;
    out.push({ r: s.runs, lv: s.cleared, d: Math.round(g.best), earn: s.coins - coins0, crash: GAME.c.crashed, hit: g.hitGiant, t: Math.round(g.t), tr: g.trick, hi: Math.round(g.high), mo: g.moTop, mg: g.megaN, card: g.card, st: { ...g.s }, sm: g.smash, co: g.coins, n, bad });
    for (;;) { const nc = C.CARS.find(x => !s.owned.includes(x.id) && x.need <= s.cleared); if (nc && s.coins >= nc.price) { s.coins -= nc.price; s.owned.push(nc.id); s.car = nc.id; continue; }
      const u = C.UPGRADES.filter(u => s.up[u.id] < C.MAX).map(u => ({ u, c: C.cost(u, s.up[u.id]) * (/armor|magnet/.test(u.id) ? 2 : 1) })).sort((a, b) => a.c - b.c)[0]; if (u && s.coins >= u.c) { s.coins -= C.cost(u.u, s.up[u.u.id]); s.up[u.u.id]++; } else break; }
  }
  GAME.setPaused(true); return out;
};
window.botReport = () => { const R = {}; SND.mute(true); for (const [n, k] of [['strong', { err: .1, flip: true, steer: 1 }], ['avg', { err: .25 }], ['avg steer', { err: .25, steer: 1 }], ['weak', { err: .6 }]]) { GAME.save = CORE.newSave(); const o = botPlay(130, k), by = {}; o.forEach((q, i) => { const b = i ? o[i - 1].lv : 0; by[b] = (by[b] || 0) + 1; }); R[n] = [o.length, GAME.save.cleared, Object.entries(by).join(' '), o.filter(q => q.bad || q.n >= 24000).length + ' stuck', Math.round(o.reduce((a, q) => a + q.t, 0) / 60) + 'min', GAME.save.car, Object.values(GAME.save.up).join('/'), 'first ' + o[0].d, 'max ' + Math.max(...o.map(q => q.d)), 'runs ' + o.slice(0, 30).map(q => `${q.d}/${q.hi}h/${q.mo}m/${q.mg}b/${q.t}s`).join(' ')].join(' | '); } return JSON.stringify(R, null, 1); };

// Physics table: how high each bomb, warp hole and bounce goes, how long the run lasts, and that it ends.
window.flightTest = () => { const rows = [], run = (name, start) => { toAir(); GAME.g.climbs = 99; GAME.g.guestT = 1e9; const st = start(), t0 = GAME.g.t; let hi = 0, tHi = 0, vmin = 0, n = 0; while (GAME.mode !== 'done' && n++ < 30000) { const c = GAME.c; if (st) st(); if (c.y > hi) { hi = c.y; tHi = GAME.g.t; } vmin = Math.min(vmin, c.vy); GAME.frame(1 / 60, false); if (![c.x, c.y, c.vx].every(isFinite)) return rows.push(name + ' NaN'); } rows.push(`${name}: top ${Math.round(hi)} m after ${(tHi - t0).toFixed(1)} s, fastest fall ${Math.round(-vmin)} m/s, run ${GAME.g.t.toFixed(0)} s, went ${Math.round(GAME.g.best)} m, coins ${GAME.save.coins - 99999}${n >= 30000 ? ' STUCK' : ''}`); };
  const flat = () => { GAME.g.holed = 2; GAME.g.mooned = true; }; for (const b of HEIGHTS.BOMBS) run(b.id, () => { flat(); GAME.dropBomb(b.id); });
  for (const b of HEIGHTS.BOMBS) for (const v of [0, 200, 400]) run(b.id + ' while rising at ' + v, () => { flat(); GAME.c.y = 800; GAME.c.vy = v; GAME.dropBomb(b.id); });
  run('big, then nuke', () => { flat(); GAME.dropBomb('big'); let d = 0; return () => { if (!d && GAME.g.blast && GAME.g.blast.t > 1.2) { d = 1; GAME.dropBomb('nuke'); } }; });
  run('hole 1', () => { flat(); GAME.c.y = 1500; GAME.enterHole(0); GAME.g.holed = 2; }); run('hole 2', () => { flat(); GAME.c.y = 60000; GAME.enterHole(1); });
for (const y of [100, 400, 5000, 100000]) run('fall from ' + y, () => { flat(); GAME.c.y = y; GAME.c.vy = 0; GAME.g.top = y; let was = -1; return () => { const v = GAME.c.vy; if (was < -20 && v > 0 && rows.length < 99) rows.push('   bounce to ' + Math.round(GAME.g.blast ? GAME.g.blast.top : GAME.c.y + v * v / 28)); was = v; }; }); return rows.join('\n'); };
