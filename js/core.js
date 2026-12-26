// Physics, upgrades, vehicles and the list of giants. No graphics in here,
// tools/bot.js plays these same rules in the browser to check the difficulty.
(function (root) {
  const G = 14; // gravity, m/s²
  const BIG = 3; // the ramp is this many times bigger than the plan below, and everything on it moves this much faster

  const GIANTS = [
    { id: 'cash',   name: 'Captain Cash',   h: 34,  x: 200,  line: 'He will give you a million coins. If you get past him.' },
    { id: 'duck',   name: 'Quackzilla',     h: 50,  x: 800,  line: 'Bath time is over.' },
    { id: 'gnome',  name: 'Gnorman',        h: 70,  x: 1650,  line: 'Someone overwatered the garden gnome.' },
    { id: 'zombie', name: 'Big Ned',        h: 95,  x: 4100, line: 'Rush hour did this to him.' },
    { id: 'banana', name: 'Bananakong',     h: 130, x: 7000, line: 'Nobody slips past him.' },
    { id: 'robot',  name: 'Megabolt 9000',  h: 170, x: 10600, line: 'Built to help around the house. The house is gone.' },
    { id: 'dino',   name: 'Gary the Kaiju', h: 215, x: 14700, line: 'He just wants to use the crosswalk.' },
    { id: 'mimic',  name: 'Chompers',       h: 270, x: 19600, line: 'Never open a treasure chest with legs.' },
    { id: 'astro',  name: 'Major Tim',      h: 340, x: 25100, line: 'One small step, right on top of you.' },
    { id: 'king',   name: 'King Cash',      h: 440, x: 31500, line: 'The Captain came back. In solid gold.' },
  ];

  // pace: how briskly it runs down the ramp. sky: metres up it can reach, with no upgrades and with all of them.
  const CARS = [
    { id: 'hatch',   name: 'Rusty Hatch',     price: 0,     need: 0, power: 1,    mass: 1,   air: 1,    spin: 1,    nitro: 1, pace: 0.6, sky: [1500, 4000] },
    { id: 'van',     name: 'Blue Roadster',   price: 1200,  need: 1, power: 1.16, mass: 1.1, air: 0.95, spin: 1.1,  nitro: 1.1, pace: 0.68, sky: [4500, 11000] }, // id kept from the old van so saved games still load
    { id: 'monster', name: 'Monster Pickup',  price: 4000,  need: 2, power: 1.28, mass: 3,   air: 1.1,  spin: 0.85, nitro: 1.15, pace: 0.74, sky: [8000, 20000] },
    { id: 'muscle',  name: "Muscle '69",      price: 8000, need: 3, power: 1.48, mass: 1.8, air: 0.9,  spin: 1.1,  nitro: 1.2, pace: 0.82, sky: [15000, 36000] },
    { id: 'wedge',   name: 'Night Wedge',     price: 14000, need: 4, power: 1.6,  mass: 1.4, air: 0.75, spin: 1.2,  nitro: 1.25, pace: 0.9, sky: [26000, 62000] },
    { id: 'super',   name: 'Formula Racer',   price: 22000, need: 5, power: 1.7,  mass: 1.3, air: 0.7,  spin: 1.3,  nitro: 1.3, pace: 1, sky: [42000, 100000] },
    { id: 'phantom', name: 'Phantom',         price: 32000, need: 6, power: 1.84, mass: 1.8, air: 0.62, spin: 1.25, nitro: 1.45, pace: 1, sky: [65000, 160000] },
    { id: 'rocket',  name: 'Star Fighter',    price: 50000, need: 8, power: 1.95, mass: 2,   air: 0.55, spin: 1.2,  nitro: 1.7, pace: 1, sky: [110000, 230000] },
    { id: 'midas',   name: 'Phantom Midas',   price: 80000, need: 9, power: 2.15, mass: 2.4, air: 0.5,  spin: 1.4,  nitro: 1.8, pace: 1, sky: [170000, 300000] },
  ];

  const UPGRADES = [
    { id: 'engine', name: 'Engine', base: 110, grow: 2.05, note: 'More pull down the ramp' },
    { id: 'ramp',   name: 'Ramp',   base: 140, grow: 2.05, note: 'Start from higher up' },
    { id: 'nitro',  name: 'Nitro',  base: 120, grow: 2.05,  note: 'Longer, stronger burn' },
    { id: 'wings',  name: 'Wings',  base: 130, grow: 2.05,  note: 'Less drag, more lift' },
    { id: 'armor',  name: 'Springs', base: 100, grow: 2.05,  note: 'Higher bounces' },
    { id: 'magnet', name: 'Magnet', base: 70, grow: 1.9,  note: 'Pull coins from afar' },
  ];
  const MAX = 12;
  const cost = (u, lvl) => Math.round(u.base * Math.pow(u.grow, lvl) / 5) * 5;

  // Missions: reach n of a stat in a single run. n and pay grow with the level you are on.
  const MISSIONS = [
    { k: 'flips', t: 'Do {n} flips', n: l => 2 + l }, { k: 'rolls', t: 'Do {n} barrel rolls', n: l => 2 + l },
    { k: 'rings', t: 'Fly through {n} speed rings', n: l => l < 4 ? 1 : 2 }, { k: 'smash', t: 'Smash {n} props', n: l => 2 + (l >> 1) },
    { k: 'coins', t: 'Grab {n} coins', n: l => 25 + l * 7 }, { k: 'perfect', t: 'Nail a perfect launch', n: () => 1 },
    { k: 'air', t: 'Stay airborne for {n} seconds', n: l => 9 + l * 3 }, { k: 'top', t: 'Hit {n} km/h', n: l => 500 + l * 250 },
    { k: 'pads', t: 'Hit all 3 boost pads', n: () => 3 }, { k: 'clean', t: 'Make a clean landing', n: () => 1 },
    { k: 'chain', t: 'Build a stunt chain of {n}', n: l => 4 + (l >> 1) },
    { k: 'springs', t: 'Bounce on {n} springs', n: l => 2 + (l >> 2) }, { k: 'meet', t: 'Meet {n} sky visitors', n: l => l < 5 ? 1 : 2, need: 3 }, { k: 'ko', t: 'Knock down {n} giants', n: l => l < 4 ? 1 : 2 }, { k: 'meteor', t: 'Go full meteor {n} times', n: l => l < 4 ? 1 : 2 }, { k: 'gift', t: 'Open {n} mystery gifts', n: l => l < 3 ? 1 : 2 }, { k: 'back', t: 'Bat a throw back at a giant', n: () => 1, need: 2 }, { k: 'moon', t: 'Bounce off the Moon', n: () => 1, need: 5 }, { k: 'high', t: 'Climb {n} m high', n: l => Math.round(4 * Math.pow(1.7, l)) * 100 }, { k: 'mega', t: 'Ride {n} sky boosters', n: l => l < 4 ? 1 : 2 }, { k: 'mo', t: 'Reach momentum {n}', n: l => Math.min(9, 4 + (l >> 1)) }, { k: 'power', t: 'Grab {n} power-ups', n: l => l < 3 ? 1 : 2 }, { k: 'head', t: 'Bounce off a giant\'s head', n: () => 1 },
  ];
  function fillMissions(s) {
    s.missions = (s.missions || []).filter(m => MISSIONS.some(d => d.k === m.k));
    while (s.missions.length < 3) { const l = MISSIONS.filter(d => !s.missions.some(m => m.k === d.k) && d.k !== s.lastM && !(d.k === 'head' && s.cleared < 1) && !(d.need > s.cleared)), d = l[Math.floor(Math.random() * l.length)], n = d.n(s.cleared); s.missions.push({ k: d.k, n, pay: Math.round(60 * Math.pow(1.5, s.cleared) / 10) * 10 }); }
    return s.missions;
  }
  const missionText = m => MISSIONS.find(d => d.k === m.k).t.replace('{n}', m.n).replace(m.n === 1 ? /s$/ : /$^/, '');

  // Run cards: pick one of three before every run. need: giants cleared before it can turn up.
  const CARDS = [
    { id: 'moon', name: 'Moon gravity', t: 'Everything floats. Fall a third slower.', c: '#8ea2ff', need: 0 }, { id: 'hot', name: 'Hot start', t: 'Leave the ramp with momentum already building.', c: '#ff6a13', need: 0 },
    { id: 'coin', name: 'Coin rush', t: 'Every coin pays double.', c: '#ffd21f', need: 0 },
    { id: 'tank', name: 'Big tank', t: 'Twice the nitro.', c: '#31e3ff', need: 0 }, { id: 'life', name: 'Lucky charm', t: 'Survive two wipeouts.', c: '#59e07a', need: 0 },
    { id: 'spring', name: 'Super springs', t: 'Springs throw you 40% higher.', c: '#22b8e6', need: 1 }, { id: 'gift', name: 'Gift party', t: 'Mystery gifts everywhere.', c: '#b06bff', need: 1 },
    { id: 'big', name: 'Big rig', t: 'A double-size car that flattens anything near it.', c: '#e8262d', need: 2 }, { id: 'fire', name: 'Long burn', t: 'Meteor mode lasts twice as long.', c: '#ff8a1f', need: 2 },
    { id: 'sky', name: 'Sky pass', t: 'One more climb up the boosters.', c: '#5b7bff', need: 3 }, { id: 'glass', name: 'Glass cannon', t: 'Launch 25% faster, but coins pay half.', c: '#ff3fa4', need: 3 },
  ];
  const newSave = () => ({ v: 1, coins: 0, cleared: 0, best: 0, high: 0, runs: 0, car: 'hatch', owned: ['hatch'],
    up: { engine: 0, ramp: 0, nitro: 0, wings: 0, armor: 0, magnet: 0 }, mute: false, music: false, seen: 0, missions: [], paint: {}, glow: 1, bombs: { big: 1, nuke: 0, mega: 0, tsar: 0 }, found: 0 }); // everyone starts with one free Big Bomb

  function stats(s) {
    const c = CARS.find(k => k.id === s.car) || CARS[0], u = s.up;
    return {
      car: c, kick: .8 + 2.54 * CARS.indexOf(c) / (CARS.length - 1), // extra shove at the lip: with BIG this makes 10x for the fastest car, while the first one just rolls off
      pace: c.pace, sky: c.sky[0] + (c.sky[1] - c.sky[0]) * Object.values(u).reduce((a, b) => a + b, 0) / (UPGRADES.length * MAX),
      H: 46 + u.ramp * 13,
      acc: (3.4 + u.engine * 2) * c.power,
      nitroT: 0.6 + u.nitro * 0.18,
      nitroA: (15 + u.nitro * 3) * c.nitro,
      drag: 0.00016 * c.air * Math.pow(0.92, u.wings),
      glide: u.wings * 0.00002,
      tough: c.mass * (1 + u.armor * 0.3),
      spring: 42 + u.armor * 5, // spring bounce speed, m/s
      topV: 75 + u.engine * 11 + u.ramp * 5,
      magnet: 4.5 + u.magnet * 1.1,
      spin: 5 * c.spin,
    };
  }

  // Ramp: flat deck, roll over the edge, steep drop, big curve, then a straight climb to the lip at x = 0.
  function buildRamp(H) {
    const down = -0.86, up = 0.6, R = 26 + H * 0.42, r0 = 16, low = 1.5, deck = 34, climb = 24 + H * 0.3;
    const lip = low + R * (1 - Math.cos(up)) + climb * Math.sin(up);
    const straightDrop = H - low - (r0 + R) * (1 - Math.cos(down));
    const seg = [[deck, 0, 0], [r0 * -down, 0, down], [Math.max(0, straightDrop) / Math.sin(-down), down, down], [R * (up - down), down, up], [climb, up, up]];
    const pts = []; let x = 0, y = H, s = 0; const ds = 0.5;
    for (const [len, a, b] of seg) {
      const n = Math.max(1, Math.round(len / ds)), d = len / n;
      for (let i = 0; i < n; i++) {
        const th = a + (b - a) * (i + 0.5) / n;
        pts.push({ x, y, th, s }); x += Math.cos(th) * d; y += Math.sin(th) * d; s += d;
      }
    }
    pts.push({ x, y, th: up, s });
    const ox = x, oy = y - lip;
    for (const p of pts) { p.x = (p.x - ox) * BIG; p.y = (p.y - oy) * BIG; p.s *= BIG; }
    return { pts, L: s * BIG, lip: lip * BIG, H: H * BIG, up, x0: pts[0].x };
  }
  function rampAt(r, s) {
    const p = r.pts; let lo = 0, hi = p.length - 1;
    if (s <= 0) return p[0]; if (s >= r.L) return p[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].s <= s) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], t = (s - a.s) / (b.s - a.s || 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, th: a.th + (b.th - a.th) * t, s };
  }

  // c: car state {s,v,x,y,z,vx,vy,vz,pitch,w,fuel}
  function stepRamp(c, st, ramp, gas, nitro, dt) {
    const p = rampAt(ramp, c.s), q0 = BIG * st.pace, u = c.v / q0;
    let a = -G * Math.sin(p.th) - st.drag * u * u - 0.4;
    // Turbo spools up while you stay on the gas, and punches hardest on the climb.
    c.turbo = gas ? Math.min(1, c.turbo + dt / 3.4) : Math.max(0, c.turbo - dt * 1.6);
    if (gas) a += st.acc * (0.75 + 1.05 * c.turbo + (p.th > 0.1 ? 0.9 * c.turbo : 0)) / (1 + u / 320);
    if (nitro && c.fuel > 0) { a += st.nitroA; c.fuel -= dt; }
    c.v = Math.max(0, c.v + a * q0 * st.pace * dt); c.s += c.v * dt;
    const q = rampAt(ramp, c.s);
    c.x = q.x; c.y = q.y; c.pitch = q.th;
    return c.s >= ramp.L;
  }
  const TIMING = [
    { max: 0.055, name: 'PERFECT', mul: 1.14 },
    { max: 0.13, name: 'GREAT', mul: 1.09 },
    { max: 0.26, name: 'GOOD', mul: 1.05 },
  ];
  const judge = t => TIMING.find(k => Math.abs(t) <= k.max) || null;

  const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };

  function stepAir(c, st, flip, nitro, dt) {
    const v = Math.hypot(c.vx, c.vy) || 1e-6, dir = Math.atan2(c.vy, c.vx);
    const aoa = wrap(c.pitch - dir), ux = c.vx / v, uy = c.vy / v;
    const side = Math.abs(Math.sin(aoa));
    const drag = st.drag * (1 + side * 1.6) * v * v;
    let ax = -ux * drag, ay = -uy * drag * (c.vy < 0 || c.climb ? .12 : 1) - G; // falling barely slows: the car keeps gaining speed on the way down
    if (!c.crashed && Math.abs(aoa) < 1.2 && aoa > 0) {
      const lift = Math.min(0.62 * G, st.glide * v * v * Math.sin(Math.min(aoa * 2.2, Math.PI / 2)));
      ax += -uy * lift; ay += ux * lift;
    }
    if (nitro && c.fuel > 0 && !c.crashed) {
      ax += Math.cos(c.pitch) * st.nitroA; ay += Math.sin(c.pitch) * st.nitroA; c.fuel -= dt;
    }
    if (!c.crashed) {
      if (flip) c.w += (flip * st.spin - c.w) * Math.min(1, 9 * dt);
      else { const e = wrap(dir * 0.75 - c.pitch); c.w += (e * 2.2 - c.w) * Math.min(1, 4 * dt); }
    }
    c.pitch += c.w * dt;
    c.vx += ax * dt; c.vy += ay * dt; c.x += c.vx * dt; c.y += c.vy * dt;
  }

  // Wheels or roof touch the ground. Returns 'clean' | 'rough' | 'crash' | 'bounce' | 'roll'
  function touchGround(c) {
    const e = Math.abs(wrap(c.pitch)), hit = -c.vy; c.y = 0;
    if (c.crashed) {
      if (hit > 5) { c.vy = Math.min(30, hit * 0.38); c.vx *= 0.72; c.w = -c.vx * 0.12 - 1; return 'bounce'; }
      c.vy = 0; return 'roll';
    }
    if (e > 1.0) { c.crashed = true; c.vy = Math.min(48, hit * 0.42); c.vx *= 0.6; c.w = -4 - Math.random() * 4; return 'crash'; }
    const clean = e < 0.42;
    c.vx *= clean ? 0.94 : 0.72;
    c.vy = hit > 9 ? hit * (clean ? 0.2 : 0.3) : 0; c.w = 0;
    c.pitch = wrap(c.pitch) * 0.3;
    return clean ? 'clean' : 'rough';
  }
  function stepGround(c, dt) {
    const s = Math.sign(c.vx), a = c.crashed ? 15 + 0.5 * Math.abs(c.vx) : 9 + 0.3 * Math.abs(c.vx);
    c.vx = Math.abs(c.vx) <= a * dt ? 0 : c.vx - s * a * dt;
    c.x += c.vx * dt;
    if (c.crashed) { // settle on wheels, roof or side
      const t = Math.round(c.pitch / Math.PI) * Math.PI; c.pitch += (t - c.pitch) * Math.min(1, 6 * dt);
    } else c.pitch += (0 - c.pitch) * Math.min(1, 10 * dt);
  }

  function newCar(st) { return { s: 8, v: 40 * (1 - st.pace), turbo: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, pitch: 0, w: 0, roll: 0, wr: 0, fuel: st.nitroT, crashed: false }; }

  // A very fast launch is flown as a blast: full speed off the lip, easing to nothing at the top. dy: climb, T: seconds.
  function launchClimb(vy) { if (vy < 220) return null; const dy = 2000 + 3.4 * (vy - 220); return { dy, T: 2 * dy / vy }; }

  // Flight path with no help from the player; used to lay coins where you will really be.
  function predict(save, mul, nitro) {
    const st = stats(save), ramp = buildRamp(st.H), c = newCar(st), dt = 1 / 60, path = [];
    let n = 0; while (!stepRamp(c, st, ramp, true, false, dt) && n++ < 6000);
    c.v *= mul * st.kick; c.vx = c.v * Math.cos(ramp.up); c.vy = c.v * Math.sin(ramp.up);
    const v0 = c.v, up = launchClimb(c.vy); n = 0; c.y = ramp.lip;
    if (up) for (let t = 0; t < up.T; t += dt) { c.vy = 2 * up.dy / up.T * (1 - t / up.T); c.vx += (90 - c.vx) * .45 * dt; c.x += c.vx * dt; c.y += c.vy * dt; path.push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy }); }
    while (c.y > 0 && n++ < 6000) { stepAir(c, st, 0, nitro, dt); path.push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy }); }
    return { path, v0, range: c.x, ramp, st };
  }

  const pay = {
    dist: x => Math.round(Math.max(0, x) * 0.22),
    high: y => Math.round(Math.min(y, 5000) * 0.15 + Math.min(55000, Math.max(0, y - 5000)) * 0.04 + Math.max(0, y - 60000) * 0.01),
    coin: zone => Math.round(1 + zone * 0.5),
    first: i => Math.round(140 * Math.pow(1.5, i) / 10) * 10,
    again: i => 10 + i * 20,
  };

  const api = { BIG, launchClimb, CARDS, MISSIONS, fillMissions, missionText, G, GIANTS, CARS, UPGRADES, MAX, cost, newSave, stats, buildRamp, rampAt, stepRamp, stepAir, touchGround, stepGround, newCar, predict, judge, TIMING, wrap, pay };
  if (typeof module !== 'undefined') module.exports = api; else root.CORE = api;
})(this);
