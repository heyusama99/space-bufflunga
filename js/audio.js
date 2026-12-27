// Recorded sounds from audio/ (CC0 packs, see the credits), played through Web Audio.
// Until a file has loaded, or if it cannot, the old synthesised sound stands in for it.
(function () {
  let ac = null, out, eng, engF, engG, wind, windG, wf, muted = false, tunes = false, noiseB;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    make(); if (ac) ac.resume().catch(() => {});
  }
  function make() {
    if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = muted ? 0 : .5; fx = ac.createGain(); fx.connect(out); const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500; engG = ac.createGain(); engG.gain.value = 0;
    eng = ['sawtooth', 'square'].map((t, i) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = 50 * (i ? .5 : 1); o.connect(engF); o.start(); return o; }); engF.connect(engG); engG.connect(out);
    wind = ac.createBufferSource(); wind.buffer = noiseB; wind.loop = true; wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = .6; windG = ac.createGain(); windG.gain.value = 0; wind.connect(wf); wf.connect(windG); windG.connect(out); wind.start();
  }
  function tone(f, t, o) { if (!ac) return; o = o || {}; const s = ac.currentTime + (o.at || 0), a = ac.createOscillator(), g = ac.createGain(); a.type = o.type || 'triangle'; a.frequency.setValueAtTime(f, s); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, s + t); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(o.v || .3, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + t); a.connect(g); g.connect(out); a.start(s); a.stop(s + t + .02); }
  function noise(t, f, v, to) { if (!ac) return; const s = ac.currentTime, b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = noiseB; q.type = 'lowpass'; q.frequency.setValueAtTime(f, s); q.frequency.exponentialRampToValueAtTime(to || 120, s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t); b.connect(q); q.connect(g); g.connect(out); b.start(s, Math.random()); b.stop(s + t); }
  // ---------- samples
  const B = {}, NAMES = 'coin coins power gift boing bing flip roll whoosh wood1 wood2 plank punch punch2 metal plate boom deep deep2 thrust burst phase ring surge down zap click select yes no chips shift jhit jwin jmis cheer crowd v_ready v_go v_record v_mission v_level v_power v_congrats v_combo v_winner s_nuke s_fuse s_warp s_warpnear s_whale s_growl s_bell s_flutter s_alien s_whisper s_shriek s_gloop s_chitter s_laugh'.split(' '), BEDS = 'a_isles a_jelly a_dragon a_saucer a_gold a_white a_void a_fallout a_hive a_edge'.split(' ');
  let base = 'audio/', loading = null, voiceAt = 0;
  function load(dir) {
    if (loading) return loading; base = dir || base; make(); if (!ac) return Promise.resolve();
    const get = (n, ext) => fetch(base + n + ext).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(d => { B[n] = d; }).catch(() => {});
    const first = ['engine0', 'engine1', 'engine2', 'engine3', 'engine4', 'engine5'].map(n => get(n, '.wav'));
    return loading = Promise.all(first.concat(NAMES.map(n => get(n, '.mp3')))).then(() => Promise.all([get('music', '.mp3'), get('climax', '.mp3'), get('space', '.mp3')])).then(() => BEDS.reduce((p, n) => p.then(() => get(n, '.mp3')), Promise.resolve())).then(() => { engReady(); console.info('Space Bufflunga sounds ready: ' + Object.keys(B).length); });
  }
  function play(n, o) { // o: v volume, r playback rate, at delay, to destination
    const b = B[n]; if (!ac || !b) return false; o = o || {}; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + (o.at || 0); s.buffer = b; s.playbackRate.value = o.r || 1; g.gain.value = o.v == null ? 1 : o.v; s.connect(g); g.connect(o.to || fx); s.start(t); return true;
  }
  const rr = (a, b) => a + Math.random() * (b - a), any = l => l[Math.floor(Math.random() * l.length)];
  function voice(n) { if (!B['v_' + n] || !ac || ac.currentTime < voiceAt) return; voiceAt = ac.currentTime + 1.4; play('v_' + n, { v: .9, to: out }); if (mus) { mus.duck.gain.setTargetAtTime(.45, ac.currentTime, .05); mus.duck.gain.setTargetAtTime(1, ac.currentTime + 1.1, .3); } }
  // ---------- engine: six recordings of one car at rising revs, crossfaded and pitched to match
  const F0 = [42.8, 60.1, 64.9, 70, 73, 76.3]; let ev = null, fx = null;
  function engReady() {
    if (ev || !B.engine0) return; ev = { g: ac.createGain(), lp: ac.createBiquadFilter(), l: [] }; ev.g.gain.value = 0; ev.lp.type = 'lowpass'; ev.lp.frequency.value = 6000; ev.lp.connect(ev.g); ev.g.connect(fx);
    for (let i = 0; i < 6; i++) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = B['engine' + i]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(ev.lp); s.start(ac.currentTime + Math.random() * .3); ev.l.push({ s, g }); }
    if (B.thrust) { const s = ac.createBufferSource(); s.buffer = B.thrust; s.loop = true; s.loopStart = .3; s.loopEnd = 2.2; ev.n = ac.createGain(); ev.n.gain.value = 0; s.connect(ev.n); ev.n.connect(fx); s.start(); }
    if (B.crowd) { const s = ac.createBufferSource(); s.buffer = B.crowd; s.loop = true; ev.c = ac.createGain(); ev.c.gain.value = 0; s.connect(ev.c); ev.c.connect(out); s.start(); }
  }
  function engSet(on, f, load, nitro, air, t) {
    const hz = f * .42; let i = 0; while (i < 4 && F0[i + 1] < hz) i++; const k = Math.max(0, Math.min(1, (Math.log(hz) - Math.log(F0[i])) / (Math.log(F0[i + 1]) - Math.log(F0[i]))));
    ev.l.forEach((q, j) => { const w = j === i ? 1 - k : j === i + 1 ? k : 0; q.g.gain.setTargetAtTime(w, t, .04); q.s.playbackRate.setTargetAtTime(Math.max(.55, Math.min(2.2, hz / F0[j])), t, .04); });
    ev.g.gain.setTargetAtTime(on ? (air && !nitro ? .22 : .7 * (.6 + .4 * load)) : 0, t, .06); ev.lp.frequency.setTargetAtTime(air && !nitro ? 1400 : 2500 + load * 5000, t, .1); if (ev.n) ev.n.gain.setTargetAtTime(on && nitro ? .55 : 0, t, .05);
  }
  let run = 0, last = 0;
  const seq = (n, d, o) => n.forEach((f, i) => tone(f, .22, Object.assign({ at: i * d, v: .28 }, o)));
  // ---------- soundtrack: a small step sequencer, layers join in as the run heats up
  let mg = null, next = 0, st = 0, rainG = null; const PROG = [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], hz = n => 110 * Math.pow(2, n / 12);
  function pluck(f, t, d, v, type, cut, out2) { const o = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(q); q.connect(g); g.connect(out2); o.start(t); o.stop(t + d + .02); }
  function hit(t, d, f, v, hp) { const b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = noiseB; q.type = hp ? 'highpass' : 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); b.connect(q); q.connect(g); g.connect(mg); b.start(t, Math.random()); b.stop(t + d); }
  let mus = null;
  // Every height has its own ambience. Only the one you are in (and the one fading out) is playing.
  const beds = {};
  function ambience(name, v) {
    const t = ac.currentTime; for (const n in beds) if (n !== name) { const q = beds[n]; q.g.gain.setTargetAtTime(0, t, .7); q.s.stop(t + 4); delete beds[n]; }
    if (!name || !B[name] || name === 'space') return; let q = beds[name]; if (!q) { q = beds[name] = { s: ac.createBufferSource(), g: ac.createGain() }; q.s.buffer = B[name]; q.s.loop = true; q.s.loopStart = .1; q.s.loopEnd = 16.1; q.g.gain.value = 0; q.s.connect(q.g); q.g.connect(out); q.s.start(t, .1 + Math.random() * 8); } q.g.gain.setTargetAtTime(v, t, .7);
  }
  // Up in space (sp from 0 to 1) the music gives way to a quiet space ambience.
  function tracks(heat, rain, hush, home, sp, bed) {
    if (!mus) { mus = { duck: ac.createGain(), lp: ac.createBiquadFilter(), a: ac.createGain(), b: ac.createGain() }; mus.lp.type = 'lowpass'; mus.a.connect(mus.lp); mus.b.connect(mus.lp); mus.lp.connect(mus.duck); mus.duck.connect(out); const t0 = ac.currentTime + .1; for (const [n, g] of [['music', mus.a], ['climax', mus.b]]) { const s = ac.createBufferSource(); s.buffer = B[n]; s.loop = true; s.connect(g); s.start(t0); } if (B.space) { mus.s = ac.createGain(); mus.s.gain.value = 0; const s = ac.createBufferSource(); s.buffer = B.space; s.loop = true; s.connect(mus.s); mus.s.connect(out); s.start(t0); } }
    const t = ac.currentTime, hot = heat > .86 ? 1 : 0, keep = tunes ? 1 - (sp || 0) : 0; mus.a.gain.setTargetAtTime((hush ? .25 : .62) * (1 - hot) * keep, t, .8); mus.b.gain.setTargetAtTime((hush ? .3 : .8) * hot * keep, t, .8); if (mus.s) mus.s.gain.setTargetAtTime((bed === 'space' ? 2.2 : bed ? .12 : 1) * (sp || 0) * (hush ? .35 : .8), t, 1.2); ambience(bed, (bed === 'a_isles' ? .5 : .35 + .95 * (sp || 0)) * (hush ? .5 : 1)); mus.lp.frequency.setTargetAtTime(home ? 900 : hush ? 1500 : 16000, t, .4);
    if (rainG) rainG.gain.setTargetAtTime(rain * .07, t, .5); if (ev && ev.c) ev.c.gain.setTargetAtTime(home ? .5 : 0, t, .8);
  }
  function music(heat, zone, rain, hush, home, sp, bed) {
    if (!ac || ac.state !== 'running') return; if (B.music && B.climax) { if (!rainG) { const b = ac.createBufferSource(), q = ac.createBiquadFilter(); b.buffer = noiseB; b.loop = true; q.type = 'highpass'; q.frequency.value = 1800; rainG = ac.createGain(); rainG.gain.value = 0; b.connect(q); q.connect(rainG); rainG.connect(out); b.start(); } if (mg) mg.gain.setTargetAtTime(0, ac.currentTime, .3); return tracks(heat, rain, hush, home, sp, bed); }
    if (!mg) { mg = ac.createGain(); mg.gain.value = 0; mg.connect(out); const b = ac.createBufferSource(), q = ac.createBiquadFilter(); b.buffer = noiseB; b.loop = true; q.type = 'highpass'; q.frequency.value = 1800; rainG = ac.createGain(); rainG.gain.value = 0; b.connect(q); q.connect(rainG); rainG.connect(out); b.start(); }
    const t = ac.currentTime; mg.gain.setTargetAtTime(!tunes ? 0 : hush ? .12 : .42, t, .12); rainG.gain.setTargetAtTime(rain * .07, t, .5); if (next < t - .5) next = t + .05;
    const key = [0, 2, 5, -1, 3, -2, 4, 1, -3, 0][zone] || 0, S = 60 / 126 / 4;
    while (next < t + .14) {
      const i = st % 16, ch = PROG[Math.floor(st / 16) % 4], T0 = next;
      if (i === 0) for (const n of ch) pluck(hz(n + key + 12), T0, S * 15, .035, 'sawtooth', 500 + heat * 900, mg);
      if (heat > .15 && i % 2 === 0) pluck(hz(ch[0] + key - 12), T0, S * 1.8, .16, 'sawtooth', 260 + heat * 700, mg);
      if (heat > .3 && i % 4 === 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, T0); o.frequency.exponentialRampToValueAtTime(42, T0 + .12); g.gain.setValueAtTime(.5, T0); g.gain.exponentialRampToValueAtTime(.0001, T0 + .22); o.connect(g); g.connect(mg); o.start(T0); o.stop(T0 + .24); }
      if (heat > .45 && i % 4 === 2) hit(T0, .05, 8000, .1, true); if (heat > .6 && (i === 4 || i === 12)) hit(T0, .16, 1700, .22);
      if (heat > .8 && i % 2) hit(T0, .03, 9500, .05, true);
      const arp = [0, 1, 2, 3, 2, 1, 3, 2][(st >> (heat > .5 ? 0 : 1)) % 8]; if (heat > .5 || i % 2 === 0) pluck(hz(ch[arp] + key + 24), T0, S * 1.6, .03 + heat * .035, 'square', 900 + heat * 2600, mg);
      next += S; st++;
    }
  }
  const SYN = {
    sleep(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); },
    loaded: () => Object.keys(B).length,
    probe() { if (!ac) return null; if (!ac._an) { ac._an = ac.createAnalyser(); ac._an.fftSize = 2048; out.connect(ac._an); } const d = new Float32Array(2048); ac._an.getFloatTimeDomainData(d); let p = 0, q = 0; for (const x of d) { p = Math.max(p, Math.abs(x)); q += x * x; } return { state: ac.state, peak: +p.toFixed(3), rms: +Math.sqrt(q / d.length).toFixed(3) }; }, // for testing levels
    load, voice, crowd(v) { if (ev && ev.c) ev.c.gain.setTargetAtTime(v, ac.currentTime, .4); }, init, tunes(v) { tunes = !!v; }, mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .5; },
    engine(on, v, nitro, air, gear, shift, turbo) { if (!ac) return; const t = ac.currentTime, lo = gear > 1 ? 22 + (gear - 2) * 24 : 0, rev = gear ? Math.min(1, Math.max(0, (v - lo) / (22 + (gear > 1 ? 4 : 0)))) : Math.min(1, v / 200), f = shift ? 48 : gear ? 52 + gear * 7 + rev * 74 + (turbo || 0) * 22 : 60 + v * .35 + (nitro ? 40 : 0);
      if (ev) { engSet(on, f, Math.min(1, rev + (turbo || 0) * .3), nitro, air, t); engG.gain.setTargetAtTime(0, t, .05); windG.gain.setTargetAtTime(on && v > 15 ? Math.min(.3, v / 460) * (air ? 1.3 : .6) : 0, t, .15); wf.frequency.setTargetAtTime(500 + v * 6, t, .2); return; }
      eng[0].frequency.setTargetAtTime(f, t, .045); eng[1].frequency.setTargetAtTime(f / 2, t, .045); engF.frequency.setTargetAtTime(350 + rev * 1500 + (turbo || 0) * 900 + (nitro ? 1400 : 0), t, .06); engG.gain.setTargetAtTime(on ? (air && !nitro ? .05 : shift ? .06 : .15) : 0, t, .05);
      windG.gain.setTargetAtTime(on && v > 15 ? Math.min(.34, v / 420) * (air ? 1.3 : .7) : 0, t, .15); wf.frequency.setTargetAtTime(500 + v * 6, t, .2); },
    throwit() { tone(700, .5, { to: 180, v: .22, type: 'triangle' }); }, whack() { noise(.18, 4200, .6, 500); tone(240, .3, { to: 900, v: .35, type: 'square' }); }, gift() { seq([659, 784, 988, 1319, 988, 1319], .06, { v: .24, type: 'triangle' }); },
    meteor() { noise(2.2, 500, 1, 9000); tone(55, 1.8, { to: 110, v: .8, type: 'sawtooth' }); seq([392, 523, 659, 784, 1047, 1319], .06, { v: .3, type: 'sawtooth' }); },
    surge(n) { tone(220 * Math.pow(2, n / 12), .3, { to: 440 * Math.pow(2, n / 6), v: .2, type: 'sawtooth' }); },
    mega(n) { noise(1.6, 900, .9, 8000); tone(70, 1.4, { to: 30, v: .8, type: 'sine' }); tone(180, 1.2, { to: 1400 + n * 300, v: .24, type: 'sawtooth' }); seq([523, 784, 1047, 1568, 2093], .07, { v: .22, type: 'square' }); },
    fuse() { tone(1900, .6, { to: 700, v: .2 }); }, nuke() { noise(4, 3000, 1, 60); tone(70, 3, { to: 22, v: .9, type: 'sine' }); }, warp() { noise(2.5, 400, .7, 8000); tone(80, 2.5, { to: 1600, v: .3, type: 'sawtooth' }); }, warpNear() { tone(120, 1.2, { to: 500, v: .25 }); }, creature() { tone(300, .8, { to: 90, v: .3, type: 'sawtooth' }); },
    music, thunder() { noise(2.4, 700, .9, 50); tone(60, 1.6, { to: 30, v: .5, type: 'sine', at: .15 }); }, drop() { tone(900, .35, { to: 120, v: .3, type: 'sawtooth' }); }, power() { seq([523, 784, 1047, 1568], .045, { v: .26, type: 'square' }); }, mission() { seq([784, 988, 1175, 1568], .08, { v: .3 }); },
    shift() { noise(.12, 2400, .35, 300); tone(95, .12, { to: 50, v: .4, type: 'square' }); }, turbo() { tone(300, .7, { to: 1900, v: .16, type: 'sawtooth' }); noise(.8, 1200, .4, 7000); }, gate(v) { noise(.16, 900 + v * 12, Math.min(.5, .15 + v / 500), 200); }, blast() { noise(1.1, 5200, .8, 120); tone(75, .8, { to: 26, v: .8, type: 'sine' }); },
    coin() { const n = performance.now(); run = n - last < 450 ? Math.min(run + 1, 14) : 0; last = n; const f = 880 * Math.pow(2, [0, 2, 4, 7, 9][run % 5] / 12 + Math.floor(run / 5)); tone(f, .16, { v: .14, type: 'square' }); },
    smash() { noise(.4, 3200, .6); tone(130, .25, { to: 40, v: .5, type: 'square' }); }, boom() { noise(.9, 2200, 1, 60); tone(90, .7, { to: 28, v: .8, type: 'sine' }); },
    bonk() { tone(320, .5, { to: 70, v: .6, type: 'triangle' }); noise(.25, 900, .5); tone(170, .6, { to: 45, v: .4, at: .06 }); },
    boing() { tone(170, .45, { to: 720, v: .4, type: 'sine' }); }, ring() { tone(500, .4, { to: 1600, v: .25, type: 'sawtooth' }); },
    good() { seq([523, 659, 784, 1047], .05); }, perfect() { seq([659, 831, 988, 1319, 1661], .05, { v: .34 }); noise(.5, 5000, .3, 900); }, miss() { tone(200, .25, { to: 120, v: .25, type: 'square' }); },
    trick(n) { seq([0, 4, 7].map(k => 440 * Math.pow(2, (k + n * 2) / 12)), .045, { v: .2 }); }, land() { noise(.3, 700, .6); tone(80, .2, { to: 45, v: .5 }); }, crash() { noise(.7, 2600, .8, 90); tone(110, .4, { to: 35, v: .5, type: 'sawtooth' }); },
    win() { seq([523, 523, 523, 698, 880, 1047], .11, { v: .34 }); }, buy() { seq([660, 990], .07); }, click() { tone(600, .05, { v: .12 }); }, no() { tone(160, .18, { v: .2, type: 'square' }); },
  };

  // Each event plays its recording when there is one, else the synthesised version above.
  const REC = {
    coin() { const n = performance.now(); run = n - last < 450 ? Math.min(run + 1, 14) : 0; last = n; return play('coin', { v: .55, r: Math.pow(2, [0, 2, 4, 7, 9][run % 5] / 12 + Math.floor(run / 5) * .5) }); },
    power: () => play('power', { v: .8 }), gift: () => play('gift', { v: .85 }) && play('coins', { v: .6, at: .1 }), mission: () => play('jmis', { v: .7 }) && (voice('mission'), true), win: () => play('jwin', { v: .8 }) && (play('cheer', { v: .7, to: out }), setTimeout(() => voice('congrats'), 500), true),
    boing: () => play('boing', { v: .7, r: rr(.92, 1.12) }), ring: () => play('ring', { v: .55 }) && play('whoosh', { v: .5, r: 1.3 }), trick: n => play(n % 2 ? 'roll' : 'flip', { v: .7, r: 1 + Math.min(6, n || 0) * .05 }),
    smash: () => play(any(['wood1', 'wood2', 'plank']), { v: .75, r: rr(.85, 1.15) }), boom: () => play('boom', { v: .9 }) && play('deep2', { v: .7 }), bonk: () => play('punch2', { v: .9, r: .62 }), crash: () => play('metal', { v: .9 }) && play('plate', { v: .7, at: .05 }) && play('punch', { v: .6, r: .8 }),
    land: () => play('punch', { v: .55, r: rr(.7, .85) }), drop: () => play('down', { v: .5 }) && play('whoosh', { v: .7, r: .7 }), blast: () => play('deep2', { v: .8 }) && play('whoosh', { v: .8, r: .9 }), shift: () => play('shift', { v: .45, r: rr(.9, 1.1) }), turbo: () => play('burst', { v: .7 }), gate: v => play('whoosh', { v: Math.min(.4, .08 + v / 700), r: 1.6 }),
    good: () => play('yes', { v: .5 }), perfect: () => play('jhit', { v: .85 }) && (play('cheer', { v: .45, to: out }), true), miss: () => play('down', { v: .45 }), throwit: () => play('whoosh', { v: .8, r: .75 }), whack: () => play('punch', { v: .9, r: 1.1 }) && play('wood1', { v: .7 }),
    meteor: () => play('deep', { v: .9 }) && (play('burst', { v: .8, at: .05 }), voice('power'), true), surge: n => play('surge', { v: .5, r: Math.pow(2, Math.min(12, n || 0) / 12) }), mega: n => play('burst', { v: .85 }) && play('phase', { v: .55, r: 1 + (n || 0) * .08 }), thunder: () => play('deep', { v: 1, r: .5 }),
    fuse: () => play('s_fuse', { v: .6 }), nuke: n => play('s_nuke', { v: .75 + (n || 0) * .12, r: 1.25 - (n || 0) * .15, to: out }) && play('boom', { v: .9 }), warp: n => play('s_warp', { v: .9, r: n ? .75 : 1 }) && play('phase', { v: .6 }), warpNear: () => play('s_warpnear', { v: .8 }), creature: k => play('s_' + k, { v: .95, r: rr(.94, 1.06), to: out }),
    buy: () => play('chips', { v: .8 }) && play('yes', { v: .5, at: .05 }), click: () => play('click', { v: .7 }), no: () => play('no', { v: .7 }),
  };
  window.SND = Object.assign({}, SYN);
  for (const k in REC) window.SND[k] = (...a) => { if (!REC[k](...a)) SYN[k](...a); };
})();
