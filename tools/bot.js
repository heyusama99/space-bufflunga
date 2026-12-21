// Paste in the browser console (or inject) to auto-play: botPlay(runs, skill)
window.botPlay = (N, k) => {
  const C = CORE, out = []; let since = 0; GAME.setPaused(false);
  for (let r = 0; r < N && GAME.save.cleared < 10; r++) {
    const before = GAME.save.cleared, coins0 = GAME.save.coins; { const l = CORE.CARDS.filter(q => q.need <= GAME.save.cleared); GAME.drive(k.card || (GAME.save.runs ? l[Math.floor(Math.random() * l.length)].id : undefined)); } const K = GAME.keys, miss = (Math.random() - .5) * 2 * k.err; let n = 0, lane = 0, bad = false;
    while (GAME.mode !== 'done' && n++ < 24000) {
      const c = GAME.c, m = GAME.mode; K.L = K.R = false; if (![c.x, c.y, c.vx, c.pitch].every(isFinite)) { bad = true; break; }
      if (m === 'ramp') { K.U = true; const t = (GAME.ramp.L - c.s) / Math.max(5, c.v); if (t < .03 + Math.abs(miss) && !GAME.g.judged) { GAME.down('X'); K.X = false; } }
      if (m === 'air' && !c.crashed) { K.U = K.D = K.X = false; if (c.fuel > 0 && (c.vy > -2 || c.y > 40)) GAME.down('X');
        const tl = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 28 * c.y))) / 14; if (k.flip && tl > 2.4 && c.fuel <= .05) GAME.down('D'); else if (C.wrap(c.pitch) < -.1 && tl < 1.6) GAME.down('D'); else if (C.wrap(c.pitch) > .4 && tl < 1.6) GAME.down('U'); }
      if (k.steer && m === 'air' && GAME.g.mark) { const z = GAME.g.mark.z - c.z; if (Math.abs(z) > 3) K[z > 0 ? 'R' : 'L'] = true; }
      if (k.slam && m === 'air' && c.y < 25 && c.vy < -8 && GAME.g.slams) GAME.startSlam();
      GAME.frame(1 / 60, false);
    }
    for (const q in K) K[q] = false; since++; const g = GAME.g, s = GAME.save;
    out.push({ r: s.runs, lv: s.cleared, d: Math.round(g.best), earn: s.coins - coins0, crash: GAME.c.crashed, hit: g.hitGiant, t: Math.round(g.t), tr: g.trick, hi: Math.round(g.high), mo: g.moTop, mg: g.megaN, card: g.card, st: { ...g.s }, sm: g.smash, co: g.coins, n, bad });
    for (;;) { const nc = C.CARS.find(x => !s.owned.includes(x.id) && x.need <= s.cleared); if (nc && s.coins >= nc.price) { s.coins -= nc.price; s.owned.push(nc.id); s.car = nc.id; continue; }
      const u = C.UPGRADES.filter(u => s.up[u.id] < C.MAX).map(u => ({ u, c: C.cost(u, s.up[u.id]) * (/armor|magnet/.test(u.id) ? 2 : 1) })).sort((a, b) => a.c - b.c)[0]; if (u && s.coins >= u.c) { s.coins -= C.cost(u.u, s.up[u.u.id]); s.up[u.u.id]++; } else break; }
  }
  GAME.setPaused(true); return out;
};
window.botReport = () => { const R = {}; SND.mute(true); for (const [n, k] of [['strong', { err: .1, flip: true, slam: 1, steer: 1 }], ['avg', { err: .25 }], ['avg slam', { err: .25, slam: 1, steer: 1 }], ['weak', { err: .6 }]]) { GAME.save = CORE.newSave(); const o = botPlay(130, k), by = {}; o.forEach((q, i) => { const b = i ? o[i - 1].lv : 0; by[b] = (by[b] || 0) + 1; }); R[n] = [o.length, GAME.save.cleared, Object.entries(by).join(' '), o.filter(q => q.bad || q.n >= 24000).length + ' stuck', Math.round(o.reduce((a, q) => a + q.t, 0) / 60) + 'min', GAME.save.car, Object.values(GAME.save.up).join('/'), 'first ' + o[0].d, 'max ' + Math.max(...o.map(q => q.d)), 'runs ' + o.slice(0, 30).map(q => `${q.d}/${q.hi}h/${q.mo}m/${q.mg}b/${q.t}s`).join(' ')].join(' | '); } return JSON.stringify(R, null, 1); };
