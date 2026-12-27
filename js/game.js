// Game loop, input, camera, collisions, tricks, garage and results.
{
  const C = CORE, $ = id => document.getElementById(id), T = THREE, KEY = 'giant-leap-v2';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rr = (a, b) => a + Math.random() * (b - a), fmt = n => Math.round(n).toLocaleString('en-US');
  let save = C.newSave();
  const load = d => { if (d && d.up) save = Object.assign(C.newSave(), d, { up: Object.assign(C.newSave().up, d.up) }); };
  try { load(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  if (!C.CARS.some(x => x.id === save.car)) save.car = 'hatch'; C.fillMissions(save);
  const PAINTS = ['#b00d24', '#e09a12', '#0c6fd1', '#0e9f6e', '#5b1fd6', '#e8ecf2', '#16181f'], GLOWS = ['', '#31e3ff', '#ff3fa4', '#8dff3a', '#ffb01f', '#b06bff'];
  let real = null; // during a test drive the true save waits here and nothing is written
  let sandbox = false; // Test mode: everything is free on a copy of the save
  const owns = id => sandbox || (real || save).owned.includes(id);
  function setSandbox(on) {
    if (on === sandbox) return; if (real && !sandbox) endTrial(); sandbox = on;
    if (on) { real = save; save = JSON.parse(JSON.stringify(real)); save.owned = C.CARS.map(k => k.id); if (view) save.car = view; } else endTrial();
  }
  function startTrial(id) { if (!real) real = save; save = JSON.parse(JSON.stringify(real)); save.car = id; for (const k in save.up) save.up[k] = Math.max(8, save.up[k]); }
  function endTrial() { if (real && !sandbox) { real.mute = save.mute; real.music = save.music; save = real; real = null; } }
  const store = () => { if (real) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

  const W = WORLD.create($('c')), cam = W.cam, LANE = W.LANE;
  const fire = MODELS.fireball(); W.scene.add(fire); const cars = {}; let model = null, view = save.car;
  function showCar(id) { if (model) W.scene.remove(model.root); model = cars[id] || (cars[id] = MODELS.car(id)); model.tilt.rotation.order = 'ZXY'; if (model.paint) { model.paint.color.set(save.paint[id] || (id === 'midas' ? PAINTS[1] : id === 'wedge' ? PAINTS[4] : PAINTS[0])); } model.under.visible = !!GLOWS[save.glow]; if (GLOWS[save.glow]) model.under.material.color.set(GLOWS[save.glow]); W.scene.add(model.root); const w = save.up.wings / C.MAX; model.wings.visible = w > 0; model.wings.scale.set(.6 + w * .6, 1, .45 + w * .85); }

  // ---------- state
  let mode = 'home', paused = false, st, ramp, pads, c, g = {}, time = 0, slow = 1, shake = 0, fov = 60;
  const dir = new T.Vector2(1, 0), look = new T.Vector3(), eye = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3();
  const keys = {}; let fresh = {};
  const props = []; // pooled props in the world
  const zi = () => W.zoneAt(c.x).i;

  const level = () => Object.values(save.up).reduce((a, b) => a + b, 0) / (6 * C.MAX); // 0 to 1 over all upgrades
  let deal = null; // the run card in play
  const tired = () => 1 / (1 + Math.pow(Math.max(0, g.t - 65 - 30 * g.lv - (g.bonusT || 0)) / 20, 2)), spent = () => tired() < .25; // very long runs lose their bounce; bombs and warp holes buy more time
  const soft = H => { H *= tired(); if (H < 4000) return H; g.hiB = (g.hiB || 0) + 1; return 4000 + (H - 4000) * .3 * Math.pow(.5, g.hiB - 1); }; // bounces from extreme heights lose more each time, so a run still ends
  const vib = p => { if (touch && navigator.vibrate && !calm && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch (e) {} };
  function setup() { // fresh attempt on the current upgrades
    st = C.stats(save); ramp = C.buildRamp(st.H); pads = W.setRamp(ramp); c = C.newCar(st); const p = C.rampAt(ramp, c.s); c.x = p.x; c.y = p.y;
    g = { coins: 0, coinN: 0, trick: 0, bank: 0, tricks: 0, smash: 0, smashN: 0, best: 0, flip: 0, roll: 0, air: 0, idle: 0, gear: 1, shift: 0, kick: 0, full: false, s: {}, chain: 0, chainT: 0, ko: {}, seen: {}, lap: {}, first: {}, extra: 0, sky: 2, road: 60, piece: 0, nextGiant: 1e9, sprung: 0, guestT: 2.5, seedT: 6, met: {}, life: 0, dbl: 0, ghost: 0, done: {}, judged: false, perfect: false, passed: {}, newly: [], bonk: 0, mo: 0, moL: 0, moT: 0, moTop: 0, push: null, mark: null, megaT: .8, megaN: 0, rung: -1, climbs: 0, rockets: 1 + Math.floor(level() * 3), lv: level(), moMax: Math.min(10, 4 + Math.round(level() * 9)), rides: 1 + Math.floor(level() * 2.5), high: 0, mile: 0, drag0: st.drag, top0: st.topV, nit0: st.nitroA, landed: false, maxY: 0, t: 0, hitGiant: null, lipT: 0 };
    Object.assign(g, { card: deal, cl0: save.cleared, meteor: 0, metCool: 4, big: 0, tiny: 0, size: 1, shots: [], shotT: 0, blast: null, fuse: null, boomT: 0, hole: null, luck: [(save.found || 0) < 7 || Math.random() < .75, (save.found || 0) < 11 || Math.random() < .65], holeT: 1, holed: 0, layer: -1, layerTop: -1, hiB: 0, tun: 0, tunI: 0, grab: 0, moon: null, mooned: false, rec: false, giftT: 5, axis: 0, auto: null });
    if (deal === 'tank') { st.nitroT *= 2; c.fuel = st.nitroT; } if (deal === 'life') g.life = 2; if (deal === 'sky') g.rides++; if (moonM) moonM.visible = false; shotPool.forEach(q => { q.g.visible = false; }); BOMBS.forEach(b => { HEIGHTS.bomb(b.id).visible = false; }); HEIGHTS.calm();
    fresh = {}; slow = 1; dir.set(1, 0); W.giants.forEach(q => q.stand()); dropGuest(); layout(); showCar(save.car); place(0);
  }

  const groundMix = ['crate', 'cone', 'pins', 'barrel', 'crate', 'donut', 'bear', 'bot', 'barrel', 'barrier'];
  const pool = {};
  function take(kind) { const l = pool[kind] || (pool[kind] = []); let p = l.find(o => !o.use); if (!p) { p = { kind, d: MODELS.props[kind], m: MODELS.prop(kind) }; W.scene.add(p.m); l.push(p); } p.use = true; p.dead = p.gone = false; p.fly = null; props.push(p); return p; }
  const nearGiant = (x, pad) => W.giants.some(q => Math.abs(q.def.x - x) < q.r * 1.15 + (pad || 8));
  const lay = (k, x, y, z) => { const p = take(k); p.x = x; p.y = y; p.z = z; p.m.position.set(x, y, z); p.m.rotation.set(0, 0, 0); p.m.rotation.y = p.d.bounce || p.d.ring || p.d.mega || p.d.hole ? 0 : rr(-.5, .5); p.m.visible = false; return p; };
  const any = l => l[Math.floor(Math.random() * l.length)];
  const coin = (x, y, z) => { if (W.coins.length < W.NC) W.coins.push({ x, y: Math.max(1.8, y), z }); };
  // Road set pieces. Each gets a start x and returns how much road it used.
  const PIECES = [
    x => { for (let i = 0; i < 3; i++) lay(any(groundMix), x + i * rr(20, 28), 0, rr(-LANE + 1, LANE - 1)); return 80; }, // scatter
    x => { for (let i = 0; i < 3; i++) lay('crate', x + 6, 0, -8 + i * 8); return 30; }, // crate wall
    x => { for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) lay('pins', x + i * 8, 0, (j - i / 2) * 8); return 50; }, // cupcake bowling
    x => { for (let i = 0; i < 4; i++) { const z = i % 2 ? 7 : -7; lay('cone', x + i * 18, 0, z); coin(x + i * 18 + 6, 1.8, -z); } return 80; }, // slalom
    x => { const z = rr(-7, 7); for (let i = 0; i < 2; i++) lay('barrel', x + i * 16, 0, z + rr(-3, 3)); return 60; }, // barrel run
    x => { for (let i = 0; i < 2; i++) { lay('donut', x + i * 26, 0, i % 2 ? 6 : -6); for (let j = 0; j < 4; j++) coin(x + i * 26 + j * 4, 1.8, i % 2 ? -5 : 5); } return 60; }, // donuts
    x => { for (let i = 0; i < 2; i++) lay(i % 2 ? 'bot' : 'barrier', x + i * 22, 0, rr(-10, 10)); return 52; }, // roadblock
    x => { lay('bear', x, 0, rr(-6, 6)); for (let j = 0; j < 8; j++) coin(x + 26 + j * 4, 1.8 + Math.sin(j / 7 * 3.14) * 5, 0); return 70; }, // piggy bank raid
  ];
  function pave(to) { // keep the road built ahead of the car, for ever
    while (g.road < to) {
      const x = g.road; if (g.piece > 2 && Math.random() < (g.card === 'gift' ? .3 : .07)) lay('gift', x + 4, 4.5, rr(-8, 8)); if (nearGiant(x, 14) || nearGiant(x + 50, 14)) { g.road += 30; continue; }
      if (g.piece++ % 2) { const a = rr(-7, 7); lay('tramp', x + 9, 0, a); if (Math.random() < .12) lay('tramp', x + 9, 0, a > 0 ? a - 16.5 < -10 ? -9.5 : a - 16.5 : a + 16.5 > 10 ? 9.5 : a + 16.5); for (let j = 0; j < 3; j++) coin(x + 9, 6 + j * 4.5, a); g.road += 44; }
      else g.road += any(PIECES)(x) + rr(30, 60);
    }
    if (props.length > 60 || W.coins.length > 300) { // recycle what is far behind
      let n = 0; for (const p of props) { if (p.x < c.x - 130 && !p.fly) { p.use = false; p.m.visible = false; } else props[n++] = p; } props.length = n;
      n = 0; for (const k of W.coins) if (!k.got && k.x > c.x - 60) W.coins[n++] = k; W.coins.length = n;
    }
    for (const q of W.giants) if (g.nextGiant - c.x < 4300 && c.x - q.def.x > 900) { const i = W.giants.indexOf(q); g.extra += g.passed[i] && !g.newly.includes(i) ? C.pay.again(i) : 0; q.move(g.nextGiant); g.passed[i] = g.ko[i] = false; if (g.over) delete g.over[i]; g.lap[i] = true; g.nextGiant += 1500 + Math.random() * 900; break; } // giants come round again
  }
  // Sky patterns appear along the arc you are actually flying.
  const SHAPES = [
    (f, n) => { for (let j = 0; j < 14; j++) f(j / 13, 0, Math.sin(j / 13 * 6.28) * 7); }, (f, n) => { for (let j = 0; j < 22; j++) f(j / 21, Math.sin(j * .75) * 5, Math.cos(j * .75) * 5); }, // wave, helix
    (f, n) => { for (let j = 0; j < 16; j++) { const a = j / 16 * 6.28; f(.5, 16 * Math.pow(Math.sin(a), 3) * .42, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * .42, 1); } }, // heart
    (f, n) => { for (let j = 0; j < 18; j++) { const a = j / 18 * 6.28, q = j % 2 ? 3.4 : 7.5; f(.5, Math.sin(a) * q, Math.cos(a) * q, 1); } }, // star
    (f, n) => { for (const z of [-5, 0, 5]) for (let j = 0; j < 7; j++) f(j / 6, 0, z); }, // three lanes
  ];
  const openSky = () => c.y > 2200 && c.y < 9000; // the open sky below the first island stays nearly empty
  function seed() {
    g.sky -= 1; const T = 1.9 + Math.random() * .6, at = t => [c.x + c.vx * t, c.y + c.vy * t - .5 * C.G * t * t]; const [x, y] = at(T); if (y < 14 || W.giants.some(q => Math.abs(q.def.x - x) < q.def.h * .6 + 20 && y < q.def.h * 1.2)) return;
    const z0 = rr(-4, 4), roll = Math.random();
    if (roll > (g.card === 'gift' ? .78 : .93)) lay('gift', x, y, rr(-8, 8)); else if (roll < .16) lay('ring', x, y, rr(-6, 6)); else if (roll < .2) lay('bolt', x, y, rr(-7, 7)); else if (roll < .29) lay('star', x, y, rr(-7, 7)); else if (roll < .32) lay('heart', x, y, rr(-7, 7)); else if (roll < .42 && y > 30) lay('balloon', x, y - rr(8, 16), rr(-7, 7));
    else any(SHAPES)((t, a, b, flat) => { const p = at(T + (t - .5) * (flat ? 0 : .75)); coin(p[0], p[1] + (flat ? b : a) + 1, clamp(z0 + (flat ? a : b), -13, 13)); });
  }

  function layout() {
    for (const p of props) { p.use = false; p.m.visible = false; } props.length = 0;
    const pa = C.predict(save, 1.07, false), pb = C.predict(save, 1.07, true);
    W.coins.length = 0; g.road = 60; g.piece = 0; g.nextGiant = C.GIANTS[9].x + 1900; pave(1100);
    const clear = (x, y, m) => !C.GIANTS.some(q => Math.abs(q.x - x) < q.h * .4 + m && y < q.h * 1.12 + m);
    const at = (path, f) => path[Math.floor(clamp(f, 0, .999) * path.length)];
    for (let i = 0; i < 3; i++) { const q = at(i % 2 ? pa.path : pb.path, .3 + i * .17 + rr(0, .08)); if (q && clear(q.x, q.y, 6) && q.y > 8) lay('ring', q.x, q.y, rr(-6, 6)); }
    for (let i = 0; i < 4; i++) { const q = at(pb.path, .3 + i * .18), y = q ? q.y * rr(.35, .75) : 0; if (q && y > 14 && clear(q.x, y, 9)) lay('balloon', q.x, y, rr(-9, 9)); }
    const pick = (k, f) => { const q = at(Math.random() < .5 ? pa.path : pb.path, f); if (q && q.y > 8 && clear(q.x, q.y, 8)) lay(k, q.x, q.y + rr(-3, 3), rr(-8, 8)); }; // power-ups
    pick('bolt', rr(.25, .5)); pick('bolt', rr(.55, .85)); if (Math.random() < .6) pick('star', rr(.1, .4)); if (Math.random() < .4) pick('heart', rr(.3, .7));
    // coins follow the arc you are able to fly, plus rows on the ground
    const add = (x, y, z) => { if (W.coins.length < W.NC && clear(x, y, 3) && !(y < 4 && nearGiant(x, 2))) W.coins.push({ x, y: Math.max(1.8, y), z }); };
    for (const [path, k] of [[pa.path, 6], [pb.path, 8]]) for (let i = 0; i < k; i++) {
      const f = .08 + i / k * .86 + rr(0, .05), q = at(path, f), z0 = rr(-7, 7), z1 = clamp(z0 + rr(-5, 5), -9, 9), up = rr(-2, 5);
      for (let j = 0; j < 12; j++) { const sp = Math.hypot(q.vx, q.vy), t = (j - 6) * 3.8 * Math.max(1, sp / 80) / Math.max(25, sp); add(q.x + q.vx * t, q.y + q.vy * t - .5 * C.G * t * t + up * Math.sin(j / 11 * 3.14), z0 + (z1 - z0) * j / 11); }
    }
    for (let j = 0; j < 10; j++) { const q = C.rampAt(ramp, ramp.L * (.15 + j * .02)); W.coins.push({ x: q.x - Math.sin(q.th) * 2, y: q.y + Math.cos(q.th) * 2, z: pads[0].z }); }
  }

  // ---------- messages
  function pop(t, h) { const d = document.createElement('div'); d.textContent = t; if (h) d.className = 'h'; const p = $('pops'); p.append(d); while (p.children.length > 3) p.firstChild.remove(); setTimeout(() => d.remove(), 1250); }
  const flash = a => { if (!calm) $('flash').animate([{ opacity: a * .45 }, { opacity: 0 }], 220); };
  const bump = a => { if (!calm) shake = Math.max(shake, a); };

  // ---------- momentum: every stunt feeds it, every level is a shove, and it lifts speed, glide and bounce
  const K = { throwback: 1, surge: .35, drag: .25, bounce: .5, boost: 1, gain: .6, ahead: .4, again: .5, air: .8, heavy: 1, hold: 35 }; // feel and balance knobs
  const MO = { 3: 'Rolling!', 5: 'Blazing!', 7: 'Unstoppable!', 9: 'Meteoric!', 10: 'Max momentum!' };
  function addMo(n) {
    if (c.crashed || mode === 'done' || g.meteor > 0) return; if (g.card === 'big') n *= 1.25; g.mo = Math.min(g.moMax, g.mo + n * K.gain); g.moT = 3.5; const l = Math.floor(g.mo);
    while (g.moL < l) { g.moL++; if (g.moL > g.moTop) { g.moTop = g.moL; top('mo', g.moL); if (mode === 'air' || mode === 'ground') { c.vx += (2 + g.moL * .7) * K.surge; if (mode === 'air') c.vy += (2 + g.moL * .5) * K.surge; } SND.surge(g.moL); g.kick = 1; g.flame = Math.max(g.flame || 0, .35); if (MO[g.moL]) pop(MO[g.moL], g.moL > 6); if (g.moL === 5) SND.voice('level'); } }
  }
  function momentum(dt) {
    g.metCool -= dt; if (g.meteor > 0) { g.mo = Math.max(1, g.moMax * (.35 + .65 * g.meteor / g.metLen)); g.moT = 3; } else if (g.mo >= g.moMax - .02 && g.metCool < 0 && mode !== 'ramp' && !c.crashed && !spent()) meteor();
    g.moT -= dt; if (g.moT < 0 && !g.push) g.mo = Math.max(0, g.mo - dt * (mode === 'ground' ? 2.2 : .4)); g.moL = Math.min(g.moL, Math.floor(g.mo) + (g.mo % 1 > .6 ? 1 : 0)); const M = g.mo / 10;
    st.drag = g.drag0 * (1 - K.drag * M) / (1 + Math.max(0, c.y - 1500) / 2500); if (mode === 'air' && c.y > 3000 && !c.crashed && c.vx < 75) c.vx += (75 - c.vx) * dt; if (mode === 'air' && c.y > 5000 && c.vx > 80) c.vx -= (c.vx - 80) * Math.min(1, 1.5 * dt); st.topV = g.top0 * (1 + .6 * M); st.nitroA = g.nit0 * (1 + .5 * M);
    const late = g.t - K.hold - 45 * g.lv; if (late > 0 && mode === 'air' && !g.push && !g.blast && c.y < 6000) { // long runs get heavier, so every run ends with one last great fall
      if (!g.heavy) { g.heavy = true; pop('Gravity is catching up', true); SND.drop(); } const h = (Math.min(4, late / 22) + (spent() ? 5 : 0)) * K.heavy; c.vy -= C.G * h * dt; if (c.vx > 30) c.vx -= c.vx * .03 * h * dt; }
    if (mode === 'air' && (g.card === 'moon' || g.tiny > 0)) c.vy += C.G * (g.card === 'moon' ? .34 : .5) * dt;
    if (mode === 'air' && !g.push && c.y < 300 && c.vx > st.topV) c.vx -= (c.vx - st.topV) * K.air * dt; // thick air low down, so booster speed burns off on the way back in
  }
  // Full bar: the car turns into a meteor. Nothing can stop it, and it blasts off again whenever it lands.
  function meteor() {
    g.meteor = g.metLen = g.card === 'fire' ? 13 : 6.5; g.metCool = g.metLen + 14; stat('meteor'); c.crashed = false; if (mode === 'ground') { mode = 'air'; g.landed = false; c.vy = 0; }
    c.vx = Math.max(c.vx * 1.15, 60); if (c.vy > -200) c.vy = Math.max(c.vy, 0) + 24 + st.spring * .25; g.flip = g.roll = 0; bonus(60 + zi() * 25, 'METEOR MODE', true); SND.meteor(); flash(.6); bump(2); vib([40, 30, 90]); W.fx.burst(c.x, c.y, c.z, ['#ff6a13', '#ffd21f', '#ff3fa4'], 60, c.vx, 1.4);
  }
  function crater() { // meteor meets road
    const fall = -c.vy; regrip(); c.y = .2; c.pitch = c.roll = c.w = 0; climb(Math.max(60, (g.top || 0) * .55)); g.flip = g.roll = g.maxY = 0; let n = 0; for (const p of props) if (!p.dead && !p.d.air && !p.d.flat && Math.hypot(p.x - c.x, p.z - c.z) < 45) { p.dead = true; n++; smashed(p, 60); }
    bonus(20 + zi() * 8 + n * 8, n ? `Crater! ${n} smashed` : 'Crater!', true); SND.boom(); bump(1.8); flash(.35); vib(60); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; W.fx.puff(c.x + Math.cos(a) * 6, .8, c.z + Math.sin(a) * 6, i % 2 ? '#ff6a13' : '#ffd21f', 1, 3, 20); }
  }
  // ---------- mystery gifts
  const GIFTS = [
    ['Giant car!', () => { g.big = 9; }], ['Pocket-size car!', () => { g.tiny = 9; if (c.vy > -200) c.vy = Math.max(c.vy, 0) + 20; }], ['Free rocket!', () => { g.rockets++; }], ['Nitro refill!', () => { c.fuel = st.nitroT; }],
    ['Surprise rocket!', () => { if (c.vy < -200) { g.rockets++; return; } const F = .35 + .5 * g.lv; c.vy = Math.max(c.vy, 8); if (mode === 'ground') { mode = 'air'; g.landed = false; } g.push = { t: 1.3, x: 25 * F, y: 60 * F, c: '#ff6a13' }; }],
    ['Free bomb!', () => { save.bombs.big = stock('big') + 1; store(); bombBar(); }], ['Coin shower!', () => { g.dbl = Math.max(g.dbl, 8); for (let i = 0; i < 48; i++) { const t = .5 + i * .035; coin(c.x + c.vx * t, Math.max(2, c.y + c.vy * t - .5 * C.G * t * t + Math.sin(i * .8) * 4), clamp(c.z + Math.cos(i * .8) * 5, -13, 13)); } }], ['Meteor in a box!', () => { if (g.meteor > 0) g.meteor = g.metLen; else meteor(); }],
  ];
  function openGift(p, i) { const q = GIFTS[i == null ? Math.floor(Math.random() * GIFTS.length) : i]; if (p) { p.m.visible = false; W.fx.confetti(p.x, p.y, p.z, c.vx); } stat('gift'); addMo(.6); SND.gift(); vib(30); pop(q[0], true); q[1](); }
  // ---------- giants fight back: roll into a throw to bat it home
  const shotPool = []; let moonM = null;
  function attacks(dt) {
    const i = W.giants.findIndex(q => !q.fall && q.def.x - c.x > 110 && q.def.x - c.x < 260 + c.vx * 2.4), q = W.giants[i]; g.shotT -= dt;
    if (q && i > 0 && g.shotT < 0 && mode !== 'ramp' && !c.crashed && c.y < q.def.h * 1.8 + 60 && c.vx > 20 && g.shots.length < 3) {
      g.shotT = rr(.9, 1.5); let s = shotPool.find(s => !s.live && s.id === q.def.id); if (!s) { s = Object.assign(MODELS.ammo(q.def.id), { id: q.def.id }); W.scene.add(s.g); shotPool.push(s); }
      const T = 1.7, x = q.def.x - q.def.h * .25, y = q.def.h * .7, ty = Math.max(2, c.y + c.vy * T - .5 * C.G * T * T) + 1, tz = clamp(c.z + c.vz * T * .5 + rr(-3, 3), -12, 12); Object.assign(s, { live: true, back: false, near: 99, t: 0, T, x, y, z: 0, vx: (c.x + c.vx * T - x) / T, vy: (ty - y) / T, vz: tz / T, q, i }); s.g.visible = true; g.shots.push(s); SND.throwit(); q.hit = .6; if (!g.warned) { g.warned = true; pop('Incoming! Barrel roll!', true); }
    }
    for (const s of g.shots) {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.g.position.set(s.x, s.y, s.z); s.spin.rotation.x = s.t * 5; s.spin.rotation.z = s.t * 7;
      if (s.back) { if (s.t > s.T) { s.live = false; const q = s.q, i = s.i; if (!q.fall) { q.ko(s.z >= 0 ? 1 : -1, 120); g.ko[i] = true; stat('ko'); bonus(90 + i * 45, `Return to sender! ${q.def.name} down`, true); SND.boom(); SND.bonk(); bump(1.2); W.fx.burst(s.x, s.y, s.z, ['#ff6a13', '#ffffff', '#ffd21f'], 60, 0, 2 + q.def.h / 100); } } continue; }
      const d = Math.hypot(s.x - c.x, s.y - c.y - 1.3, s.z - c.z); s.near = Math.min(s.near, d);
      if (d < 6.5 && !c.crashed) {
        if (Math.abs(c.wr) > 2.5 || g.meteor > 0 || g.big > 0) { const q = s.q, T = clamp((q.def.x - s.x) / Math.max(120, c.vx + 160), .25, 1.5); Object.assign(s, { back: true, t: 0, T, vx: (q.def.x - s.x) / T, vy: (q.def.h * .7 - s.y) / T, vz: -s.z / T }); stat('back'); addMo(1); SND.whack(); bump(1.2); vib(50); flash(.3); pop('Batted back!', true); continue; }
        s.live = false; g.mo *= .5; g.moL = Math.floor(g.mo); c.vx *= .86; c.vy += 9; c.vz += Math.sign(c.z - s.z || 1) * 12; pop('Ouch! Roll to bat it back', true); SND.bonk(); bump(1.4); vib([30, 30, 30]); W.fx.burst(s.x, s.y, s.z, ['#ffffff', '#ff2436'], 24, c.vx, 1.2);
      } else if (s.x < c.x - 12 || s.t > s.T + 2) { s.live = false; if (s.near < 22) { bonus(15 + s.i * 8, 'Dodged'); SND.good(); } }
    }
    g.shots = g.shots.filter(s => { if (!s.live) s.g.visible = false; return s.live; });
  }
  // ---------- the Moon: climb high enough and you get to bounce off it
  function moonshot(dt) {
    const m = g.moon; if (!m) { if (g.mooned || mode !== 'air' || c.crashed || g.push || g.blast || g.hole || g.mark || c.y < 2800 || c.y > 16000 || Math.abs(c.vy) > 420 || c.vx < 40) return; g.mooned = true; if (!moonM) W.scene.add(moonM = MODELS.moon()); moonM.visible = true; const T = 4.5; g.moon = { x: c.x + c.vx * T, y: c.y + c.vy * T - .5 * C.G * T * T - 62, hit: false }; pop('Is that the Moon?', true); SND.power(); return; }
    const t = (m.x - c.x) / Math.max(30, c.vx); if (!m.hit && t > 0) m.y += (c.y + c.vy * t - .5 * C.G * t * t - 61 - m.y) * Math.min(1, 5 * dt); moonM.position.set(m.x, m.y, 0); moonM.rotation.z = -time * .05;
    if (!m.hit && t <= .02) { m.hit = true; const F = .4 + .6 * g.lv; c.vy = Math.max(Math.abs(c.vy) * .6, 170 * F); c.vx += 70 * F; c.crashed = false; c.pitch = c.roll = c.w = 0; g.flip = g.roll = 0; stat('moon'); save.moon = (save.moon || 0) + 1; addMo(2); bonus(400 + zi() * 60, 'Moon bounce!', true); SND.boing(); SND.boom(); bump(2); flash(.5); vib([60, 40, 120]); W.fx.puff(c.x, c.y, c.z, '#fff6cf', 14, 1.6, 26); W.fx.confetti(c.x, c.y, c.z, c.vx); }
    if (m.x < c.x - 900) { g.moon = null; moonM.visible = false; }
  }
  // ---------- sky boosters: the higher you are, the harder they throw you
  const MEGA = [['mrocket', 60, 500], ['mjet', 160, 2500], ['mcomet', 330, 9000], ['mwarp', 600, 32000], ['mnova', 1000, 90000]]; // name, height it can appear at, metres it throws you up
  function boosters(dt) {
    const q = g.mark; g.high = Math.max(g.high, c.y); top('high', Math.floor(g.high));
    if (g.push) { const P = g.push; P.t -= dt; c.vx += P.x * dt; c.vy += (P.y + C.G) * dt; g.flame = .2; g.kick = Math.max(g.kick || 0, .8); bump(.55); if (Math.random() < dt * 30) W.fx.puff(c.x - 8, c.y + 1, c.z, Math.random() < .5 ? P.c : '#ffffff', 1, .8, 5); if (P.t <= 0) g.push = null; }
    if (q) { // stays on your flight path, so getting it is all about steering
      const t = (q.x - c.x) / Math.max(20, c.vx); if (q.dead || !q.use || t < -.2 || mode !== 'air' || g.blast) { if (!q.dead) q.gone = true; g.mark = null; g.megaT = q.dead ? .5 : 1.2; return; }
      q.y += (Math.max(30, c.y + c.vy * t - .5 * C.G * t * t) - q.y) * Math.min(1, 5 * dt); return;
    }
    if (mode !== 'air' || c.crashed || g.push || g.blast || g.hole || Math.abs(c.vy) > 420 || c.vx < 25 || g.climbs >= g.rides || tired() < .5 || !K.boost) return; g.megaT -= dt; if (g.megaT > 0) return;
    const T = 2.5, y = c.y + c.vy * T - .5 * C.G * T * T, x = c.x + c.vx * T, l = MEGA.filter((m, i) => i > g.rung && Math.max(c.y, y) > m[1] && m[2] < st.sky); if (!l.length || y < 40 || W.giants.some(w => Math.abs(w.def.x - x) < w.def.h * .6 + 20 && y < w.def.h * 1.2)) { g.megaT = .3; return; }
    const k = l[0][0], z = clamp(c.z + (c.z > 0 ? -1 : 1) * rr(6, 14), -LANE + 2, LANE - 2); g.mark = lay(k, x, y, z);
  }
  // Each climb is a ladder: one of every booster, in order, until you touch the road again. Better upgrades climb further up it.
  const regrip = () => { if (g.rung >= 0) { g.rung = -1; g.climbs++; } };
  function ride(p) {
    const F = K.boost * (.4 + .85 * g.lv) * Math.pow(K.again, g.climbs), [t, x0, y0] = p.d.push, x = x0 * F * K.ahead, i = MEGA.findIndex(m => m[0] === p.kind), lift = MEGA[i][2] * F, y = Math.max(y0 * F, Math.sqrt(2 * C.G * lift) / t); g.rung = Math.max(g.rung, i); g.megaN++; if (lift > 1500) { blastOff(lift); g.bonusT = (g.bonusT || 0) + 8; } else { g.push = { t, x, y, c: p.d.color }; c.vy = Math.max(c.vy, 12); c.climb = true; } g.megaT = .5; c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .4); p.m.visible = false; stat('mega'); addMo(1.2); bonus(50 + i * 45 + zi() * 10, p.d.mega, true); SND.mega(i); flash(.45); bump(1.8); W.fx.puff(p.x, p.y, p.z, p.d.color, 12, 1.2, 26); W.fx.confetti(p.x, p.y, p.z, c.vx);
  }

  // ---------- run events
  // Every stunt within four seconds of the last one extends the chain and pays more.
  const bonus = (n, label, big) => { g.chain = g.chainT > 0 ? Math.min(9, g.chain + 1) : 1; if (g.chain === 5 && !g.combo5) { g.combo5 = true; SND.voice('combo'); } g.chainT = 4; top('chain', g.chain); addMo(.4); const m = 1 + (g.chain - 1) * .25; n = Math.round(n * m * .55); g.bank += n; g.tricks++; pop(label + (g.chain > 1 ? `  x${+m.toFixed(2)}` : '') + '  +' + fmt(n), big); };
  const stat = (k, n) => { g.s[k] = (g.s[k] || 0) + (n || 1); }, top = (k, v) => { g.s[k] = Math.max(g.s[k] || 0, v); };
  function checkMissions() { for (const m of save.missions) if (!g.done[m.k] && (g.s[m.k] || 0) >= m.n) { g.done[m.k] = true; pop('Mission done  +' + fmt(m.pay), true); SND.mission(); W.fx.confetti(c.x + 6, c.y + 3, c.z, c.vx || c.v); } }
  // Launch so the car rises about H metres. Beyond 2.5 km the rise is flown by blastOff, so it takes seconds and not minutes.
  function climb(H) { H = soft(Math.max(0, H)); c.climb = true; g.top = 0; g.blast = null; g.swoop = .8; if (H > 2500) blastOff(H); else c.vy = Math.sqrt(2 * C.G * H); }
  const riseTime = H => 7.5 * Math.pow(H / 1000, .14);
  // Every car has a height it can reach (st.sky). Climbs get squeezed as they near it, so a better car is the way to go higher.
  const room = (dy, top) => { const r = Math.max(0, (top || st.sky) - c.y) / 2; return dy <= r ? dy : Math.max(Math.min(dy * .2, st.sky * .05), r && r * (2 - Math.exp(1 - dy / r))); };
  function blastOff(dy, T, wait, top) { dy = room(dy, top); T = T || riseTime(dy); g.push = null; g.fallT = 0; g.blast = { t: -(wait || 0), T, dy, top: c.y + dy }; c.vy = wait ? 60 : 2 * dy / T; c.climb = true; if (mode === 'ground') { mode = 'air'; g.landed = false; g.maxY = 0; } g.guestT = Math.max(g.guestT, 1.5); }
  // Inside a warp hole height and distance grow exponentially, so the numbers run away.
  function warping(b, dt) {
    b.t += dt; const s = clamp(b.t / b.T, 0, 1), k = s, R = Math.log(b.to / b.y0); c.y = b.y0 * Math.exp(R * k); c.vy = c.y * R / b.T; g.far = b.far0 + b.far * (Math.exp(11 * k) - 1) / (Math.exp(11) - 1); c.vx += (90 - c.vx) * Math.min(1, 2 * dt); g.flame = .2; g.kick = .8 + s; bump(.25 + .4 * s); c.crashed = false;
    const n = Math.floor(k * 30); if (n !== b.n) { b.n = n; SND.surge(Math.min(12, n / 2.5)); if (n % 3 === 0) vib(12); }
    if (s >= 1) { g.blast = null; c.vy = 330; g.top = c.y; g.holeT = 9; g.guestT = 2.5; flash(1); bump(2); SND.boom(); SND.perfect(); vib([80, 40, 200]); W.fx.confetti(c.x + 8, c.y, c.z, c.vx); g.tun = 0; pop(fmt(Math.round(b.far / 1609.344 / 1e4) * 1e4) + ' miles away!', true); }
  }
  function rising(dt) { if (g.blast.warp) return warping(g.blast, dt); // steady deceleration from a huge launch speed to nothing at the top
    const b = g.blast; b.t += dt; if (b.t < 0) { c.vy = b.v || 60; } else if (b.t >= b.T) { g.blast = null; g.top = c.y; c.vy = 0; } else { if (g.nit) { const k = 1 + (.14 + .1 * g.lv) * dt; if (c.y + b.dy < st.sky) b.dy *= k; } c.vy = 2 * b.dy / b.T * (1 - b.t / b.T); b.top = c.y + c.vy * (b.T - b.t) / 2; } // nitro stretches the climb
    c.vx += (90 - c.vx) * Math.min(1, (b.ease || 2) * dt); g.flame = .2; g.kick = Math.max(g.kick || 0, .5); if (b.t < 1.5) bump(.5);
  }

  // ---------- bombs: drop one, half a second of fuse, then hold on
  const BOMBS = HEIGHTS.BOMBS, stock = id => (save.bombs || (save.bombs = {}))[id] || 0;
  const canBomb = id => stock(id) > 0 && (mode === 'air' || mode === 'ground') && !g.fuse && !(g.boomT > 1.2) && !(g.blast && g.blast.warp);
  function dropBomb(id) {
    if (!canBomb(id)) return; const b = BOMBS.find(q => q.id === id); save.bombs[id]--; store(); g.fuse = { b, t: .6, x: c.x, y: c.y, z: c.z, v: 0, m: HEIGHTS.bomb(id) }; g.fuse.m.visible = true; g.idle = 0; SND.fuse(); vib(30); bombBar();
  }
  // A bomb adds its own lift to the climb the car already has, then multiplies the sum: up to twice as much when it goes off at full speed.
  function bombLift(b) {
    const v0 = mode === 'air' ? Math.max(0, c.vy) : 0, own = 2 * b.up / (riseTime(b.up) * .75), left = g.blast ? Math.max(0, g.blast.top - c.y) : v0 * v0 / (2 * C.G), mult = 1 + Math.min(1, v0 / own);
    const want = (b.up + left) * mult, top = Math.max(st.sky, c.y + b.up * 2), dy = room(want, top); let T = riseTime(dy) * .75; if (v0 > 0) T = Math.min(T, 2 * dy / (v0 * 1.25)); // always faster than before
    blastOff(dy, T, .5, 1e9); g.blast.v = Math.max(60, v0); c.vy = g.blast.v; return mult;
  }
  function bombing(dt) {
    g.boomT = Math.max(0, g.boomT - dt); const f = g.fuse; if (!f || (g.blast && g.blast.warp)) return; f.t -= dt; f.v += 70 * dt; f.x = c.x; f.y = Math.max(f.b.size * 2, Math.min(c.y, f.y) - f.v * dt); f.m.position.set(f.x, f.y, f.z); f.m.rotation.y += 9 * dt; if (f.t > 0) return;
    const b = f.b, lv = BOMBS.indexOf(b), low = c.y < b.r * 1.5; f.m.visible = false; g.fuse = null; g.boomT = 1.9; g.bonusT = Math.max(g.bonusT || 0, g.t - 65 - 30 * g.lv) + 15 + lv * 8; HEIGHTS.explode(c.x + b.r * 3, low ? 0 : c.y - b.r * 1.3, -b.r * 1.1, b.r); W.fx.puff(c.x, c.y - 4, c.z, '#ffd24a', 24, 5, 30); W.fx.puff(c.x, c.y - 5, c.z, '#ff6418', 24, 7, 40); W.fx.burst(c.x, Math.max(1, c.y - 4), c.z, ['#ff6a13', '#ffd21f', '#2b2f45'], 60, c.vx, 1.5); SND.nuke(lv);
    c.crashed = false; c.pitch = c.roll = c.w = 0; g.flip = g.roll = 0; g.auto = null; g.bn = 0; const mult = bombLift(b); flash(1); bump(2); vib([80, 40, 200]); stat('bomb'); addMo(1 + lv);
    let n = 0; if (low) for (const p of props) if (!p.dead && !p.d.air && !p.d.flat && Math.abs(p.x - c.x) < b.r) { p.dead = true; n++; smashed(p, 60); }
    let k = 0; W.giants.forEach((q, i) => { if (!q.fall && c.y < b.r + q.def.h && Math.abs(q.def.x - c.x) < b.r) { q.ko(i % 2 ? 1 : -1, 160); g.ko[i] = true; stat('ko'); k++; } });
    bonus(60 + lv * 120 + n * 8 + k * 60, b.name.toUpperCase() + '!', true); if (mult >= 1.15) pop(`Speed x${mult.toFixed(1)}!`, true); if (k) pop(k > 1 ? k + ' giants flattened' : 'Giant flattened', true);
  }
  // ---------- warp holes: one waits above the clouds, a much deeper one far above that
  function holes(dt) {
    const h = g.hole; if (h) { const t = (h.x - c.x) / Math.max(20, c.vx); if (h.dead || !h.use || t < -.2 || mode !== 'air' || g.blast) { if (!h.dead) { h.gone = true; if (t < -.2) pop('Missed the warp hole'); } g.hole = null; g.holeT = 5; return; }
      h.y += (Math.max(40, c.y + c.vy * t - .5 * C.G * t * t) - h.y) * Math.min(1, 5 * dt); if (h.d.hole === 2) h.z = h.z0 + Math.sin(g.t * 1.6) * 6; h.m.position.z = h.z; return; }
    const i = g.holed; if (i > 1 || mode !== 'air' || c.crashed || g.blast || g.push || g.mark || (g.moon && !g.moon.hit) || c.vx < 25 || Math.abs(c.vy) > 600 || g.cl0 < [3, 5][i] || !g.luck[i] || st.sky < [15000, 1e5][i] || c.y < [1200, 60000][i] || (!i && c.y > 15000)) return; g.holeT -= dt; if (g.holeT > 0) return;
    if (tired() < .5) return; const T = 2.8; g.hole = lay(HEIGHTS.HOLES[i].k, c.x + c.vx * T, c.y + c.vy * T - .5 * C.G * T * T, clamp(c.z + (c.z > 0 ? -1 : 1) * rr(12, 17), -LANE + 3, LANE - 3)); g.hole.z0 = clamp(g.hole.z, -7, 7); g.hole.m.rotation.y = 0; pop(i ? 'What is THAT?' : 'A hole in the sky!', true); SND.warpNear();
  }
  function enterHole(p) {
    const i = p.d.hole - 1, h = HEIGHTS.HOLES[i]; p.m.visible = false; g.hole = null; g.holed = i + 1; g.wt = 0; g.holeT = 1.2; g.tunI = i; c.crashed = false; c.pitch = c.roll = c.w = 0; c.fuel = st.nitroT; blastOff(Math.max(4000, h.to - c.y), h.T, 0, 1e9); Object.assign(g.blast, { warp: true, y0: Math.max(100, c.y), to: Math.min(3e5, Math.max(h.to, c.y * 1.5)), far: h.far, far0: g.far || 0, n: 0 }); g.tunS = 0; g.bonusT = (g.bonusT || 0) + 5; stat('warp'); addMo(2); bonus(150 + i * 600, h.name, true); SND.warp(i); flash(.8); bump(2); vib([30, 20, 30, 20, 120]);
  }
  // ---------- the layers of the sky: a name, a present the first time, and sometimes a perk
  // Tell the sky which places this trip will pass, and when: once for every climb, once for every fall.
  function trip() {
    const b = g.blast, k = b ? (b.t < 0 ? g.trip : b) : c.vy < 0 && !g.push ? 'fall' : g.trip || 'start'; if (k === g.trip || (b && b.warp)) return; const was = g.trip; g.trip = k; if (k === 'fall' && was === 'start') return;
    const Y = HEIGHTS.LAYERS.map(l => l.y), H = Math.max(1, c.y); // seconds to each place
    LEVELS.plan(Y.map(y => k === 'start' ? null : k === 'fall' ? (y < H ? 27 * Math.pow(H / 3e5, .15) * Math.sqrt((H - y) / H) : null) : y > c.y && y < b.top ? b.T * (1 - Math.sqrt(clamp((b.top - y) / Math.max(1, b.top - c.y), 0, 1))) : null), k === 'start' ? -1e9 : c.y);
  }
  function layers(dt) {
    if (g.blast && g.blast.warp) return; const i = HEIGHTS.at(c.y); if (i !== g.layer && !(i > g.layerTop && !LEVELS.on[i])) {
      const up = i > g.layer; g.layer = i; if (up && i > g.layerTop) { const L = HEIGHTS.LAYERS[i], fresh = !real && i >= (save.found || 0); g.layerTop = i; if (c.y < 60000 || c.y >= 1e5) g.guestT = Math.min(g.guestT, g.blast ? .5 : 1.2); chip('layer', 'top', L.name, 2.2, { small: fresh ? 'New world  +' + fmt(L.gift) : L.perk || fmt(L.y) + ' m' }); if (fresh) { for (let j = save.found || 0; j <= i; j++) g.trick += HEIGHTS.LAYERS[j].gift; save.found = i + 1; store(); SND.mission(); } else SND.good(); addMo(.5); } }
    if (i < 0 || c.crashed) return; const id = HEIGHTS.LAYERS[i].id; if (id === 'gold') g.dbl = Math.max(g.dbl, .3); if (id === 'fallout' && !spent()) c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .22 * dt);
  }
  // A long fall stores energy: the road throws the car back up much faster than it came down.
  // Every bounce is weaker than the one before, so a run still ends. The Springs upgrade makes them all higher.
  const stored = k => (g.top || 0) * k * (1 + save.up.armor * .03) * Math.pow(.66, g.bn || 0);
  // A fall from a huge height can never wreck the car: it goes back up at twice the fastest speed it fell at.
  // The first one climbs half as high again as the fall. After that gravity wins sooner each time, so the run still ends.
  const HUGE = 3000, isHuge = () => (g.top || 0) >= HUGE && g.vFall > 150;
  function slingshot(floor) {
    const top = g.top, v = g.vFall * 2, i = g.slings = (g.slings || 0) + 1, dy = room(top * [1.5, .4, .15][Math.min(2, i - 1)], Math.max(st.sky, top * .6)); let n = 0;
    if (c.y < 60) for (const p of props) if (!p.dead && !p.d.air && !p.d.flat && Math.hypot(p.x - c.x, p.z - c.z) < 60) { p.dead = true; n++; smashed(p, 60); }
    regrip(); c.y = Math.max(floor || .2, c.y); c.crashed = false; c.pitch = c.roll = c.w = 0; c.vx = Math.max(c.vx, 45); mode = 'air'; g.landed = false; g.auto = null; g.flip = g.roll = g.maxY = g.top = g.vFall = g.bn = 0;
    g.swoop = .8; blastOff(dy, 2 * dy / v, 0, 1e9); if (i < 2) c.fuel = st.nitroT; stat('slings'); addMo(2); bonus(80 + zi() * 20 + n * 8, 'Speed x2!', true); SND.boing(); SND.boom(); bump(1.15); flash(.45); vib([60, 30, 160]); W.fx.confetti(c.x + 6, c.y + 3, c.z, c.vx);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; W.fx.puff(c.x + Math.cos(a) * 7, c.y + .8, c.z + Math.sin(a) * 7, i % 2 ? '#ffd24a' : '#ddd6c8', 1, 3, 22); }
    return true;
  }
  // Hard falls fly themselves for the last second: roll and flips straighten out, the nose dives, then lifts just before the
  // wheels touch. After the bounce the nose swoops up into the climb. Returns true while it has the wheel.
  function swoop(dt) {
    const left = c.vy < -45 && !g.blast && (!c.crashed || isHuge()) ? (c.y - 1) / -c.vy : 9, down = left < 1.1; g.swoop = Math.max(0, (g.swoop || 0) - dt); if (!down && !(g.swoop > 0 && c.vy > 0 && !c.crashed)) return false;
    const near = left < .22, to = down ? (near ? -.06 : -.92) : Math.min(.95, Math.atan2(c.vy, Math.max(1, c.vx)) * .8), k = 1 - Math.exp(-(down ? near ? 24 : 8 : 7) * dt), turn = 6.2832 * Math.round(c.roll / 6.2832);
    c.pitch += C.wrap(to - c.pitch) * k; c.roll += (turn - c.roll) * (1 - Math.exp(-9 * dt)); c.w = c.wr = 0; g.auto = null; g.flip = g.roll = 0; return true;
  }
  function rebound(hit) {
    const H = stored(.55); if (hit < 30 || H < 25) return false; g.bn = (g.bn || 0) + 1; let n = 0;
    if (hit > 60) for (const p of props) if (!p.dead && !p.d.air && !p.d.flat && Math.hypot(p.x - c.x, p.z - c.z) < 34) { p.dead = true; n++; smashed(p, 40); }
    climb(H); c.y = .2; c.pitch = c.roll = c.w = 0; mode = 'air'; g.landed = false; g.flip = g.roll = g.maxY = 0; c.vx = Math.max(c.vx, 30);
    bonus(15 + zi() * 8 + n * 8, n ? `Bounce! ${n} smashed` : 'Bounce!', n > 2); SND.boing(); SND.boom(); bump(1); flash(.3); vib(60); addMo(.8); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; W.fx.puff(c.x + Math.cos(a) * 4, .8, c.z + Math.sin(a) * 4, '#ddd6c8', 1, 1.6, 14); }
    return true;
  }
  // Rocket: a short, hard shove upwards. A few per run, more with better upgrades.
  function rocket() {
    if (mode !== 'air' || c.crashed || g.rockets < 1 || g.meteor > 0 || g.blast) return; g.rockets--; c.vy = Math.max(c.vy, 8); const F = .55 + .45 * g.lv; if (c.y > 800) blastOff(clamp(c.y * .6 * (1 + g.lv), 1200, 40000)); else g.push = { t: 1.2, x: 20 * F, y: 220 * F, c: '#ff6a13' }; stat('power');
    pop('Rocket!', true); SND.mega(0); bump(1.2); vib(40); g.flame = 1.2; W.fx.puff(c.x - 3, c.y, c.z, '#ff6a13', 8, 1, 16);
  }
  // Props never slow you down. Brittle ones shatter, the rest get punted down the road.
  const PUNT = { cone: 1, barrier: 1, donut: 1, bot: 1, bear: 1 };
  const punt = (p, v) => { if (!PUNT[p.kind]) return false; const s = Math.sign(p.z - c.z) || (Math.random() < .5 ? -1 : 1); p.fly = { x: v * rr(.9, 1.35) + 8, y: rr(14, 30), z: s * rr(10, 34), r: rr(-9, 9), q: rr(-9, 9), t: 4 }; return true; };
  // Springs catch the car before the road does. After a long fall one gives the biggest bounce there is.
  function spring(p) {
    const fall = Math.max(0, -c.vy), H = stored(.8) * (g.card === 'spring' ? 1.4 : 1), hard = fall > 60 && H > 60; if (hard) g.bn = (g.bn || 0) + 1; g.sprung++; p.squash = 1; c.crashed = false; c.y = 1.6; c.pitch = c.roll = c.w = 0;
    const M = g.mo / 10 * K.bounce; regrip(); c.vy = Math.min(st.spring * (1.4 + .7 * M), Math.max(fall * (.45 + .3 * M), (st.spring + st.H * .08) * (1 + .4 * M) * Math.max(.2, 1 - Math.max(0, g.sprung - 2) * .13))) * (g.card === 'spring' ? 1.4 : 1) * Math.sqrt(tired()); if (hard) climb(H); else g.top = 0; c.vx = hard ? Math.max(c.vx * 1.03, 45) : c.vx * (.78 + .1 * M); mode = 'air'; g.landed = false; g.flip = g.roll = g.maxY = 0; stat('springs'); addMo(hard ? 1 : .4);
    bonus((hard ? 40 : 14) + zi() * 8, hard ? 'Mega bounce!' : 'Boing', hard); SND.boing(); bump(hard ? 1.6 : .7); if (hard) { SND.boom(); flash(.35); } W.fx.puff(c.x, 1.5, c.z, '#59f0ff', hard ? 12 : 6, 1, hard ? 20 : 12);
  }
  const springHere = () => props.find(p => p.kind === 'tramp' && !p.dead && Math.abs(p.x - c.x) < 9.5 && Math.abs(p.z - c.z) < 9);
  const smashed = (p, v) => { p.m.visible = punt(p, v); g.smash += p.d.pay + zi() * 5; g.smashN++; stat('smash'); addMo(.1); W.fx.burst(p.x, 1, p.z, [p.d.color, '#ffffff', p.d.color], 18, v, 1.3); };
  function pressLaunch() {
    if (g.judged || mode !== 'ramp') return;
    const t = (ramp.L - c.s) / Math.max(5, c.v); if (t > (touch ? .32 : 1.1)) return; g.tapped = true; // too far away to count, let them try again
    g.judged = true; score(C.judge(t));
  }
  function score(j) {
    if (!j) { pop('Too early'); SND.miss(); return; }
    g.mul = j.mul; g.word = j.name;
    if (mode === 'air') applyBoost();
  }
  function applyBoost() {
    const m = g.mul; g.mul = 0; c.vx *= m; c.vy *= m; if (g.blast) g.blast.dy *= m; const p = g.word === 'PERFECT';
    pop(p ? 'Perfect launch!' : g.word === 'GREAT' ? 'Great launch' : 'Good launch', p); addMo(p ? 1.5 : .6); if (p) { stat('perfect'); g.bank += 25 + save.cleared * 20; flash(.7); SND.perfect(); W.fx.confetti(c.x, c.y, c.z, c.vx * .5); } else SND.good();
    g.flame = .5; bump(p ? 1 : .5);
  }
  function launch() {
    c.v *= st.kick * (deal === 'glass' ? 1.25 : 1); if (deal === 'hot') g.mo = Math.max(2.5, g.moMax * .7); vib(80);
    mode = 'air'; g.top = 0; c.climb = false; c.vx = c.v * Math.cos(ramp.up); c.vy = c.v * Math.sin(ramp.up); c.x = 0; c.y = ramp.lip; c.w = 0; fresh = {}; g.lipT = .1; g.flame = .5; g.lip = .55; SND.blast(); bump(1.1);
    if (g.mul) applyBoost(); const up = C.launchClimb(c.vy); if (up) { blastOff(up.dy, up.T); g.blast.ease = .45; g.kick = 2; flash(.4); bump(1.3); W.fx.puff(c.x - 4, c.y, c.z, '#ff6a13', 18, 3, 40); } if (g.judged) W.fx.puff(c.x, c.y, c.z, '#ffffff', 6, .8, 9);
  }
  // ---------- ads, only in the Android app (android/src/.../Ads.java). Nothing ever shows during a run or when starting one:
  // a full-screen ad may come after a run has ended, at most every third run and 2.5 minutes apart, and never in a player's
  // first three runs. Doubling the coins is always the player's own choice.
  const AD = window.AdsApp || null, ads = { runs: 0, at: performance.now(), next: null, won: 0 };
  const adReady = k => { try { return !!AD && !real && !sandbox && AD.ready(k); } catch { return false; } };
  function adBreak(next) { ads.runs++; if (save.runs < 4 || ads.runs < 3 || performance.now() - ads.at < 150000 || !adReady('full')) return next(); ads.next = next; SND.sleep(true); AD.show('full'); }
  function adDone(kind, earned) {
    SND.sleep(false); if (kind === 'full') { ads.runs = 0; ads.at = performance.now(); const f = ads.next; ads.next = null; if (f) f(); return; }
    if (!earned || !ads.won) return; const n = ads.won; ads.won = 0; ads.runs = 0; ads.at = performance.now(); save.coins += n; store(); coinsUI(); $('rt').textContent = fmt(n * 2); $('x2').hidden = true; SND.win();
  }
  function endRun(quick) {
    if (mode === 'done' || mode === 'home') return; mode = 'done'; g.endAt = performance.now(); SND.engine(false, 0);
    const dist = Math.max(0, g.best), all = dist + Math.round(g.far || 0), L = []; const add = (t, n) => { if (n > 0) L.push([t, Math.round(n)]); };
    if (!g.landed) g.trick += Math.round(g.bank * .5), g.bank = 0;
    add(`Distance, ${fmt(dist)} m`, C.pay.dist(dist)); add(`${g.coinN} ${g.coinN === 1 ? 'coin' : 'coins'}`, g.coins); add(`Highest point, ${fmt(g.high)} m`, C.pay.high(g.high)); add('Tricks and stunts', g.trick); add(`${g.smashN} ${g.smashN === 1 ? 'prop' : 'props'} smashed`, g.smash);
    let again = g.extra; C.GIANTS.forEach((q, i) => { if (g.passed[i] && !g.newly.includes(i)) again += C.pay.again(i); }); add('Giants cleared again', again);
    g.newly.forEach(i => add(g.first[i] ? `Knocked down ${C.GIANTS[i].name}` : `First time over ${C.GIANTS[i].name}, full pay`, C.pay.first(i) * (g.first[i] ? .6 : 1)));
    for (const m of save.missions) if (g.done[m.k]) { add('Mission: ' + C.missionText(m), m.pay); save.lastM = m.k; } save.missions = save.missions.filter(m => !g.done[m.k]);
    const tot = L.reduce((a, b) => a + b[1], 0), rec = dist > save.best + .5; save.coins += tot; save.best = Math.max(save.best, dist); save.high = Math.max(save.high || 0, g.high); save.runs++; C.fillMissions(save); store();
    const nx = C.GIANTS[save.cleared], won = g.newly.length && !nx;
    $('rh').textContent = won ? 'You beat them all!' : g.newly.length ? `${C.GIANTS[g.newly[g.newly.length - 1]].name} cleared!` : rec && !g.far ? `New record: ${fmt(dist)} m` : `${fmt(all)} m`;
    $('rp').textContent = won ? `Every giant beaten` : nx ? (dist < nx.x ? `${fmt(Math.max(1, nx.x - dist))} m to ${nx.name}` : `Next: ${nx.name}`) : `Best ${fmt(save.best)} m`;
    if (sandbox) $('rp').textContent = 'Test mode: nothing saved';
    else if (real) $('rp').textContent = 'Test drive: nothing saved';
    L.length = 0;
    $('rl').replaceChildren(...L.map(([t, n]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = t; b.textContent = fmt(n); li.append(a, b); return li; })); $('rt').textContent = fmt(tot);
    $('run').hidden = true; chipsClear(); document.body.classList.remove('playing'); coinsUI();
    ads.won = real || sandbox ? 0 : tot; $('x2').hidden = true;
    if (!quick) setTimeout(() => { if (mode === 'done') adBreak(() => { if (mode !== 'done') return; g.endAt = performance.now(); $('x2').hidden = !(tot > 0 && adReady('reward')); $('result').hidden = false; if (!touch) $('rr').focus({ preventScroll: true }); }); }, g.newly.length ? 900 : 600);
    else $('result').hidden = false;
  }
  function leave(next) { $('result').hidden = true; if (!real && save.seen < save.cleared && save.cleared < C.GIANTS.length) { save.seen = save.cleared; store(); reveal(save.cleared, next); } else next(); }
  function reveal(i, next) {
    const q = C.GIANTS[i]; mode = 'reveal'; g.rev = { q, t: 0, next }; $('home').hidden = true; $('reveal').hidden = false; $('rvn').textContent = q.name; $('rvl').textContent = q.line; $('rvs').textContent = `Level ${i + 1} of ${C.GIANTS.length}. ${q.h} m tall, ${fmt(q.x)} m from the ramp.`; SND.bonk();
    cam.position.set(q.x - q.h * 1.5, q.h * .16, q.h * .7);
  }
  function endReveal() { if (mode !== 'reveal') return; const n = g.rev.next; $('reveal').hidden = true; mode = 'wait'; n(); }

  // ---------- per-step physics
  const CR = 1.7;
  function hitTest(q, px, py, pz) { // deepest overlap with a giant, gives normal + depth
    const x = px - q.def.x; let best = null;
    for (const k of q.col) {
      let nx, ny, nz, d;
      if (k.k === 'c') { const ax = k.a[0], ay = k.a[1], az = k.a[2], bx = k.b[0] - ax, by = k.b[1] - ay, bz = k.b[2] - az, t = clamp(((x - ax) * bx + (py - ay) * by + (pz - az) * bz) / (bx * bx + by * by + bz * bz), 0, 1); nx = x - ax - bx * t; ny = py - ay - by * t; nz = pz - az - bz * t; const l = Math.hypot(nx, ny, nz) || 1e-6; d = k.r + CR - l; nx /= l; ny /= l; nz /= l; }
      else if (k.k === 'e') { const a = k.sx + CR, b = k.sy + CR, e = k.sz + CR, u = (x - k.x) / a, v = (py - k.y) / b, w = (pz - k.z) / e, l = Math.hypot(u, v, w); if (l >= 1) continue; nx = u / a; ny = v / b; nz = w / e; const m = Math.hypot(nx, ny, nz) || 1e-6; nx /= m; ny /= m; nz /= m; d = (1 - l) * Math.min(a, b, e); }
      else { const dx = k.sx + CR - Math.abs(x - k.x), dy = k.sy + CR - Math.abs(py - k.y), dz = k.sz + CR - Math.abs(pz - k.z); if (dx <= 0 || dy <= 0 || dz <= 0) continue; nx = ny = nz = 0; if (dx < dy && dx < dz) { nx = Math.sign(x - k.x) || -1; d = dx; } else if (dy < dz) { ny = Math.sign(py - k.y) || 1; d = dy; } else { nz = Math.sign(pz - k.z) || 1; d = dz; } }
      if (d > 0 && (!best || d > best.d)) best = { nx, ny, nz, d };
    }
    return best;
  }
  function giants(dt) {
    g.bonk = Math.max(0, g.bonk - dt); g.ghost = Math.max(0, g.ghost - dt); slowT = g.lip > 0 && !calm ? .38 : 1; g.lip = Math.max(0, (g.lip || 0) - dt / Math.max(.3, slow));
    W.giants.forEach((q, i) => {
      const dx = c.x - q.def.x, u = q.def.h / 10;
      if (mode === 'air' && i === save.cleared && !c.crashed && !q.fall && !g.push && c.vx < 160 && dx < 2 * u && dx > -(Math.max(24, c.vx * .5) + 2 * u) && c.y < q.def.h * 1.5) slowT = calm ? 1 : .36;
      if (dx > 2 * u && !g.passed[i] && c.x > 0) {
        g.passed[i] = true; const over = (g.over && g.over[i] != null ? g.over[i] : c.y) - q.def.h;
        if (g.ko[i]) ; else if (over < -q.def.h * .5) { bonus(60 + i * 60, 'Through the legs!', true); SND.perfect(); } else if (over < 4 + q.def.h * .07) { bonus(25 + i * 30, 'Close shave'); SND.good(); }
        if (i >= save.cleared && g.high > 6000 && ((c.y > 6000 && g.spaced) || i > save.cleared)) { if (!g.tooHigh) { g.tooHigh = true; pop('One giant per trip to space'); } }
        else if (i >= save.cleared) { if (c.y > 6000) g.spaced = true; save.cleared = i + 1; g.newly.push(i); g.first[i] = !!g.ko[i]; store(); pop(`Level ${i + 1} cleared!`, true); SND.win(); W.fx.confetti(c.x + 8, c.y, c.z, c.vx); flash(.35); goalUI(); }
      }
      if (Math.abs(dx) < u * .3) (g.over = g.over || {})[i] = c.y;
      if (Math.abs(dx) > u * 7) return;
      const h = g.ghost > 0 || q.fall ? null : hitTest(q, c.x, c.y + 1.3, c.z); if (!h) return;
      if (c.vy < -25 && c.y > q.def.h * .72 && !c.crashed && !(g.meteor > 0)) { // falling onto a giant's head: it works like a trampoline
        if (isHuge()) { g.ghost = .6; q.bonk(); stat('head'); slingshot(q.def.h + 2); return; }
        const H = Math.max(stored(.6), q.def.h * .5); g.bn = (g.bn || 0) + 1; c.y = Math.max(c.y, q.def.h + 2); climb(H); mode = 'air'; g.flip = g.roll = 0; c.pitch = c.roll = c.w = 0; c.vx = Math.max(c.vx, 45) * 1.08; g.ghost = .6; q.bonk(); stat('head'); bonus(60 + i * 50, 'Head bounce!', true); SND.boing(); SND.boom(); bump(1.5); flash(.4); W.fx.confetti(c.x, c.y, c.z, c.vx); return;
      }
      const v = Math.hypot(c.vx, c.vy); c.x += h.nx * h.d * (v < 14 ? 1 : 0);
      if (v >= 14) { // plough straight through: the giant goes down, the car keeps going
        const keep = g.meteor > 0 || big() ? 1 : 1 - .12 / st.tough; c.vx = Math.max(c.vx * keep, 14); if (c.vy < 0) c.vy *= .35; c.vy += 5; g.ko[i] = true; stat('ko'); q.ko(c.z >= 0 ? -1 : 1, v); g.ghost = .15;
        if (mode === 'ground') { mode = 'air'; g.landed = false; g.maxY = 0; } bonus(40 + i * 35, `${q.def.name} knocked down!`, true); SND.boom(); SND.bonk(); bump(1.9); flash(.4);
        W.fx.burst(c.x + 4, c.y, c.z, ['#ff6a13', '#ffffff', '#ffd21f'], 60, c.vx, 1.6 + q.def.h / 120); W.fx.puff(q.def.x, 4, 0, '#ffffff', 26, 4 + q.def.h / 25, 26); return;
      }
      c.y += h.ny * h.d; c.z += h.nz * h.d; const vn = c.vx * h.nx + c.vy * h.ny + c.vz * h.nz; if (vn < 0) { c.vx -= vn * h.nx; c.vy -= vn * h.ny; c.vz -= vn * h.nz; } // too slow: just lean on it
    });
  }
  let slowT = 1;
  function crashNow() { if (!c.crashed) { vib(150); c.crashed = true; g.mo = g.moL = 0; g.push = null; g.trick += Math.round(g.bank * .5); g.bank = 0; } }

  const big = () => g.big > 0 || g.card === 'big';
  function hitProps() {
    const reach = g.meteor > 0 ? 9 : big() ? 5 : 0;
    if (mode === 'ground') { const q = springHere(); if (q && Math.abs(c.vx) > 12) spring(q); }
    for (const p of props) {
      if (p.dead || p.kind === 'tramp' || Math.abs(p.x - c.x) > 9 + reach) continue;
      const d = p.d, cy = c.y + 1.2, dx = c.x - p.x, dz = c.z - p.z, ty = d.air ? p.y : 2.2, r = d.r * (d.air ? 1 : 1.1) + 1.3 + (d.flat || d.bounce ? 0 : reach);
      if (d.flat ? (Math.abs(dx) > r || Math.abs(dz) > r || c.y > 1.5) : (Math.abs(dx) > (d.ring ? 4 : r) || Math.hypot(d.ring ? 0 : dx, dz, cy - ty) > (d.ring ? 5.6 : r))) continue;
      p.dead = true; const z = zi();
      if (d.hole) { if (!g.blast) enterHole(p); continue; } if (d.mega) { ride(p); continue; } if (d.gift) { openGift(p); continue; }
      if (d.pick) { p.m.visible = false; addMo(.5); stat('power'); SND.power(); W.fx.puff(p.x, p.y, p.z, d.color, 16, 1.4, 16); if (d.pick === 'fuel') { c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .6); pop('Nitro refill!', true); } else if (d.pick === 'life') { g.life = 1; pop('Second chance ready', true); } else { g.dbl = 9; pop('Double coins!', true); } continue; }
      if (d.ring && spent()) { p.m.visible = false; continue; } if (d.ring) { stat('rings'); const v = Math.hypot(c.vx, c.vy), k = v < st.topV ? 1 + (6 + v * .03) / v : 1; c.vx *= k; c.vy = c.vy * k + 3; c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .2); bonus(d.pay + z * 5, 'Speed ring'); SND.ring(); g.flame = .5; W.fx.puff(p.x, p.y, p.z, '#59f0ff', 14, 1.4, 14); p.m.visible = false; continue; }
      if (d.bounce) {
        if (d.air && spent()) { p.m.visible = false; continue; } const up = d.air ? 16 : 12; c.vy = Math.max(Math.abs(c.vy) * .95, up + 16 + st.H * .08); if (d.air) c.vx = Math.max(c.vx, 10); if (mode === 'ground') { mode = 'air'; g.landed = false; }
        if (c.crashed && !g.hitGiant) { c.crashed = false; c.w = 0; } // a trampoline gives you another go
        g.flip = g.roll = 0; SND.boing(); bump(.4); bonus(d.pay + z * 4, d.air ? 'Balloon bounce' : 'Trampoline'); if (d.air) { W.fx.burst(p.x, p.y, p.z, ['#ff4d7d', '#ffffff'], 30, 5); p.m.visible = false; } continue;
      }
      const v = Math.hypot(c.vx, c.vy); p.m.visible = !d.boom && punt(p, Math.abs(c.vx)); g.smash += d.pay + z * 5; g.smashN++; stat('smash'); addMo(.3);
      W.fx.burst(p.x, 1, p.z, d.kind === 'pins' ? '#fff' : [d.color, '#ffffff', d.color], 22, v * .7, 1.3);
      if (d.boom) { SND.boom(); bump(1.5); flash(.45); c.vy = Math.max(c.vy, 0) + 13 + st.H * .05; c.vx += 3; if (mode === 'ground') { mode = 'air'; g.landed = false; } g.flip = g.roll = 0; W.fx.puff(p.x, 2, p.z, '#ffb01f', 22, 3, 18); W.fx.puff(p.x, 3, p.z, '#4a4a55', 10, 3, 12); pop('Kaboom!'); }
      else { SND.smash(); bump(.7); W.fx.puff(p.x, 2, p.z, '#ffffff', 6, 1.6, 8); if (g.smashN % 5 === 0) pop(`${g.smashN} smashed!`); }
    }
  }
  function grabCoins() {
    const R = st.magnet, cy = c.y + 1.2; for (const k of W.coins) { if (k.got || Math.abs(k.x - c.x) > R + 4) continue; const d = Math.hypot(k.x - c.x, Math.max(0, Math.abs(k.y - cy) - Math.abs(c.vy) / 240), k.z - c.z); if (d < R + 1) { k.got = true; const v = C.pay.coin(zi()) * (g.dbl > 0 ? 2 : 1) * (g.card === 'coin' ? 2 : g.card === 'glass' ? .5 : 1); g.coins += v; g.coinN++; stat('coins'); addMo(.025); SND.coin(); W.fx.puff(k.x, k.y, k.z, '#ffe25a', 3, .5, 5); } }
  }
  // ---------- sky visitors: fly high enough and somebody drops by
  // Who lives where is listed in heights.js. Everyone moves relative to the car, so it works at any speed.
  const GUESTS = HEIGHTS.GUESTS, ease = t => t * t * (3 - 2 * t), cast = HEIGHTS.cast; let guest = null;
  function callGuest(d) {
    const v = cast[d.k] || (cast[d.k] = HEIGHTS.being(d.k)); W.scene.add(v.root); v.root.visible = true; v.root.scale.setScalar(d.size || 1); v.root.rotation.set(0, 0, 0);
    guest = { d, v, t: 0, hit: false, side: Math.random() < .5 ? -1 : 1, z: rr(-8, 8), far: 0 }; g.met[d.k] = true; if (d.hello) pop(d.hello, true); if (d.snd) SND.creature(d.snd); else if (d.hello) SND.power();
  }
  function dropGuest() { if (guest) { guest.v.root.visible = false; W.scene.remove(guest.v.root); guest = null; } g.grab = 0; }
  // The strange ones start as a dot in the distance, come closer, but never right up to the car. They are placed in the view, so you always see them.
  const FAR = { cross: [190, .07], chase: [130, .085], stare: [620, .12] }, fd = new THREE.Vector3(), fr = new THREE.Vector3(), fu = new THREE.Vector3(); // distance they stop at, how big they look there
  function farOff(q, r, t, dt, i, how) {
    const [H, size] = FAR[how], inn = 1 - Math.pow(1 - clamp(t / 2.8, 0, 1), 3), end = how === 'chase' ? (q.hit || q.bit) : t > (how === 'stare' ? 7 : 6); q.far = Math.min(1, q.far + (end ? dt / 1.5 : 0)); const o = q.far * q.far, D = H * (1 + 8 * (1 - inn) + 9 * o);
    cam.getWorldDirection(fd); q.dir ? q.dir.lerp(fd, 1 - Math.exp(-2.5 * dt)).normalize() : q.dir = fd.clone(); fr.set(-q.dir.z, 0, q.dir.x).normalize(); fu.crossVectors(fr, q.dir); const wild = how === 'chase' && !end ? 1 : .3;
    const u = q.side * (.07 + .1 * (1 - inn)) + Math.sin(t * 1.7) * .045 * wild, w = .29 + Math.sin(t * 2.3) * .035 * wild + o * .25; r.position.copy(cam.position).addScaledVector(q.dir, D).addScaledVector(fr, u * D).addScaledVector(fu, w * D);
    r.rotation.set(0, -Math.atan2(q.dir.z, q.dir.x), Math.asin(clamp(q.dir.y, -1, 1))); r.scale.setScalar(size * H / (r.userData.R || 10) * Math.min(1, t * 2));
    if (how === 'chase') { if (t > 2.8 && !end) { g.grab = 1; bump(.2); if (Math.abs(c.wr) > 2.5 || g.meteor > 0) { q.hit = true; g.grab = 0; if (!g.blast) c.vy = Math.max(c.vy, -400) + 70 * tired(); meet(q, i); SND.whack(); vib(50); } else if (t > 6.6) { q.bit = true; g.grab = 0; g.mo *= .5; g.moL = Math.floor(g.mo); c.fuel *= .5; pop('It drained half your nitro!', true); SND.bonk(); bump(1.2); vib([40, 30, 80]); } } }
    else if (!q.hit && t > 3.4) { q.hit = true; c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .15); meet(q, i); }
    if (q.far >= 1) dropGuest();
  }
  function guests(dt) {
    if (!guest) { g.guestT -= dt; if (g.guestT < 0 && mode === 'air' && !c.crashed && c.vx > 25 && !(g.blast && g.blast.warp) && !(g.boomT > 0) && !g.hole) { const l = GUESTS.filter(d => c.y > d.min && c.y < d.max && !(g.blast && d.min < 1e5)); if (!l.length) { g.guestT = .5; return; } const fresh = l.filter(d => !g.met[d.k]); g.guestT = c.y > 1e5 ? rr(1.2, 3) : c.y > 16000 ? rr(9, 16) : openSky() ? rr(12, 20) : rr(3, 6); callGuest(any(fresh.length ? fresh : l)); } return; }
    const q = guest, r = q.v.root, t = q.t += dt, i = GUESTS.indexOf(q.d), how = q.d.how;
    if (q.d.min >= 1e5) return farOff(q, r, t, dt, i, how);
    if (how === 'hero') { // catches up from behind, flies alongside, shoves you forward, then zooms off
      const a = ease(clamp(t / 1.3, 0, 1)), o = ease(clamp((t - 4.2) / 1.2, 0, 1)); r.position.set(c.x - 50 + a * 62 + o * 190, c.y + 4.5 + Math.sin(t * 2) * 1.2 + o * 70, c.z * .7 + (16 - a * 8)); r.rotation.y = .5 * a * (1 - o); if (o > 0 && Math.random() < dt * 50) W.fx.puff(r.position.x - 7, r.position.y, r.position.z, '#ffd21f', 1, .8, 2);
      if (!q.hit && t > 2) { q.hit = true; c.vx = Math.max(c.vx, Math.min(c.vx * 1.14, st.topV)); c.vy = Math.max(c.vy, 0) + 14; meet(q, i); g.flame = .9; SND.blast(); } if (t > 5.6) dropGuest();
    } else if (how === 'ufo') { // hovers above and lifts you with its beam
      const a = ease(clamp(t / 1, 0, 1)), o = ease(clamp((t - 4) / 1, 0, 1)); r.position.set(c.x + 8 + (1 - a) * 260 + o * 60, c.y + 14 + (1 - a) * 90 + o * 160, c.z * .6 + Math.sin(t * 1.3) * 2); if (t > 1 && t < 4 && !c.crashed) { if (!q.hit) c.vy += 60; if (!q.hit) { q.hit = true; meet(q, i); } } if (t > 5.2) dropGuest();
    } else { // crosses your path: touch it for a reward
      const x = 430 - t * 78; r.position.set(c.x + x, c.y + 1.5 + Math.sin(t * 2) * 2, clamp(q.z + Math.sin(t * .9) * 4 * q.side, -13, 13));
      if (!q.hit && Math.abs(x) < 9 && Math.abs(r.position.z - c.z) < 10) { q.hit = true; const L = g.lifts || (g.lifts = {}); if (!L[q.d.k]) { L[q.d.k] = true; if (!g.blast && !spent()) c.vy = c.vy < -400 ? c.vy * .45 : Math.max(Math.abs(c.vy) * .6, 24 + st.H * .05 + Math.min(120, c.y * .004)); c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .3); } meet(q, i); W.fx.confetti(r.position.x, r.position.y, r.position.z, c.vx); SND.boing(); }
      if (x < -60) dropGuest();
    }
  }
  function meet(q, i) { stat('meet'); bonus(40 + i * 30 + zi() * 12, q.d.say, true); SND.power(); }
  function landed(kind) {
    const big = g.maxY > 12; g.maxY = 0;
    if (kind === 'crash') { crashNow(); pop('Wipeout', true); SND.crash(); bump(1.4); W.fx.burst(c.x, 0, c.z, ['#ffffff', '#ff6a13', '#6b7482'], 34, c.vx); W.fx.puff(c.x, 1, c.z, '#ffffff', 18, 2.6, 14); }
    else if (kind === 'bounce') { SND.smash(); bump(.7); W.fx.puff(c.x, .5, c.z, '#ffffff', 10, 2, 10); W.fx.burst(c.x, 0, c.z, '#9aa3b5', 8, c.vx); }
    else if (kind !== 'roll' && big) { const ok = kind === 'clean'; if (ok) { stat('clean'); bonus(20 + zi() * 15, 'Clean landing'); } else { pop('Rough landing'); g.mo *= .5; g.moL = Math.floor(g.mo); } SND.land(); bump(ok ? .5 : .9); W.fx.puff(c.x, .4, c.z, '#ddd6c8', 20, 2.2, 13); }
    if (!c.crashed) { g.trick += g.bank; g.bank = 0; } g.landed = true; g.flip = g.roll = 0;
  }
  const inp = () => ({ gas: keys.U, L: keys.L, R: keys.R, up: keys.U && fresh.U, dn: keys.D && fresh.D, x: keys.X && fresh.X, n: keys.N, q: keys.Q, e: keys.E });
  function sim(dt) {
    const k = inp(); g.t += dt; g.chainT = Math.max(0, g.chainT - dt); if (!g.chainT) g.chain = 0; g.dbl = Math.max(0, g.dbl - dt); top('top', Math.round((mode === 'ramp' ? c.v : Math.hypot(c.vx, c.vy)) * 3.6)); if (mode === 'air') { g.s.air = (g.s.air || 0) + dt; } if (mode !== 'ramp') momentum(dt); checkMissions(); const steer = clamp((k.R ? 1 : 0) - (k.L ? 1 : 0) + g.axis + (save.tilt === false || !touch ? 0 : GESTURES.tilt.axis()), -1, 1); for (const q of ['big', 'tiny', 'meteor']) if (g[q] > 0 && (g[q] -= dt) <= 0) { g[q] = 0; if (q === 'meteor') g.mo = g.moMax * .35; g.moL = Math.floor(g.mo); }
    if (!g.rec && mode !== 'ramp' && save.best > 150 && c.x > save.best) { g.rec = true; bonus(40 + zi() * 20, 'New distance record!', true); SND.perfect(); SND.voice('record'); W.fx.confetti(c.x + 8, c.y, c.z, c.vx); }
    if (mode === 'ramp') {
      if (!g.went && c.v > 4) { g.went = true; SND.voice('go'); }
      const nit = k.n && c.v > 3; const done = C.stepRamp(c, st, ramp, k.gas || touch, nit, dt); g.nit = nit && c.fuel > 0;
      c.vz += ((c.v > 2 ? steer * 13 : 0) - c.vz) * Math.min(1, 9 * dt); c.z = clamp(c.z + c.vz * dt, -11.2, 11.2);
      for (const p of pads) if (!p.used && Math.abs(p.s - c.s) < 2.4 && Math.abs(p.z - c.z) < 3.6) { p.used = true; stat('pads'); c.v += 7.5 + c.v * .035; SND.ring(); g.flame = .4; pop('Boost!'); W.fx.puff(c.x, c.y + 1, c.z, '#59f0ff', 6, .45, 7); }
      // gears: every shift kicks the camera, dips the revs and spits flame
      const u = c.v / C.BIG, top = 22 + g.gear * 24; if (u > top && g.gear < 8) { g.gear++; g.shift = .16; g.flame = Math.max(g.flame || 0, .22); bump(.35); SND.shift(); W.fx.puff(c.x - 4, c.y + 1, c.z, '#ffb01f', 3, .5, 5); } g.shift = Math.max(0, g.shift - dt);
      if (c.turbo >= 1 && !g.full) { g.full = true; pop('Full turbo!'); SND.turbo(); bump(.8); g.flame = 9; }
      if (c.turbo < .9 && g.full) { g.full = false; g.flame = 0; }
      for (const q of ramp.gates) if (!q.hit && c.s >= q.s) { q.hit = true; g.kick = 1; SND.gate(u); bump(.15 + u * .0022); }
      if (k.gas && c.v < 16 && Math.random() < dt * 40) W.fx.puff(c.x - 3, c.y + .3, c.z + rr(-1.6, 1.6), '#f4f4f8', 1, .6, 4);
      grabCoins(); if (done) launch(); return;
    }
    // lateral
    const lim = LANE; c.vz += ((c.crashed ? c.vz * .9 : steer * (mode === 'air' ? 13 : 11)) - c.vz) * Math.min(1, 6 * dt); c.z += c.vz * dt; if (Math.abs(c.z) > lim) { c.z = clamp(c.z, -lim, lim); c.vz *= -.4; }
    if (mode === 'air') {
      if (g.auto) { const a = g.auto, s = a.s; if (a.k === 'f') { k.up = s > 0; k.dn = s < 0; a.r += Math.abs(c.w) * dt; } else { k.e = s > 0; k.q = s < 0; a.r += Math.abs(c.wr) * dt; } if (a.r > 6.1) { if (--a.n > 0) a.r -= 6.2832; else g.auto = null; } if (c.crashed) g.auto = null; }
      if (g.lipT > 0) { g.lipT -= dt; if (g.lipT <= 0 && !g.judged) { g.judged = true; pop('Missed the boost'); SND.miss(); } }
      g.air += dt; g.maxY = Math.max(g.maxY, c.y); const flip = (k.dn ? 1 : 0) - (k.up ? 1 : 0); g.nit = (k.x || k.n) && c.fuel > 0 && !c.crashed;
      const flown = swoop(dt), p0 = c.pitch; C.stepAir(c, st, flown ? 0 : flip, g.nit, dt); if (flown) { c.pitch = p0; c.w = 0; } if (g.nit && !g.blast && !g.push && c.y > 500 && c.vy < 350) c.vy += st.nitroA * Math.min(6, c.y / 1500) * tired() * dt; if (g.blast) rising(dt); // thin air makes nitro stronger
      const rl = (k.e ? 1 : 0) - (k.q ? 1 : 0); if (flown) ; else if (!c.crashed) { if (rl) { c.wr += (rl * st.spin * 1.5 - c.wr) * Math.min(1, 10 * dt); c.roll += c.wr * dt; g.roll += c.wr * dt; } else { const t = Math.round(c.roll / 6.2832) * 6.2832; c.wr = 0; const dr = (t - c.roll) * Math.min(1, 7 * dt); c.roll += dr; g.roll += dr; } } else c.roll += 3 * dt;
      if (!c.crashed) {
        g.flip += c.pitch - p0; const z = zi(), fill = () => { if (!spent()) c.fuel = Math.min(st.nitroT, c.fuel + st.nitroT * .1); };
        if (Math.abs(g.flip) > 5.9) { const b = g.flip > 0; g.flip -= Math.sign(g.flip) * 6.2832; g.combo = (g.combo || 0) + 1; stat('flips'); bonus(12 + z * 5, b ? 'Backflip' : 'Front flip'); SND.trick(g.combo); fill(); }
        if (Math.abs(g.roll) > 5.9) { g.roll -= Math.sign(g.roll) * 6.2832; g.combo = (g.combo || 0) + 1; stat('rolls'); bonus(9 + z * 4, 'Barrel roll'); SND.trick(g.combo); fill(); }
      }
      g.top = Math.max(g.top || 0, c.y); if (c.climb && c.vy <= 0) c.climb = false;
      if (c.vy > 0 && c.y > 1500 && !g.push && !g.blast) c.vy -= C.G * Math.min(9, 1 / tired() - 1) * dt; if (c.vy < 0 && !g.push && !g.blast) { g.fallT = (g.fallT || 0) + dt; c.vy -= C.G * (1.5 + Math.min(8, g.fallT * .9) * (1 + Math.min(12, c.y / 25000))) * dt; } else g.fallT = 0; // the longer the drop, the harder it pulls
      if (c.vy > 0 && !g.blast && c.y > st.sky) c.vy -= c.vy * 2 * dt;
      if (c.vy < 0) g.vFall = Math.max(g.vFall || 0, -c.vy); else if (g.blast) g.vFall = 0;
      const sp = c.y <= 1.6 && c.vy < 0 && springHere(); if (c.y <= 1.6 && c.vy < 0 && !g.blast && isHuge()) { if (sp) { sp.squash = 1; stat('springs'); } slingshot(); } else if (sp) spring(sp);
      else if (g.blast) { if (c.y < .2) c.y = .2; } else if (c.y <= 0 && g.meteor > 0) crater();
      else if (c.y <= 0) { if (Math.abs(C.wrap(c.roll)) > .9 && !c.crashed) c.pitch = Math.PI; if (g.life && !c.crashed && Math.abs(C.wrap(c.pitch)) > 1) { g.life--; c.pitch = c.roll = 0; pop('Saved!', true); SND.power(); } g.auto = null; const hit = -c.vy, hard = C.touchGround(c), M = g.mo / 10; regrip(); if (hard === 'clean') { c.vx *= 1 + .05 * M; if (hit > 9) c.vy = hit * (.2 + .4 * M); } if (hard !== 'crash' && !c.crashed && rebound(hit)) return; landed(hard); if (c.vy < 2.5) { c.vy = 0; mode = 'ground'; } g.combo = 0; if (!c.crashed) c.roll = 0; }
    } else if (c.vy > 1 && !c.crashed) { mode = 'air'; g.landed = false; g.maxY = 0; c.y = .2; } else { c.vy = 0; C.stepGround(c, dt); c.y = 0; g.nit = (k.x || k.n) && c.fuel > 0 && !c.crashed; if (g.nit) { c.fuel -= dt; c.vx += (st.nitroA * 1.3 + 12 + c.vx * .3) * dt; } if (Math.abs(c.vx) > 8 && Math.random() < dt * 40) W.fx.puff(c.x - 2, .4, c.z, c.crashed ? '#8b8f9c' : '#ddd6c8', 1, 1.1, 4); }
    giants(dt); hitProps(); grabCoins(); pave(c.x + 1100); guests(dt); boosters(dt); attacks(dt); moonshot(dt); holes(dt); bombing(dt); trip(); layers(dt); if (mode === 'air' && !c.crashed && g.t - g.seedT > (openSky() ? 3.6 : 1.1) && c.y > 18 && c.vx > 20 && Math.abs(c.vy) < 900 && !g.blast) { g.seedT = g.t; seed(); } if (c.y < 0) c.y = 0;
    g.best = Math.max(g.best, c.x);
    g.idle = Math.hypot(c.vx, c.vy) < 2.2 ? g.idle + dt : 0; if ((g.idle > .6 && !g.fuse && !(g.idle < 2.2 && BOMBS.some(b => stock(b.id)))) || c.x < -30 || g.t > 900) endRun();
  }

  // ---------- visuals
  function place(dt) {
    if (guest) guest.v.tick(time, guest);
    if (briefT > 0 && mode === 'home' && (briefT -= dt) <= 0) $('brief').classList.add('off');
    if (dt) { g.size += ((g.big > 0 ? 2.7 : g.card === 'big' ? 1.8 : 1) * (g.tiny > 0 ? .45 : 1) - g.size) * Math.min(1, 7 * dt); } else g.size = g.card === 'big' ? 1.8 : 1; model.root.scale.setScalar(g.size || 1);
    fire.visible = g.meteor > 0; if (fire.visible) { fire.position.set(c.x, c.y + 1.6 * g.size, c.z); fire.rotation.z = Math.atan2(c.vy, c.vx); const f = Math.min(1, g.meteor * .8) * Math.max(1, g.size * .8); fire.children.forEach(m => m.scale.setScalar(m.userData.s * f * rr(.85, 1.15))); if (dt && Math.random() < dt * 60) W.fx.puff(c.x - 8, c.y + 1, c.z, any(['#ff6a13', '#ffd21f', '#ff3fa4']), 1, .6, 6); }
    const onR = mode === 'ramp' || mode === 'home' || mode === 'wait' || mode === 'reveal', th = c.pitch, k = 1.35, t = model.tilt; model.root.position.set(c.x, c.y, c.z);
    v1.set(onR ? -Math.sin(th) * k : 0, onR ? Math.cos(th) * k : k, 0); if (dt) t.position.lerp(v1, 1 - Math.exp(-12 * dt)); else t.position.copy(v1);
    t.rotation.set(c.roll, clamp(-c.vz * .022, -.3, .3), c.pitch);
    const v = onR ? c.v : c.vx; for (const w of model.wheels) w.rotation.z -= v * dt / (model.R * 1.5);
    g.flame = Math.max(0, (g.flame || 0) - dt); const f = g.nit || g.flame > 0; model.flame.visible = f; if (f) { const s = rr(.8, 1.35); model.flame.scale.set(s, 1, 1); if (dt && Math.random() < .35) W.fx.puff(c.x - Math.cos(th) * 5, c.y + 1.3 - Math.sin(th) * 5, c.z, Math.random() < .5 ? '#ffb01f' : '#ffffff', 1, .45, 2); }
    model.beams.visible = W.cur.n > .25 || W.cur.storm > .35; if (model.under.visible) model.under.material.opacity = .55 + .2 * Math.sin(time * 3) + (g.nit ? .25 : 0);
    W.blob.position.set(c.x, .09, c.z); W.blob.visible = c.x > -2; const b = 2.6 + c.y * .02; W.blob.scale.set(b * 1.3, b, 1); W.blob.material.opacity = .34 * Math.max(.25, 1 - c.y / 260);
    for (const p of props) { if (p.fly) { const f = p.fly, m = p.m; f.t -= dt; f.y -= 26 * dt; m.position.x += f.x * dt; m.position.y += f.y * dt; m.position.z += f.z * dt; m.rotation.x += f.r * dt; m.rotation.z += f.q * dt; if (m.position.y < 0) { m.position.y = 0; f.y = Math.abs(f.y) * .45; f.x *= .6; f.z *= .6; f.r *= .6; f.q *= .6; } m.visible = f.t > 0; if (f.t <= 0) p.fly = null; continue; }
      const on = !p.dead && !p.gone && p.x - c.x < (p.d.mega || p.d.hole ? 2200 : 620) && p.x - c.x > -90; p.m.visible = on; if (on && p.d.air) { p.m.position.y = p.y + Math.sin(time * 1.5 + p.x) * .5; if (p.d.pick || p.d.gift) p.m.rotation.y = time * 2.4; if (p.d.mega || p.d.hole) { p.m.position.y = p.y; p.m.rotation.x = time * (p.d.hole ? .5 : 1.6); } } if (p.d.flat) { p.squash = Math.max(0, (p.squash || 0) - dt * 1.6); p.m.scale.y = 2.6 * (1 - Math.sin(p.squash * 14) * .45 * p.squash); } }
  }
  function camera(dt) {
    const tall = innerWidth < innerHeight ? 1.35 : 1; let k = 1 - Math.exp(-7 * dt), F = 60;
    if (mode === 'home') { const a = Math.sin(time * .25) * .14, d = (tall > 1 ? 13 : 16) * tall; eye.set(c.x - Math.cos(.62 + a) * d, c.y + 6.2, c.z + Math.sin(.62 + a) * d); look.set(c.x + 1, c.y + (tall > 1 ? 1.2 : .2), c.z); k = snap ? 1 : 1 - Math.exp(-3 * dt); }
    else if (mode === 'reveal') { const r = g.rev; r.t += dt; const q = r.q, e = Math.min(1, r.t / 3.6), s = e * e * (3 - 2 * e); cam.position.set(q.x - q.h * (1.7 - .35 * s) * tall, q.h * (.14 + .75 * s), q.h * (.75 - .95 * s)); cam.lookAt(q.x, q.h * (.38 + .1 * s), 0); c.revX = cam.position.x; if (r.t > 4.6) endReveal(); setFov(58); return; }
    else {
      const v = mode === 'ramp' ? c.v : Math.hypot(c.vx, c.vy); let dx = 1, dy = 0; if (mode === 'ramp') { dx = Math.cos(c.pitch); dy = Math.sin(c.pitch); } else if (mode === 'air' && v > 4 && c.vx > 0) { dx = c.vx / v; dy = clamp(c.vy / v, -.62, .6); }
      dir.lerp(v2.set(dx, dy), 1 - Math.exp(-3.2 * dt)); const on = mode === 'ramp', air = on ? 0 : 1, G = on ? c.turbo : 0;
      g.kick = Math.max(0, (g.kick || 0) - dt * 4); g.pull = (g.pull || 0) + ((on ? G * 5.5 - (g.shift > 0 ? 2.5 : 0) : 0) - (g.pull || 0)) * (1 - Math.exp(-4 * dt));
      const D = (((on ? 11.5 : 15) + Math.max(0, g.size - 1) * 9) + Math.min(12, v * .03) + g.pull) * tall; if (on && !calm) shake = Math.max(shake, Math.min(.42, v * .0006 + G * .1)); g.side = (g.side || 0) + (air * 8.5 - (g.side || 0)) * (1 - Math.exp(-1.6 * dt));
      eye.set(c.x - dir.x * D, c.y - dir.y * D + (on ? 5.4 - G * 1.5 : 6.2), c.z * .75 + g.side); look.set(c.x + dir.x * 13, c.y + dir.y * 13 + 1.5, c.z * .8 - g.side * .25); F = 58 + Math.min(30, v * .13) + (g.nit ? 8 : 0) + G * 9 + g.kick * 5 + (g.push && !calm ? 9 : 0); k = 1 - Math.exp(-(11 + v * .12) * dt);
      if (g.tun > 0) F += 14 * g.tun; if (g.boomT > 0 && !calm) { const s = Math.min(1, g.boomT * 2.2, (1.9 - g.boomT) * 5); eye.lerp(v2.set(c.x - 20 * tall, c.y + 5, c.z + 9 * tall), s); look.lerp(v1.set(c.x + 30, c.y + 7, c.z - 9), s); }
      if (mode === 'done') { const a = time * .35; eye.set(c.x - 16 * Math.cos(a), c.y + 8, c.z + 16 * Math.sin(a)); look.set(c.x, c.y + 2, c.z); k = 1 - Math.exp(-2 * dt); F = 58; }
    }
    if (mode !== 'home' && c.x > 0) for (const q of W.giants) if (!q.fall && Math.abs(eye.x - q.def.x) < q.def.h * .75) for (let i = 0; i < 5; i++) { // keep the camera out of giants
      const h = hitTest(q, eye.x, eye.y, eye.z); if (!h) break; eye.x += (h.nx - .5) * (h.d + 2); eye.y += Math.max(0, h.ny) * (h.d + 2); eye.z += (h.nz + .5) * (h.d + 2);
    }
    eye.y = Math.max(2.2, eye.y); if (snap) { k = 1; snap = false; cur.copy(look); }
    cam.position.lerp(eye, k); cur.lerp(look, k); shake = Math.max(0, shake - dt * 2.6); const s = shake * shake * .9; if (s) cam.position.add(v1.set(rr(-s, s), rr(-s, s), rr(-s, s))); cam.position.y = Math.max(1.4, cam.position.y); cam.lookAt(cur); if (!calm && mode !== 'home' && mode !== 'done') cam.rotateZ(roll += (-c.vz * .006 - roll) * Math.min(1, 5 * dt)); setFov(F, dt);
  }
  let snap = true, roll = 0; const cur = new T.Vector3();
  const setFov = (f, dt) => { fov += (f - fov) * (dt ? 1 - Math.exp(-5 * dt) : 1); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } };

  // ---------- HUD
  const last = {}; const put = (id, t) => { if (last[id] !== t) { last[id] = t; $(id).textContent = t; } };
  function goalUI() { W.goal(W.giants[save.cleared]); const n = C.GIANTS[save.cleared]; g.gx = n ? n.x : 0; }
  // Popups: each one has a home on the screen, shows when something changes, then leaves.
  const AREA = { top: 'cTop', left: 'cLeft', car: 'cCar', low: 'cLow' }, chips = {}; let clock = 0;
  function chip(id, area, text, ttl, o) {
    let q = chips[id]; if (!q) { const el = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), im = document.createElement('img'), w = document.createElement('span'); im.alt = ''; w.append(b, s); el.append(im, w); q = chips[id] = { el, b, s, im }; el.className = 'chip ' + id; el.hidden = true; $(AREA[area]).append(el); }
    if (q.t !== text) q.b.textContent = q.t = text; const sm = o && o.small || ''; if (q.sm !== sm) { q.s.textContent = q.sm = sm; q.s.hidden = !sm; } const fc = o && o.face || ''; if (q.fc !== fc) { q.fc = fc; q.im.hidden = !fc; if (fc) q.im.src = fc; }
    q.until = clock + (ttl || 1.6); if (!q.on) { q.on = true; q.el.hidden = false; q.el.offsetWidth; q.el.classList.add('in'); }
  }
  function chipsTick(dt) { clock += dt; for (const k in chips) { const q = chips[k]; if (q.on && clock > q.until) { q.on = false; q.el.classList.remove('in'); q.off = clock + .3; } else if (!q.on && q.off && clock > q.off) { q.off = 0; q.el.hidden = true; } } }
  const chipsClear = () => { for (const k in chips) { chips[k].until = 0; chips[k].on = false; chips[k].off = 0; chips[k].el.hidden = true; chips[k].el.classList.remove('in'); } $('coach').classList.remove('in'); $('pill').classList.remove('show'); };
  const HAND = 'M18 25V9a4 4 0 0 1 8 0v11l11 2.600a5 5 0 0 1 4 5.600l-1.500 9.500a8 8 0 0 1-8 6.800h-8a9 9 0 0 1-7.400-3.900L8.600 30a3.600 3.600 0 0 1 5.700-4.400z', PHONE = 'M15 4h18a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zm1 5v27h16V9z';
  function coach(id, gest, text) { // each lesson plays for a moment, once a run, over the first few runs
    if (!text) return $('coach').classList.remove('in'); if (g.seen[id] > 2.6) return false; g.seen[id] = (g.seen[id] || 0) + g.hd; if (g.seen[id] > 2.6) { $('coach').classList.remove('in'); return false; }
    if (last.coach !== id) { last.coach = id; $('coach').dataset.g = gest; $('ctext').textContent = text; $('cpath').setAttribute('d', gest === 'tilt' ? PHONE : HAND); $('cpath').setAttribute('fill-rule', 'evenodd'); } $('coach').classList.add('in'); return true;
  }
  const arc = (id, bg, on, f, hot) => { const e = $(id); e.classList.toggle('on', on); $(bg).classList.toggle('on', on); if (on) e.style.strokeDasharray = `${clamp(f, 0, 1) * 100} 200`; if (hot != null) e.classList.toggle('hot', hot); };
  function hud(dt) {
    g.hd = dt; const air = mode === 'air' || mode === 'ground', G = C.GIANTS[save.cleared], n = save.runs < 4;
    put('lAlt', fmt(Math.max(0, c.y))); const far = Math.max(0, c.x) + (g.far || 0); put('lDis', far < 1e6 ? fmt(far) : (far / 1e6).toFixed(2) + 'M'); // height and distance, nothing else
    // where the car is on screen: the gauges and its popups follow it
    v1.set(c.x, c.y + 1.4, c.z).project(cam); const X = clamp((v1.x + 1) / 2 * innerWidth, 70, innerWidth - 70), Y = clamp((1 - v1.y) / 2 * innerHeight, 110, innerHeight - 110); $('ring').style.transform = $('cCar').style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
    // start: who is next
    if (!g.hi) { g.hi = true; if (G) chip('goal', 'top', G.name, 3.2, { small: `${fmt(G.x)} m away`, face: faces[save.cleared] }); else chip('goal', 'top', 'Endless road', 3, { small: `Best ${fmt(save.best)} m` }); g.left = G ? [.5, .2] : []; g.fuel0 = c.fuel; g.mo0 = 0; g.coins0 = 0; g.nitOn = g.moOn = 0; }
    // distance and how far is left
    const inW = !!(g.blast && g.blast.warp); if (last.inW !== inW) { last.inW = inW; $('wrp').classList.toggle('on', inW); document.body.classList.toggle('warp', inW); } if (inW && time - (g.wt || 0) > .03) { g.wt = time; put('wAlt', fmt(c.y)); put('wDis', fmt(c.x + g.far)); const w = $('wrp').style; w.transform = `scale(${1 + .15 * clamp(g.blast.t / g.blast.T, 0, 1)})`; w.color = `hsl(${Math.floor(time * 8) * 47 % 360} 100% 72%)`; }
    if (air && G && g.left.length && G.x > c.x && G.x - c.x < G.x * g.left[0]) { g.left.shift(); if (G.x > 500) { chip('goal', 'top', `${fmt(Math.max(100, Math.round((G.x - c.x) / 100) * 100))} m to go`, 2, { small: G.name, face: faces[save.cleared] }); } }
    // gauges: nitro on the left, momentum on the right, only while they move
    if (Math.abs(c.fuel - g.fuel0) > .004) { g.nitOn = 1.1; g.fuel0 = c.fuel; } if (g.mo - g.mo0 > .25 || g.meteor > 0) { g.moOn = 1.3; g.mo0 = g.mo; } if (g.mo < g.mo0) g.mo0 = g.mo; g.nitOn -= dt; g.moOn -= dt;
    arc('nitA', 'nitB', air && g.nitOn > 0, c.fuel / st.nitroT); arc('momA', 'momB', air && g.moOn > 0, g.meteor > 0 ? g.meteor / g.metLen : g.mo / g.moMax, g.meteor > 0 || g.mo > g.moMax * .8);
    if (g.coins !== g.coins0) { g.coins0 = g.coins; g.pillT = 1.4; } g.pillT = (g.pillT || 0) - dt; $('pill').classList.toggle('show', g.pillT > 0); put('coins', fmt(save.coins + g.coins));
    // timed powers: shown when they start and again as they run out
    for (const [k, t] of [['dbl', 'Double coins'], ['big', 'Giant car'], ['tiny', 'Pocket-size']]) { const q = g[k]; if (q > (g['m' + k] || 0)) g['m' + k] = q; if (q > 0 && (q < 3 || q > g['m' + k] - 1.4)) chip(k, 'left', `${t} ${Math.ceil(q)}`, .25); if (q <= 0) g['m' + k] = 0; }
    if (g.hole && !g.hole.dead && mode === 'air') { const dz = g.hole.z - c.z; chip('boost', 'car', Math.abs(dz) < 7 ? 'Straight in!' : dz < 0 ? '\u2190 Warp hole' : 'Warp hole \u2192', .2); } if (g.grab) chip('grab', 'left', touch ? 'Flick sideways to shake it off!' : 'Q or E to shake it off!', .2);
    if (g.mark && !g.mark.dead && mode === 'air') { const dz = g.mark.z - c.z; chip('boost', 'car', Math.abs(dz) < 5 ? 'Booster ahead!' : dz < 0 ? '\u2190 Booster' : 'Booster \u2192', .2); }
    // launch: a ring closes on the car, tap when it meets the white one
    if (!g.judged) { const t = mode === 'ramp' ? (ramp.L - c.s) / Math.max(5, c.v) : g.lipT - .1, on = t < 1.1 && c.v > 12; $('tgt').classList.toggle('on', on); $('shr').classList.toggle('on', on); if (on) { const a = Math.abs(t); $('shr').setAttribute('r', clamp(62 + t * 92, 46, 170)); $('shr').style.stroke = a < .13 ? '#ffd21f' : a < .26 ? '#ff6a13' : '#31c6ff'; $('tgt').classList.toggle('gold', a < .08); if (!g.tapped) chip('tap', 'low', touch ? 'Tap when the rings meet' : 'Space when the rings meet', .2); } }
    else if (!g.ringOff) { g.ringOff = true; $('tgt').classList.remove('on'); $('shr').classList.remove('on'); }
    // lessons
    const tl = GESTURES.tilt.ok && save.tilt !== false; let L = null; if (mode === 'ramp') { if (!touch && c.v < 3) chip('low', 'low', 'Hold W or Up', .2); if (n && touch && c.s < ramp.L * .55) L = tl ? ['tilt', 'tilt', 'Lean to steer'] : ['drag', 'drag', 'Drag anywhere to steer']; }
    else if (n && mode === 'air' && !c.crashed) { if (touch) L = c.vy > 2 && c.fuel > 0 && !(g.seen.hold > 2.6) ? ['hold', 'hold', 'Hold for nitro'] : !(g.seen.up > 2.6) && c.y > 35 ? ['up', 'up', 'Flick up to flip'] : !(g.seen.side > 2.6) && c.y > 35 ? ['side', 'side', 'Flick sideways to roll'] : null; else chip('low', 'low', c.vy > 2 ? 'Hold Space for nitro' : c.y < 45 ? 'Tap S to level out' : 'Hold S to flip, Q or E to roll', .2); }
    if (L) { if (!coach(...L)) coach(); } else coach();
    // the action buttons light up only when they would do something
    { const inAir = mode === 'air' && !c.crashed, can = { aRocket: inAir && g.rockets > 0 && !(g.meteor > 0) && !g.blast, aNitro: (mode === 'air' || mode === 'ground') && !c.crashed && c.fuel > 0 }; for (const k in can) if (last[k] !== can[k]) { last[k] = can[k]; $(k).classList.toggle('off', !can[k]); }
      put('nRocket', g.rockets > 0 ? String(g.rockets) : ''); const f = Math.round(clamp(c.fuel / st.nitroT, 0, 1) * 100) + '%'; if (last.fN !== f) { last.fN = f; $('fNitro').style.setProperty('--f', f); } }
    { const on = BOMBS.some(b => canBomb(b.id)); if (last.bombs !== on) { last.bombs = on; $('bombs').classList.toggle('off', !on); } }
    chipsTick(dt);
  }

  // ---------- level map: a portrait of every giant, taken with the real models
  const faces = window.FACES || []; // drawn once by tools/faces.js, see js/faces.js
  function levelMap() {
    $('map').replaceChildren(...C.GIANTS.map((q, i) => { const li = document.createElement('li'), L = W.ZONES[W.zoneAt(q.x).i], done = i < save.cleared, now = i === save.cleared; li.className = done ? 'done' : now ? 'now' : 'lock'; li.style.setProperty('--z', L.ground); li.style.setProperty('--y', L.top); if (faces[i]) { const im = document.createElement('img'); im.src = faces[i]; im.alt = ''; li.append(im); } const b = document.createElement('b'); b.textContent = now ? q.name : done ? '' : fmt(q.x) + ' m'; li.append(b); li.setAttribute('aria-label', `${q.name}, ${fmt(q.x)} m, ${done ? 'beaten' : now ? 'next' : 'still to come'}`); return li; }));
    const n = $('map').children[Math.min(9, save.cleared)]; if (n) $('map').scrollLeft = n.offsetLeft - $('map').clientWidth / 2 + 30;
  }

  // ---------- garage
  const IC = { engine: '<path d="M5 13h5V9h12v4h4l3 4v8h-5l-3 3H10v-5H5z" fill="#ff6a13"/><path d="M12 5h8v4h-8z" fill="#1b1f3a"/>', ramp: '<path d="M3 29V8c4 12 12 17 26 13v8z" fill="#ff6a13"/><path d="M3 8c4 12 12 17 26 13" fill="none" stroke="#1b1f3a" stroke-width="3" stroke-linecap="round"/>', nitro: '<rect x="10" y="10" width="12" height="20" rx="5" fill="#0f86d8"/><path d="M13 4h6v6h-6z" fill="#1b1f3a"/><path d="M10 17h12v5H10z" fill="#fff"/>', wings: '<path d="M16 9C9 5 4 6 2 8c2 7 7 12 14 13zM16 9c7-4 12-3 14-1-2 7-7 12-14 13z" fill="#ffc61a"/><path d="M16 7v20" stroke="#1b1f3a" stroke-width="4" stroke-linecap="round"/>', armor: '<path d="M16 3 28 7v9c0 8-6 12-12 14C10 28 4 24 4 16V7z" fill="#8c96a8"/><path d="M16 8v17c4-2 8-4 8-9v-6z" fill="#1b1f3a"/>', magnet: '<path d="M5 5h7v12a4 4 0 0 0 8 0V5h7v12a11 11 0 0 1-22 0z" fill="#e8262d"/><path d="M5 5h7v5H5zM20 5h7v5h-7z" fill="#1b1f3a"/>' };
  const coinsUI = () => { last.coins = null; put('coins', sandbox ? 'Free' : fmt(save.coins)); };
  $('ups').innerHTML = C.UPGRADES.map(u => `<button class="up" id="u-${u.id}"><svg viewBox="0 0 32 32" aria-hidden="true">${IC[u.id]}</svg><span><span>${u.name}</span><u></u></span></button>`).join('');
  // sheets drop in, then leave by themselves
  let briefT = 0; const sheet = (id, on) => { for (const k of ['brief', 'style']) $(k).classList.toggle('off', k !== id || !on); if (id === 'brief') briefT = on ? 7 : 0; };
  // ---------- bombs for sale on the garage screen, and the row of owned bombs during a run
  const BOMB_IC = b => b.id === 'big' ? `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="14" cy="19" r="10" fill="${b.c}"/><path d="M20 8l4 4-3 3-4-4z" fill="#5b617d"/><path d="M23 9c1-4 4-4 6-6" stroke="#ffb01f" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="10.500" cy="15.500" r="2.500" fill="#fff" opacity=".7"/></svg>` : `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 2h12l-2 6h-8z" fill="${b.c2}"/><path d="M12 6h8c4 4 5 9 3 15-1.500 4-4 7-7 9-3-2-5.500-5-7-9-2-6-1-11 3-15z" fill="${b.c}"/>${b.id === 'nuke' ? '<path d="M16 16.500 12.800 11h6.400zm0 0-3.200 5.500L9.600 16.500zm0 0h6.400L19.200 22z" fill="#1b1f3a"/>' : `<path d="M8.300 14h15.400v4H8.300z" fill="${b.c2}"/>`}</svg>`;
  const upText = n => '+' + fmt(n) + ' m';
  function shop() {
    $('shelf').replaceChildren(...BOMBS.map(b => { const lock = b.need > save.cleared, el = document.createElement('button'); el.className = 'bm' + (lock ? ' no lock' : save.coins < b.price ? ' no' : ''); el.innerHTML = `${BOMB_IC(b)}<u>${lock ? 'Locked' : fmt(b.price)}</u>${stock(b.id) ? `<i>${stock(b.id)}</i>` : ''}`; el.setAttribute('aria-label', `${b.name}, ${lock ? 'locked' : fmt(b.price) + ' coins'}, you have ${stock(b.id)}`);
      el.onclick = () => { SND.init(); if (real) return pop('Not during a test drive'); if (lock) { pop(`Beat ${C.GIANTS[b.need - 1].name} first`); return SND.no(); } if (save.coins < b.price) { pop(`${fmt(b.price - save.coins)} more coins needed`); return SND.no(); } save.coins -= b.price; save.bombs[b.id] = stock(b.id) + 1; store(); SND.buy(); pop(b.name + ' bought'); home(); }; return el; }));
  }
  function bombBar() {
    $('bombs').replaceChildren(...BOMBS.filter(b => stock(b.id)).map(b => { const el = document.createElement('button'); el.innerHTML = BOMB_IC(b) + `<i>${stock(b.id)}</i>`; el.setAttribute('aria-label', 'Drop ' + b.name); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SND.init(); dropBomb(b.id); }); return el; }));
  }
  function home() {
    shop();
    levelMap(); $('face').src = faces[Math.min(9, save.cleared)] || '';
    coinsUI(); const n = C.GIANTS[save.cleared]; $('mission').textContent = n ? `Level ${save.cleared + 1} of ${C.GIANTS.length}: get over ${n.name}. ${n.h} m tall, ${fmt(n.x)} m out.${save.best ? ` Best so far ${fmt(save.best)} m.` : ''}` : `Every giant cleared. Best distance ${fmt(save.best)} m${save.high ? `, highest ${fmt(save.high)} m` : ''}.`;
    for (const u of C.UPGRADES) { const l = save.up[u.id], b = $('u-' + u.id), max = l >= C.MAX, p = C.cost(u, l); b.querySelector('u').textContent = max ? 'Max' : sandbox ? 'Free' : fmt(p); b.classList.toggle('no', !sandbox && !max && p > save.coins); b.disabled = max; b.style.setProperty('--w', l / C.MAX * 100 + '%'); b.setAttribute('aria-label', `${u.name}, level ${l} of ${C.MAX}, ${max ? 'maxed' : fmt(p) + ' coins'}`); }
    const k = C.CARS.find(x => x.id === view), own = save.owned.includes(k.id), lock = k.need > save.cleared, B = $('carBtn'); $('cname').textContent = k.name;
    $('cstat').innerHTML = [['Power', k.power / 2.15], ['Mass', k.mass / 3], ['Glide', .5 / k.air], ['Spin', k.spin / 1.3]].map(s => `<span>${s[0]}<i style="--w:${Math.round(s[1] * 100)}%"></i></span>`).join('');
    B.disabled = (own && save.car === k.id) || (!own && (lock || save.coins < k.price)); B.textContent = own ? (save.car === k.id ? 'In use' : 'Use this car') : lock ? `Clear ${C.GIANTS[k.need - 1].name} first` : `Buy for ${fmt(k.price)}`;
    B.hidden = own && save.car === k.id;
    $('mis').replaceChildren(...C.fillMissions(save).map(m => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = C.missionText(m); b.textContent = '+' + fmt(m.pay); li.append(a, b); return li; }));
    const sw = (l, cls, cur, f) => l.map((q, i) => { const b = document.createElement('button'); b.className = 'sw' + (cur === i ? ' on' : ''); b.style.background = q || '#fff'; b.setAttribute('aria-label', `${cls} ${i + 1}${q ? '' : ', off'}`); if (!q) b.textContent = 'Off'; b.onclick = () => { f(q, i); store(); SND.init(); SND.click(); showCar(view); place(0); home(); }; return b; });
    $('paint').hidden = !model.paint; if (model.paint) $('paints').replaceChildren(...sw(PAINTS, 'Paint', PAINTS.indexOf(save.paint[view] || (view === 'midas' ? PAINTS[1] : view === 'wedge' ? PAINTS[4] : PAINTS[0])), q => { save.paint[view] = q; }));
    $('glows').replaceChildren(...sw(GLOWS, 'Underglow', save.glow, (q, i) => { save.glow = i; }));
    $('dtext').textContent = own ? 'Drive' : 'Test drive'; $('rrt').textContent = 'Tap to go again'; if (!own) $('mission').textContent = `Test drive the ${k.name} for free. You get level 8 upgrades, and nothing is saved.`;
    if (sandbox) $('mission').textContent = 'Test mode. Every car and upgrade is free, and your real progress is safe. Turn it off to go back.';
    showMute();
  }
  // ---------- run cards
  const ICON = { moon: 'M21 5a12 12 0 1 0 6 18A13 13 0 0 1 21 5z', hot: 'M16 2c2 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 3 5 1-5-1-9 2-14z', coin: 'M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26zm-2 6h4v14h-4z', tank: 'M12 2h8v4h3v24H9V6h3zm1 12v10h6V14z', life: 'M16 28C4 19 3 13 5 9c3-5 9-4 11 1 2-5 8-6 11-1 2 4 1 10-11 19z', spring: 'M6 4h20v4H6zm2 6 16 4-16 4 16 4-16 4v-3l8-2-8-3v-3l8-2-8-2zM6 26h20v4H6z', gift: 'M4 10h24v6H4zm2 8h8v11H6zm12 0h8v11h-8zM16 9C10 9 7 3 11 3s5 6 5 6 1-6 5-6 1 6-5 6z', big: 'M3 20v-7l4-1 4-6h11l4 6 3 2v6h-3a5 5 0 0 0-9 0h-3a5 5 0 0 0-9 0zm5-1a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm15 0a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', fire: 'M29 3 17 8l3-4L9 12l3-5C5 12 3 17 4 21a8 8 0 0 0 14 4c5-5 7-13 11-22z', sky: 'M16 2 4 14h7v6h10v-6h7zM11 22h10v3H11zm0 5h10v3H11z', glass: 'M16 2 29 13 16 30 3 13zM9 13l7 11 7-11-7-6z' };
  let hand = [];
  function play() {
    if (save.runs < 1 && !sandbox && !real) return drive();
    const l = C.CARDS.filter(k => sandbox || k.need <= save.cleared), n = sandbox ? l.length : 3, m = []; while (m.length < Math.min(n, l.length)) { const k = sandbox ? l[m.length] : any(l); if (!m.includes(k)) m.push(k); } hand = m; mode = 'wait'; $('home').hidden = $('result').hidden = true; document.body.classList.remove('playing'); $('cards').hidden = false; $('cards').classList.toggle('all', sandbox);
    $('hand').replaceChildren(...m.map((k, i) => { const b = document.createElement('button'); b.className = 'kc'; b.style.setProperty('--c', k.c); b.style.animationDelay = i * .07 + 's'; b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k.id]}"/></svg><b>${k.name}</b><span>${k.t}</span>`; b.onclick = () => choose(k.id); return b; }));
  }
  function choose(id) { GESTURES.tilt.start(); SND.init(); SND.gift(); $('cards').hidden = true; if (touch && !document.fullscreenElement && !/GiantLeapApp/.test(navigator.userAgent) && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); drive(id); }
  $('nocard').onclick = () => choose(null); $('cback').onclick = () => { $('cards').hidden = true; toHome(); };
  function toHome() { deal = null; const tried = real && !sandbox ? save.car : null; endTrial(); mode = 'home'; view = save.car; setup(); if (tried) { view = tried; showCar(view); place(0); } $('run').hidden = true; document.body.classList.remove('playing'); chipsClear(); $('home').hidden = false; snap = true; home(); }
  function drive(card) { deal = typeof card === 'string' ? card : null; SND.init(); if (owns(view)) { endTrial(); if (save.car !== view) { save.car = view; store(); } } else startTrial(view); setup(); mode = 'ramp'; $('home').hidden = $('result').hidden = true; $('run').hidden = false; chipsClear(); $('tgt').classList.remove('on'); $('shr').classList.remove('on'); last.coach = null; bombBar(); sheet('', false); document.body.classList.add('playing'); GESTURES.tilt.centre(); goalUI(); if (document.activeElement) document.activeElement.blur(); snap = true; for (const k in keys) if (k !== 'U') keys[k] = false; SND.voice('ready'); }
  C.UPGRADES.forEach(u => $('u-' + u.id).onclick = () => { SND.init(); const p = sandbox ? 0 : C.cost(u, save.up[u.id]); if (save.up[u.id] >= C.MAX) return; if (save.coins < p) { pop(`${fmt(p - save.coins)} more coins needed for ${u.name}`); return SND.no(); } save.coins -= p; save.up[u.id]++; store(); SND.buy(); const id = view; setup(); showCar(id); W.fx.confetti(c.x + 2, c.y + 2, c.z, 0); home(); });
  const cyc = d => { const i = C.CARS.findIndex(x => x.id === view); view = C.CARS[(i + d + C.CARS.length) % C.CARS.length].id; SND.init(); SND.click(); showCar(view); place(0); home(); };
  $('prev').onclick = () => cyc(-1); $('next').onclick = () => cyc(1);
  $('carBtn').onclick = () => { const k = C.CARS.find(x => x.id === view); SND.init(); if (!save.owned.includes(k.id)) { if (k.need > save.cleared || save.coins < k.price) return; save.coins -= k.price; save.owned.push(k.id); SND.win(); } else SND.click(); save.car = k.id; store(); setup(); W.fx.confetti(c.x + 2, c.y + 2, c.z, 0); home(); };
  const retune = () => { SND.init(); SND.buy(); const id = view; setup(); view = id; showCar(id); place(0); home(); };
  $('x2').onclick = () => { if (!ads.won || !adReady('reward')) { $('x2').hidden = true; return; } SND.sleep(true); AD.show('reward'); };
  $('adch').onclick = () => { if (AD) AD.privacy(); };
  $('drive').onclick = play; $('rr').onclick = e => e.preventDefault(); $('rg').onclick = () => leave(toHome); 
  const showMute = () => { $('mute').textContent = save.mute ? 'Sounds: off' : 'Sounds: on'; $('music').textContent = save.music ? 'Music: on' : 'Music: off'; const t = GESTURES.tilt.ok; $('tiltBtn').hidden = !t; $('tkt').hidden = $('tks').hidden = !t; $('tiltBtn').textContent = save.tilt === false ? 'Tilt: off' : 'Tilt: on'; };
  $('mute').onclick = () => { save.mute = !save.mute; store(); SND.init(); SND.mute(save.mute); showMute(); $('mute').blur(); }; SND.mute(save.mute);
  $('music').onclick = () => { save.music = !save.music; store(); SND.init(); SND.tunes(save.music); showMute(); $('music').blur(); }; SND.tunes(save.music);
  $('tiltBtn').onclick = () => { save.tilt = save.tilt === false; store(); showMute(); GESTURES.tilt.centre(); };
  $('faceBtn').onclick = () => { SND.init(); SND.click(); sheet('brief', $('brief').classList.contains('off')); }; $('styleBtn').onclick = () => { SND.init(); SND.click(); sheet('style', $('style').classList.contains('off')); };
  const pause = p => { paused = p; showMute(); if (!p) GESTURES.tilt.centre(); $('pause').hidden = !p; $('adch').hidden = !(AD && AD.choices()); $('restart').hidden = !['ramp', 'air', 'ground'].includes(mode); if (p) SND.engine(false, 0); armed = false; $('wipe').textContent = 'Erase progress'; }; let armed = false;
  $('pbtn').onclick = () => { pause(!paused); $('pbtn').blur(); }; $('resume').onclick = () => pause(false);
  // Pays out the run so far, then goes straight back to the top of the ramp with the same car and card.
  $('restart').onclick = () => { const card = deal, had = save.coins; pause(false); endRun(true); const won = save.coins - had; leave(() => { drive(card); if (won > 0 && !real) pop('+' + fmt(won) + ' coins'); }); };
  $('wipe').onclick = () => { if (!armed) { armed = true; $('wipe').textContent = 'Tap again to erase'; return; } const m = save.mute, mu = save.music; real = null; sandbox = false; save = C.newSave(); save.mute = m; save.music = mu; store(); pause(false); $('result').hidden = $('reveal').hidden = true; toHome(); };

  // ---------- input
  const MAP = { KeyG: 'G', KeyW: 'U', ArrowUp: 'U', KeyS: 'D', ArrowDown: 'D', KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R', Space: 'X', ShiftLeft: 'N', ShiftRight: 'N', KeyN: 'N', KeyQ: 'Q', KeyE: 'E', KeyF: 'F', KeyC: 'F' };
  let touch = matchMedia('(pointer: coarse)').matches; const setTouch = t => { touch = t; document.body.classList.toggle('tc', t); }; setTouch(touch);
  const down = k => { if (keys[k]) return; keys[k] = true; fresh[k] = true; if (k === 'G') rocket(); if (k === 'X') { if (mode === 'ramp') { pressLaunch(); fresh.X = false; } else if (mode === 'air' && !g.judged && g.lipT > 0) { g.judged = true; score(C.judge(.1 - g.lipT)); fresh.X = false; } } };
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (mode !== 'reveal') pause(!paused); return; } if (e.code === 'KeyM') return $('mute').click(); if (paused) return;
    const play = mode === 'ramp' || mode === 'air' || mode === 'ground';
    if (!$('cards').hidden) { const i = '123456789'.indexOf(e.key); if (i >= 0 && hand[i] && !e.repeat) choose(hand[i].id); return; }
    if (mode === 'reveal') { e.preventDefault(); if (!e.repeat) endReveal(); return; }
    if (play) { if (touch) setTouch(false); if (e.code === 'KeyR') return endRun(); const bi = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (bi >= 0 && !e.repeat) return dropBomb(BOMBS[bi].id); const k = MAP[e.code]; if (k) { e.preventDefault(); if (!e.repeat) down(k); } }
    else if (mode === 'home' && e.code === 'Enter' && !e.repeat && document.activeElement === document.body) play(); else if (mode === 'home' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) cyc(e.code === 'ArrowLeft' ? -1 : 1); else if (MAP[e.code] === 'U' && !e.repeat) keys.U = true;
  });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; pad.clear(); });
  const running = () => mode === 'ramp' || mode === 'air' || mode === 'ground';
  const pad = GESTURES.pad($('pad'), {
    tap(type) { if (type !== 'mouse' || running()) { if (!touch) setTouch(true); } SND.init(); if (mode === 'ramp') pressLaunch(); else if (mode === 'air' && !g.judged && g.lipT > 0) down('X'), keys.X = false; },
    hold(on) { if (on && !running()) return; if (on) { keys.X = false; down('X'); } else keys.X = false; },
    steer(v) { if (g) g.axis = running() ? v : 0; },
    click() { if (mode === 'reveal') endReveal(); else if (mode === 'home') sheet('', false); },
    flick(x, y) {
      if (mode === 'home') { if (x) cyc(-x); else if (y < 0) play(); return; } if (mode === 'reveal') return endReveal(); if (mode !== 'air') return;
      if (x) trick('r', x); else trick('f', y < 0 ? -1 : 1);
    },
  });
  $('result').addEventListener('click', e => { if (e.target.closest('#rg, #x2') || performance.now() - (g.endAt || 0) < 700) return; leave(play); });
  { let y0 = null; const R = $('result'); R.addEventListener('pointerdown', e => { y0 = e.clientY; }); R.addEventListener('pointerup', e => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; if (d < -60) leave(play); else if (d > 60) leave(toHome); }); }
  function trick(k, s) { if (mode !== 'air' || c.crashed) return; const a = g.auto; if (a && a.k === k && a.s === s) { if (performance.now() - a.at > 160) { a.n = Math.min(3, a.n + 1); a.at = performance.now(); } return; } if (a && a.r < 1 && performance.now() - a.at < 160) return; g.auto = { k, s, r: 0, n: 1, at: performance.now() }; vib(15); }
  { const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('on'); SND.init(); on(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); if (off) off(); }); };
    hold('aNitro', () => { keys.X = false; down('X'); }, () => { keys.X = false; }); hold('aRocket', () => rocket()); }
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('visibilitychange', () => { SND.sleep(document.hidden); if (document.hidden && (mode === 'ramp' || mode === 'air' || mode === 'ground')) pause(true); });

  // ---------- loop
  // Frames come at most 60 times a second, so 90 and 120 Hz phones do not draw (and heat up) twice as much.
  let acc = 0, prev = 0; const H = 1 / 120;
  function frame(dt, draw) {
    if (!paused) {
      W.idle = mode === 'home' || mode === 'reveal' || mode === 'wait' || mode === 'done'; time += dt; const play = mode === 'ramp' || mode === 'air' || mode === 'ground'; slow += ((play ? slowT : 1) - slow) * Math.min(1, 9 * dt); const sd = dt * (play ? slow : 1);
      if (play) { acc += sd; let n = 0; while (acc >= H && n++ < 30) { acc -= H; if (mode === 'ramp' || mode === 'air' || mode === 'ground') sim(H); } if (n >= 30) acc = 0; if (mode !== 'done') hud(dt); SND.engine(mode !== 'done' && !c.crashed, mode === 'ramp' ? c.v / C.BIG / st.pace : Math.abs(c.vx), g.nit, mode === 'air', mode === 'ramp' ? g.gear : 0, g.shift > 0, c.turbo); }
      SND.music(mode === 'ramp' ? .3 + c.turbo * .4 : mode === 'air' ? (g.meteor > 0 || g.mo >= g.moMax - .05 || g.chain >= 6 ? 1 : .72) : mode === 'ground' ? .5 : .1, W.zoneAt(mode === 'reveal' ? g.rev.q.x : c.x).i, play ? W.cur.storm : 0, slow < .6 || paused, !play, play ? clamp((c.y - 1200) / 1800, 0, 1) : 0, play && g.blast && g.blast.warp ? 'a_white' : play && c.y > 400 ? HEIGHTS.LAYERS[Math.max(0, HEIGHTS.at(c.y))].bed : null);
      place(sd); camera(sd || dt); { const b = play && g.blast && g.blast.warp ? g.blast : null, k = b ? clamp(b.t / b.T, 0, 1) : 1; g.tun = clamp((g.tun || 0) + (b ? 2.4 : -6) * dt, 0, 1); g.tunS = (g.tunS || 0) + dt * (calm ? 30 : 160 + 900 * k * k); HEIGHTS.warpView(cam, time, calm ? g.tun : g.tun * g.tun, g.tunS, calm ? 0 : k, g.tunI); } { const a = play && g.layer >= 0 && HEIGHTS.LAYERS[g.layer].id === 'fallout' ? '1' : '0'; if (last.rad !== a) { last.rad = a; $('rad').style.opacity = a; } } { const sp = !play ? 0 : mode === 'ramp' ? c.v : Math.hypot(c.vx, c.vy), P = calm || c.crashed ? 0 : clamp((sp - 280) / 520, 0, 1); /* speed lines are kept for real speed */ W.streaks(sd, c, mode === 'ramp' ? Math.cos(c.pitch) * c.v : c.vx, mode === 'ramp' ? Math.sin(c.pitch) * c.v : c.vy, Math.min(1, P)); const o = P.toFixed(2); if (last.rush !== o) { last.rush = o; $('rush').style.opacity = o; } } const fx = mode === 'reveal' ? cam.position.x : c.x; W.mood(mode === 'reveal' ? g.rev.q.x - 10 : fx, snap || mode === 'reveal' ? 1 : Math.min(1, 2.4 * dt), mode === 'air' || mode === 'ground' ? c.y : 0); W.step(sd, mode === 'reveal' ? cam.position : model.root.position, time);
    }
    if (draw !== false) W.R.render(W.scene, cam);
  }
  function loop(t) { requestAnimationFrame(loop); if (prev && t - prev < 14) return; const ms = t - prev, dt = Math.min(.05, ms / 1000 || 0); prev = t; if (ms < 200 && !paused) W.pace(ms); frame(dt); }

  const start = d => { GESTURES.tilt.start(); SND.load('audio/'); load(d && d.save); $('boot').classList.add('go'); setTimeout(() => $('boot').remove(), 800); toHome(); if (!save.runs && !save.cleared) reveal(0, toHome); W.warm(); requestAnimationFrame(loop); requestAnimationFrame(() => requestAnimationFrame(() => console.info('Space Bufflunga ready in ' + (performance.now() / 1000).toFixed(1) + ' s'))); };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ save: real || save })); if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  window.GAME = { adDone, rocket, dropBomb, blastOff, enterHole: i => enterHole(lay(HEIGHTS.HOLES[i].k, c.x, c.y, c.z)), home, sleep(on) { SND.sleep(on); if (on && (mode === 'ramp' || mode === 'air' || mode === 'ground')) pause(true); }, trick, K, ride: k => ride(lay(k, c.x, c.y, c.z)), addMo: n => addMo(n), get guest() { return guest; }, callGuest: k => { dropGuest(); callGuest(GUESTS.find(d => d.k === k)); }, dropGuest, pop, showCar, frame, keys, down, openGift: i => openGift(null, i), meteor, play, choose, back() { if (!$('cards').hidden) { $('cards').hidden = true; toHome(); return true; } if (paused) { pause(false); return true; } if (mode === 'ramp' || mode === 'air' || mode === 'ground') { pause(true); return true; } if (mode === 'done') { $('result').hidden = true; toHome(); return true; } if (mode === 'reveal') { endReveal(); return true; } return false; }, drive: card => { view = save.car; drive(card); }, toHome, endRun, reveal, get c() { return c; }, get g() { return g; }, get mode() { return mode; }, get save() { return save; }, set save(s) { save = s; }, get ramp() { return ramp; }, W, props, setPaused: p => { paused = p; }, setup };
}
