// Eleven worlds stacked on top of each other, from 10,000 m to 285,000 m, with strange beings from 100,000 m up:
// small far-off scenery (the big places are in levels.js), the beings who live there, warp holes, bombs and the mushroom cloud.
(function () {
  const T = THREE, { mat, glow, compact, glowTex } = MODELS, LOW = matchMedia('(pointer: coarse)').matches;
  const G = {
    ball: new T.IcosahedronGeometry(1, 2), big: new T.IcosahedronGeometry(1, 4), gem: new T.IcosahedronGeometry(1, 0), box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 9), pyr: new T.ConeGeometry(1, 1, 4), hex: new T.CylinderGeometry(1, 1, 1, 6),
    tor: new T.TorusGeometry(1, .16, 6, 18), thin: new T.TorusGeometry(1, .05, 5, 28), arch: new T.TorusGeometry(1, .16, 6, 14, Math.PI), oct: new T.OctahedronGeometry(1, 0),
    dome: new T.SphereGeometry(1, 16, 8, 0, 6.2832, 0, 1.5708), ring: new T.RingGeometry(1.35, 2.1, 28).rotateX(Math.PI / 2), knot: new T.TorusKnotGeometry(1, .28, 40, 6),
    tower: new T.LatheGeometry([[1, 0], [.72, .7], [.62, 1.2], [.7, 1.7], [.78, 2]].map(p => new T.Vector2(p[0], p[1])), 14),
  };
  // One shape: [geometry, colour (* in front means it glows), position, scale, rotation]
  function put(g, l) {
    for (const [k, c, p, s, r] of l) {
      const m = new T.Mesh(typeof k === 'string' ? G[k] : k, c[0] === '*' ? glow(c.slice(1)) : c[0] === '+' ? mat(c.slice(1), { emissive: c.slice(1), emissiveIntensity: .45 }) : mat(c)); if (p) m.position.set(...p);
      if (s != null) typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); if (r) m.rotation.set(...r); g.add(m);
    }
    return g;
  }
  const part = (to, l, at) => { const g = compact(put(new T.Group(), l)); if (at) g.position.set(...at); to.add(g); return g; };
  // Things far away melt into the colour of the sky, which is what makes them look far away.
  const hazed = new Map(); function hazy(m) { let h = hazed.get(m); if (h) return h; h = m.clone(); h.fog = true; h.onBeforeCompile = (s, r) => { T.Material.prototype.onBeforeCompile.call(h, s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, .72 * ( 1. - exp( - vFogDepth / 5200. ) ) );\n#endif'); }; h.customProgramCacheKey = () => 'hazy'; hazed.set(m, h); return h; }
  const TAU = 6.2832, ringOf = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));

  // ---------- the layers. bed: looped ambience, gift: coins for finding it the first time ever
  const LAYERS = [
    { id: 'isles', y: 10000, name: 'Sky Isles', bed: 'a_isles', gift: 100 },
    { id: 'jelly', y: 26000, name: 'Jelly Sea', bed: 'a_jelly', gift: 200 },
    { id: 'dragon', y: 46000, name: 'Dragon Heights', bed: 'a_dragon', gift: 350 },
    { id: 'saucer', y: 69000, name: 'Saucer Alley', bed: 'a_saucer', gift: 600 },
    { id: 'galaxy', y: 95000, name: 'The Galaxy', bed: 'space', gift: 900 },
    { id: 'gold', y: 123000, name: 'Golden Ruins', bed: 'a_gold', gift: 1400, perk: 'Double coins up here' },
    { id: 'white', y: 153000, name: 'The White Nothing', bed: 'a_white', gift: 2000 },
    { id: 'void', y: 185000, name: 'The Void', bed: 'a_void', gift: 3000 },
    { id: 'fallout', y: 218000, name: 'Fallout Zone', bed: 'a_fallout', gift: 4500, perk: 'Radiation refills nitro' },
    { id: 'hive', y: 251000, name: 'The Hive', bed: 'a_hive', gift: 6500 },
    { id: 'edge', y: 285000, name: 'The Edge of Everything', bed: 'a_edge', gift: 10000 },
  ];
  const at = y => { let i = LAYERS.length - 1; while (i >= 0 && y < LAYERS[i].y) i--; return i; };

  // ---------- scenery. Each entry: shapes, how many, size range, distance range from the road line, spin, tints
  const tree = (x, z, s) => [['cyl', '#7a4a2a', [x, 1.1 * s, z], [.25 * s, 1.6 * s, .25 * s]], ['cone', '#2fa84f', [x, 2.9 * s, z], [1.2 * s, 2.6 * s, 1.2 * s]], ['cone', '#46c765', [x, 4 * s, z], [.9 * s, 2 * s, .9 * s]]];
  const KIT = {
    isles: [
      { n: 13, s: [4, 11], d: [90, 620], make: [['cone', '#8b6a4a', [0, -4, 0], [5, 8, 5], [Math.PI, 0, 0]], ['cone', '#a07c56', [2.4, -3, 1], [2.4, 5, 2.4], [Math.PI, 0, 0]], ['cyl', '#59c94f', [0, .2, 0], [5.2, 1, 5.2]], ...tree(-2.2, 1.6, 1), ...tree(.4, -2.6, .8), ['box', '#fff4dc', [2, 1.9, .6], [2, 2.4, 2]], ['pyr', '#e8463c', [2, 3.9, .6], [1.9, 1.6, 1.9], [0, .785, 0]], ['box', '*#7fd8ff', [-4.9, -5, -.8], [.3, 10, 1.4]]] },
      { n: 6, s: [6, 13], d: [180, 700], make: [['ball', '#ffffff', [0, -1, 0], [5, 2.2, 3.4]], ['ball', '#ffffff', [3.6, -.4, 1], [3, 2, 2.6]], ['ball', '#f2f6ff', [-3.6, -.6, -.6], [3, 1.8, 2.4]], ...[[-1.6, 0], [1.8, .8], [.2, -1.2]].flatMap(([x, z], i) => [['cyl', '#ffd9ec', [x, 3 + i, z], [.8, 4 + i * 2, .8]], ['cone', '#ff7fb8', [x, 6.2 + i * 2, z], [1.2, 2.4, 1.2]]])] },
    ],
    jelly: [
      { n: 18, s: [2.5, 8], d: [60, 480], spin: .15, tint: ['#ffffff', '#ff9be0', '#9bffe6', '#ffd49b'], make: [['dome', '*#c58bff', [0, 0, 0], [3.2, 2.8, 3.2]], ['cyl', '*#f6e3ff', [0, -.1, 0], [3, .5, 3]], ...ringOf(6, a => ['box', '*#e5b8ff', [Math.cos(a) * 2, -3.6, Math.sin(a) * 2], [.22, 6.5, .22], [.12 * Math.sin(a), 0, -.12 * Math.cos(a)]])] },
    ],
    dragon: [
      { n: 12, s: [4, 12], d: [70, 560], spin: .1, tint: ['#ffffff', '#ffb8f0', '#b8d4ff'], make: [['gem', '#4b3a72', [0, 0, 0], [4, 2.6, 3.4]], ['cone', '*#e07bff', [0, 3.6, 0], [1, 5, 1], [.1, 0, .15]], ['cone', '*#a65bff', [1.7, 2.8, .7], [.7, 3.6, .7], [.3, 0, -.4]], ['cone', '*#a65bff', [-1.6, 2.6, -.6], [.7, 3, .7], [-.3, 0, .5]], ['cone', '*#7a3be0', [.4, -3.2, 0], [.9, 4, .9], [Math.PI, 0, 0]]] },
    ],
    saucer: [
      { n: 14, s: [2.5, 8], d: [70, 560], spin: 1.4, make: [['ball', '#7d8596', [0, 0, 0], [5, 1, 5]], ['ball', '#4a5264', [0, -.5, 0], [3, .9, 3]], ['dome', '*#9dffcf', [0, .6, 0], [2, 1.9, 2]], ...ringOf(8, (a, i) => ['ball', i % 2 ? '*#ff4d4d' : '*#ffe25a', [Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3], .45])] },
    ],
    galaxy: [
      { n: 8, s: [9, 46], d: [230, 900], spin: .12, tint: ['#ff9f7a', '#7ab8ff', '#c79bff', '#8dffb4', '#ffe08a', '#ff8ac4'], make: [['ball', '#ffffff', [0, 0, 0], 1.0], ['ring', '#ffe8c8', [0, 0, 0], 1, [.45, 0, .2]], ['ball', '#d8d8e8', [-.4, .3, .3], .74]].map(q => q) },
      { n: 12, s: [3, 9], d: [80, 560], tint: ['#ffffff', '#ffd49b', '#a8f0ff'], make: [['gem', '*#ffffff', [0, 0, 0], 1.6], ['cone', '*#7fd0ff', [6, 2.2, 0], [1.3, 13, 1.3], [0, 0, -1.22]], ['cone', '*#ffffff', [3, 1.1, 0], [.8, 7, .8], [0, 0, -1.22]]] },
      { n: 8, s: [3, 10], d: [80, 520], spin: .5, tint: ['#ff9be0', '#9bd0ff', '#fff1a8'], make: [['oct', '*#ffffff', [0, 0, 0], [1, 5, 1]], ['oct', '*#e8e0ff', [0, 0, 0], [5, 1, 1]], ['oct', '*#e8e0ff', [0, 0, 0], [1, 1, 5]]] },
    ],
    gold: [
      { n: 13, s: [5, 14], d: [80, 600], make: [['cyl', '#ffe9b0', [0, 0, 0], [1.4, 13, 1.4]], ['box', '#ffc944', [0, 7, 0], [4, 1.2, 4]], ['box', '#ffc944', [0, -7, 0], [4.4, 1.4, 4.4]], ['box', '#fff3cf', [0, 8, 0], [5, .8, 5]], ...ringOf(6, a => ['box', '#f0c667', [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35], [.35, 12.6, .35]])] },
    ],
    white: [{ n: 12, make: [['box', '#17171d', [0, 0, 0], [2, 16, 5]], ['oct', '*#d01030', [0, 11, 0], [1, 2, 1]]] }],
    void: [{ n: 16, spin: .2, make: [['gem', '#4a3a68', [0, 0, 0], [4, 3, 3.4]], ['gem', '#5a4880', [2.6, 1.2, 1], [2, 2.4, 2]], ['oct', '*#b06bff', [-1.4, 2.4, .6], [.6, 2, .6]]] }],
    fallout: [{ n: 14, spin: .3, make: [['gem', '#5c6b3a', [0, 0, 0], [4, 3, 3.6]], ['ball', '*#9dff4a', [-1, 2.4, 0], [2, 1.1, 1.8]], ['ball', '*#c8ff8a', [1.4, 2.2, .8], [1, .8, 1]]] }],
    hive: [{ n: 14, spin: .2, make: [[0, 0, 9], [2.7, 1.5, 6], [-2.7, 1.5, 7], [0, -3.1, 5]].flatMap(([x, z, h], i) => [['hex', i % 2 ? '#3a1050' : '#4d1a6a', [x, h / 2 - 5, z], [1.7, h, 1.7]], ['hex', '*#ff4fd0', [x, h - 4.8, z], [1.3, .4, 1.3]], ['hex', '*#36f5e0', [x, h * .4 - 4, z], [1.76, .3, 1.76]]]) }],
    edge: [{ n: 14, spin: .25, make: [['gem', '#4a2038', [0, 0, 0], [3.4, 4.4, 3.2]], ['gem', '#6a2c4c', [1.8, 1.6, .8], [1.8, 2.4, 1.8]], ['oct', '*#ffb13d', [-1.4, 3.4, 0], [.6, 1.8, .6]]] }],
  };
  const RX = 2400, RY = 1500, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), rr = (a, b) => a + Math.random() * (b - a);
  const wrap = (v, c, w) => c + (((v - c + w / 2) % w) + w) % w - w / 2;
  let scene = null, tunnel = null, cloudG = null, bombs = {}; const sets = {};
  function buildKit(id) {
    const col = new T.Color(); sets[id] = KIT[id].map(k => {
      const g = compact(put(new T.Group(), k.make)), n = Math.max(8, Math.round(k.n * .8)), R = new T.Box3().setFromObject(g).getSize(new T.Vector3()).length() / 2; g.updateMatrixWorld(true);
      const ms = g.children.map(m => { const i = new T.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), hazy(m.material), n); i.frustumCulled = false; i.visible = false; if (k.tint) for (let j = 0; j < n; j++) i.setColorAt(j, col.set(k.tint[j % k.tint.length])); scene.add(i); return i; });
      return { k, ms, l: Array.from({ length: n }, (_, i) => { const z = 420 + 1000 * Math.pow(Math.random(), .8); return { x: (i + Math.random()) / n * RX, y: Math.random() * RY, z: (i % 2 ? -1 : 1) * z, r: Math.random() * TAU, s: z * (.014 + .02 * Math.random()) / R }; }) }; // sized by how big they look, never close to the road
    });
  }
  function scenery(cam, t, y) { // two neighbouring layers share the sky near a border, so one melts into the next
    LAYERS.forEach((L, i) => {
      const a = L.y, b = LAYERS[i + 1] ? LAYERS[i + 1].y : 1e9, e0 = a * .1, e1 = b * .06, f = Math.min(1, Math.max(0, (y - a + e0) / e0)) * Math.min(1, Math.max(0, (b + e1 - y) / e1)), set = sets[L.id]; if (!set) return;
      for (const q of set) { const on = f > .01; for (const m of q.ms) m.visible = on; if (!on) continue;
        q.l.forEach((o, j) => { const x = wrap(o.x, cam.x + 700, RX), yy = wrap(o.y, cam.y, RY), edge = Math.min(1, (RX / 2 - Math.abs(x - cam.x - 700)) / 260, (RY / 2 - Math.abs(yy - cam.y)) / 160), s = o.s * f * Math.max(0, edge), w = q.k.sway ? Math.sin(t * .9 + o.r) * .3 : 0;
          M4.compose(P.set(x, yy + Math.sin(t * .6 + o.r) * 3, o.z), Q.setFromEuler(E.set(w, o.r + t * (q.k.spin || 0), w * .7)), S.set(s, s, s)); for (const m of q.ms) m.setMatrixAt(j, M4); });
        for (const m of q.ms) m.instanceMatrix.needsUpdate = true; }
    });
  }

  // ---------- the beings. They face -x, towards the car.
  const eye = (x, y, z, r, iris, white) => [['ball', white || '#ffffff', [x, y, z], r], ['ball', '*' + (iris || '#1b1f3a'), [x - r * .56, y, z], r * .6], ['ball', '*#000000', [x - r * .92, y, z], r * .34], ['ball', '*#ffffff', [x - r * 1.05, y + r * .28, z + r * .2], r * .13]];
  const teeth = (n, r, x, y, up, s) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - .5) * 2.4; return ['cone', '#fffbe8', [x - Math.cos(a) * r, y, Math.sin(a) * r], [s * .32, s, s * .32], [up ? 0 : Math.PI, 0, 0]]; });
  const halo = (g, c, s, o) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.setScalar(s); g.add(m); return m; };
  const arms = (r, n, make) => ringOf(n, (a, i) => { const h = new T.Group(); h.rotation.x = a; const p = part(h, make(i)); r.add(h); return p; });
  const BEINGS = {
    whale(r) {
      part(r, [['big', '#4a86e0', [0, 0, 0], [10, 4.6, 4.8]], ['big', '#eaf4ff', [-1, -1.4, 0], [8.6, 3.8, 4.2]], ...eye(-7.4, .6, -3, .8), ...eye(-7.4, .6, 3, .8), ['cyl', '#59c94f', [1, 4.2, 0], [4, 1.2, 3]], ...tree(0, .4, .9).map(q => [q[0], q[1], [q[2][0], q[2][1] + 4.4, q[2][2]], q[3]]), ['box', '#fff4dc', [2.8, 5.8, -.4], [1.6, 2, 1.6]], ['pyr', '#e8463c', [2.8, 7.4, -.4], [1.5, 1.4, 1.5], [0, .785, 0]]]);
      const tail = part(r, [['cone', '#4a86e0', [3, 0, 0], [2.4, 7, 2.4], [0, 0, -Math.PI / 2]], ['ball', '#3f78cf', [6.6, .2, -2.4], [1.6, .4, 3], [0, .5, 0]], ['ball', '#3f78cf', [6.6, .2, 2.4], [1.6, .4, 3], [0, -.5, 0]]], [8, 0, 0]), f = [-1, 1].map(s => part(r, [['ball', '#3f78cf', [0, 0, s * 3], [1.6, .4, 3.4], [0, -s * .3, 0]]], [-3, -1.6, s * 3.6]));
      return t => { tail.rotation.z = Math.sin(t * 2.2) * .3; f.forEach((q, i) => { q.rotation.x = (i ? 1 : -1) * Math.sin(t * 2.2) * .4; }); r.rotation.z = Math.sin(t * 1.1) * .08; };
    },
    jelly(r) {
      const d = part(r, [['dome', '*#ff7bd5', [0, 0, 0], [7, 6.4, 7]], ['cyl', '*#ffd0f2', [0, -.2, 0], [6.7, .7, 6.7]], ...eye(-5.8, 2, -2, 1.2, '#7a1fa8'), ...eye(-5.8, 2, 2, 1.2, '#7a1fa8'), ['ball', '*#a8207a', [-6.9, .4, 0], [.3, .5, .9]]]), l = ringOf(6, a => part(r, [['cone', '*#ffb0ea', [0, -6, 0], [.55, 12, .55], [Math.PI, 0, 0]], ['ball', '*#ffffff', [0, -9, 0], .5]], [Math.cos(a) * 4, 0, Math.sin(a) * 4])); halo(r, '#ff7bd5', 28, .35);
      return t => { const p = Math.sin(t * 3); d.scale.set(1 + p * .1, 1 - p * .14, 1 + p * .1); l.forEach((q, i) => { q.rotation.set(Math.sin(t * 2.4 + i) * .35, 0, Math.cos(t * 2 + i * 1.7) * .35); }); };
    },
    moth(r) {
      part(r, [['ball', '#cbb6ff', [0, 0, 0], [4, 1.7, 1.7]], ['ball', '#fff0ff', [-3, .3, 0], [1.8, 1.9, 2]], ...eye(-4.1, .8, -.9, .7, '#ff2a6a', '#1b1230'), ...eye(-4.1, .8, .9, .7, '#ff2a6a', '#1b1230'), ...[-1, 1].flatMap(s => [['cone', '#8a5bd8', [-4.4, 3, s * 1.5], [.3, 3.6, .5], [s * .5, 0, .6]]])]);
      const w = [-1, 1].map(s => part(r, [['ball', '#7a4be0', [-.6, 0, s * 6], [3.8, .25, 6]], ['ball', '#5a2fb8', [2.6, -.1, s * 4.2], [3, .25, 4.2]], ['cyl', '#ffd21f', [-.8, .2, s * 7.4], [1.9, .3, 1.9]], ['cyl', '#1b1230', [-.8, .3, s * 7.4], [1.1, .3, 1.1]], ['cyl', '#ff5fd0', [2.6, .1, s * 5], [1.2, .3, 1.2]]], [0, .6, 0]));
      return t => { w.forEach((q, i) => { q.rotation.x = (i ? -1 : 1) * (Math.sin(t * 7) * .75 - .1); }); };
    },
    alien(r) {
      part(r, [['ball', '#9aa4b8', [0, -4, 0], [8, 1.5, 8]], ['ball', '#5d6780', [0, -4.8, 0], [5, 1.4, 5]], ...ringOf(10, (a, i) => ['ball', i % 2 ? '*#ff4d7d' : '*#31e3ff', [Math.cos(a) * 7.2, -3.9, Math.sin(a) * 7.2], .6]), ['ball', '#5fd35a', [0, -1.6, 0], [1.5, 2.2, 1.5]]]);
      const h = part(r, [['big', '#74e86c', [0, 1.2, 0], [3, 3.5, 3.7]], ['ball', '#74e86c', [-.6, -1.4, 0], [1.8, 1.5, 1.7]], ...[-1, 1].flatMap(s => [['ball', '*#08080f', [-2.4, 1, s * 1.7], [.8, 1.5, 1.05], [s * .45, 0, 0]], ['ball', '*#ffffff', [-3.1, 1.7, s * 1.5], .26], ['cyl', '#5fd35a', [0, 5, s * 1.4], [.14, 2.6, .14], [s * .3, 0, 0]], ['ball', '*#fff06a', [0, 6.3, s * 1.8], .5]]), ['ball', '#2a6a26', [-2.3, -1.5, 0], [.3, .16, .7]]], [0, 1.4, 0]), a = part(r, [['cyl', '#5fd35a', [0, 1.6, 0], [.35, 3.4, .35]], ['ball', '#74e86c', [0, 3.6, 0], .8]], [0, -1.4, 1.8]);
      return t => { h.rotation.x = Math.sin(t * 2.6) * .16; a.rotation.x = .9 + Math.sin(t * 9) * .4; r.rotation.z = Math.sin(t * 1.7) * .1; };
    },
    squid(r) {
      const tube = LEVELS.tube; part(r, [['cone', '#7a2fd0', [9, 0, 0], [4.3, 15, 4.3], [0, 0, -Math.PI / 2]], ['big', '#8f45e8', [1, 0, 0], [5, 4.6, 4.6]], ['ball', '#b478ff', [13, 0, 0], [3, .5, 7]], ...[0, 1, 2, 3].map(i => ['ball', '*#ff9bf0', [4 + i * 2.6, 3.7 - i * .75, 0], .55 - i * .07]), ...eye(-1.6, 1.4, -3.1, 1.7, '#ffb01f'), ...eye(-1.6, 1.4, 3.1, 1.7, '#ffb01f')]);
      const l = arms(r, 8, i => { const w = i % 2 ? 1 : -1, p = [[-1, 2, 0], [-7, 3.6, w], [-13, 2.6, -w], [-19, 5 + i % 3, w * 2]]; return [[tube(p, 1.15, .18, 14, 7), i % 2 ? '#a45cff' : '#8f45e8'], ...p.slice(1).map(([x, y, z], k) => ['ball', '*#ff9bf0', [x, y - .8, z], .5 - k * .1])]; }); return t => { l.forEach((q, i) => { q.rotation.z = Math.sin(t * 2.6 + i * .8) * .2; }); r.rotation.y = Math.sin(t * 1.3) * .5 + .5; };
    },
    watcher(r) { // a wheel of golden rings and eyes
      const e = part(r, [...eye(0, 0, 0, 4.4, '#2a7fff'), ['tor', '#ffc21f', [0, 0, 0], [5, 5, 5], [0, Math.PI / 2, 0]]]), rg = [0, 1, 2].map(i => part(r, [['tor', i === 1 ? '#fff0b8' : '#ffc21f', [0, 0, 0], 8 + i * 1.7], ...ringOf(8, a => ['ball', '#ffffff', [Math.cos(a) * (8 + i * 1.7), Math.sin(a) * (8 + i * 1.7), 0], 1.1]), ...ringOf(8, a => ['ball', '*#101426', [Math.cos(a) * (8.9 + i * 1.7), Math.sin(a) * (8.9 + i * 1.7), 0], .6])])), w = [-1, 1].map(s => part(r, [0, 1, 2, 3].map(i => ['ball', i % 2 ? '#fff6dc' : '#ffffff', [1, 4 - i * 2.4, s * (9 - i)], [.5, 1.3, 8 - i * 1.4], [-s * (.5 - i * .25), 0, 0]]), [2, 0, s * 4])); halo(r, '#fff0b0', 46, .3);
      return t => { rg.forEach((q, i) => { q.rotation.set(t * (.7 + i * .25), t * (.5 - i * .3), i * 1.1); }); w.forEach((q, i) => { q.rotation.x = (i ? 1 : -1) * Math.sin(t * 2.4) * .3; }); e.rotation.y = Math.sin(t * 1.3) * .35; e.rotation.z = Math.sin(t * .9) * .2; };
    },
    tall(r) { // far too thin, far too tall, no mouth
      part(r, [['cyl', '#07070b', [0, 0, 0], [1.6, 34, 1.9]], ['cyl', '#07070b', [0, -30, -1.6], [.7, 32, .7]], ['cyl', '#07070b', [0, -30, 1.6], [.7, 32, .7]], ['ball', '#07070b', [0, 15.5, 0], [2, 2.4, 5]]]);
      const h = part(r, [['big', '#f4f2ee', [0, 3, 0], [2.7, 4, 3]], ['ball', '*#000000', [-2.3, 3.8, -1.15], [.6, 1.15, .8]], ['ball', '*#000000', [-2.3, 3.8, 1.15], [.6, 1.15, .8]]], [0, 17, 0]), a = [-1, 1].map(s => part(r, [['cyl', '#07070b', [0, -16, 0], [.5, 33, .5]], ...[-.8, 0, .8].map(z => ['cone', '#07070b', [0, -36, z], [.26, 8, .26], [Math.PI + z * .2, 0, 0]])], [0, 15, s * 4.4]));
      return t => { h.rotation.x = Math.sin(t * .8) * .5; h.rotation.z = Math.sin(t * 7) * .02; a.forEach((q, i) => { q.rotation.z = -.5 - .4 * Math.sin(t * .7 + i * 2); q.rotation.x = (i ? -1 : 1) * .12; }); };
    },
    gaze(r) { // an eye the size of a stadium
      const b = part(r, [['big', '#f3e6dc', [0, 0, 0], 40], ['big', '*#c01020', [-20, 0, 0], 25], ['big', '*#ff6a2a', [-24, 0, 0], 21.5], ['big', '*#000000', [-30, 0, 0], [16, 17.5, 8]], ['ball', '*#ffffff', [-44, 8, 6], 2.4], ...ringOf(14, (a, i) => ['cyl', '#b3202c', [-18, Math.cos(a) * 31, Math.sin(a) * 31], [.6, 15, .6], [a, 0, .5 + (i % 3) * .2]])]), G2 = new T.SphereGeometry(42, 28, 10, 0, TAU, 0, Math.PI / 2), l = [1, -1].map(s => { const m = new T.Mesh(G2, mat('#2a1020', { side: T.DoubleSide })); const h = new T.Group(); m.rotation.x = s > 0 ? 0 : Math.PI; h.add(m); r.add(h); return h; });
      return (t, q) => { const o = q ? Math.min(1, Math.max(0, (q.t - .6) * 1.6)) * (Math.sin(t * 1.9) > .985 ? .1 : 1) : 1; l[0].rotation.z = -1.15 * o; l[1].rotation.z = 1.15 * o; b.rotation.y = Math.sin(t * 1.2) * .16; b.rotation.z = Math.sin(t * .8) * .1; };
    },
    angler(r) {
      part(r, [['big', '#15101f', [3, 0, 0], [8, 5.6, 5]], ['cone', '#1f1830', [12, 0, 0], [3, 8, 1], [0, 0, Math.PI / 2]], ['cone', '#2b2142', [4, 6, 0], [2, 6, .6], [0, 0, -.5]], ...eye(-2.4, 2.8, -3, 1.3, '#ff2436', '#e9ffe0'), ...eye(-2.4, 2.8, 3, 1.3, '#ff2436', '#e9ffe0'), ...teeth(9, 4.6, -1.4, 0, false, 3.2), ['cyl', '#2b2142', [-3, 7.4, 0], [.18, 6, .18], [0, 0, .9]]]);
      const j = part(r, [['big', '#1c1529', [-1, -1, 0], [5.6, 1.6, 4.6]], ['ball', '*#6a0c1c', [-1.4, 0, 0], [4.6, .9, 3.8]], ...teeth(9, 4.8, -1.2, 1.4, true, 3)], [0, -2.6, 0]), lamp = part(r, [['ball', '*#c8fff0', [0, 0, 0], 1.1]], [-5.6, 9.2, 0]); halo(lamp, '#7dffe0', 15, .7);
      return t => { j.rotation.z = .1 + Math.abs(Math.sin(t * 5)) * .55; lamp.position.y = 9.2 + Math.sin(t * 3) * .5; r.rotation.y = Math.sin(t * 4) * .1; };
    },
    fish(r) { // three eyes, two legs, one bad day
      part(r, [['big', '#7be02c', [0, 0, 0], [6, 4, 3]], ['ball', '#d8ff9a', [-1, -1.2, 0], [4.8, 2.8, 2.7]], ...eye(-4.2, 1.6, -1.8, 1.3, '#d01030'), ...eye(-4.2, 1.6, 1.8, 1.3, '#d01030'), ...eye(-3.4, 4.1, 0, 1.4, '#d01030'), ['ball', '*#33520a', [-5.7, -.9, 0], [.4, .5, 1.3]], ['cone', '#4fae12', [1, 4.6, 0], [2, 3.6, .5], [0, 0, -.4]]]);
      const tail = part(r, [['cone', '#4fae12', [2.4, 0, 0], [3.4, 5, .6], [0, 0, Math.PI / 2]]], [5, 0, 0]), l = [-1, 1].map(s => part(r, [['cyl', '#ffb01f', [0, -2, 0], [.4, 4, .4]], ['ball', '#ff8a1f', [-.8, -4, 0], [1.5, .4, 1]]], [.4, -3.2, s * 1.4])); halo(r, '#8dff3a', 30, .4);
      return t => { tail.rotation.y = Math.sin(t * 8) * .5; l.forEach((q, i) => { q.rotation.z = Math.sin(t * 9 + i * Math.PI) * .8; }); };
    },
    gloop(r) { // what was in the barrel
      part(r, [['cyl', '#e8c81c', [0, -4, 0], [4, 8, 4]], ['cyl', '#2b2b22', [0, -2, 0], [4.15, .8, 4.15]], ['cyl', '#2b2b22', [0, -6, 0], [4.15, .8, 4.15]]]);
      const b = part(r, [['big', '*#6dea1f', [0, 2, 0], [4.4, 4.6, 4.4]], ['ball', '*#a6ff5a', [1.8, 5.4, 1.4], 1.6], ['ball', '*#54c40f', [-3.6, -2.4, 1.6], [1, 2.8, 1]], ['ball', '*#54c40f', [-3.4, -1.4, -2], [.9, 2, .9]], ...eye(-3.6, 3.8, -1.9, 1.5, '#1b1f3a'), ...eye(-3.8, 3.2, 1.7, 1.1, '#1b1f3a'), ...eye(-2.6, 6.2, .4, .8, '#1b1f3a'), ['ball', '*#1c3a05', [-4.2, .6, 0], [.6, 1.1, 2.1]]]), a = [-1, 1].map(s => part(r, [['ball', '*#6dea1f', [-3, 0, 0], [3.6, .9, .9]], ['ball', '*#a6ff5a', [-6.4, 0, 0], 1.4]], [0, 1.4, s * 4])); halo(r, '#8dff3a', 34, .45);
      return t => { const p = Math.sin(t * 5) * .1; b.scale.set(1 + p, 1 - p, 1 + p); a.forEach((q, i) => { q.rotation.z = Math.sin(t * 6 + i * 2) * .6; }); };
    },
    queen(r) { // a wasp in a crown
      const tube = LEVELS.tube; part(r, [['big', '#4b1766', [2, 0, 0], [4.6, 4, 3.8]], ['big', '#ff4fd0', [-4.4, 2.6, 0], [3.4, 3, 3.6]], ...[-1, 1].flatMap(s => [['big', '*#36f5e0', [-6.3, 3.4, s * 2], [1.5, 2, 1.4]], ['ball', '*#04302c', [-7.5, 3.4, s * 2.1], [.5, 1.1, .6]], [tube([[-5, 5, s * 1], [-7.5, 9, s * 2], [-10, 9.6, s * 3.4]], .3, .12, 8, 6), '#2f0c42'], ['ball', '*#ffd21f', [-10, 9.6, s * 3.4], .6]]), ...[-2, -1, 0, 1, 2].map(i => ['cone', '*#ffd21f', [-3.6, 7.2 - Math.abs(i) * .5, i * 1.25], [.6, 4 - Math.abs(i) * .6, .6], [i * .2, 0, .1]]), ['tor', '#ffd21f', [-3.6, 5.4, 0], [2.7, 2.7, 1.8], [Math.PI / 2, 0, 0]],
        ...[[8, -.8, 4.4], [11.5, -1.8, 4.6], [15, -3.2, 3.9], [18, -5, 2.8]].flatMap(([x, y, q], i) => [['big', i % 2 ? '#ff4fd0' : '#3a1050', [x, y, 0], [2.6, q, q]]]), ['cone', '*#ffd21f', [20.6, -7, 0], [.8, 5, .8], [0, 0, -2.2]], ...[-1, 1].flatMap(s => [0, 1, 2].map(i => [tube([[i * 2, -2, s * 2.6], [i * 3 - 1, -1, s * 7], [i * 3.4 - 2, -8, s * 8]], .5, .14, 10, 6), '#6b1f7a']))]);
      const w = [-1, 1].flatMap(s => [[9, 6, 0], [6, 13, .5]].map(([l, x, d]) => part(r, [['big', '#c9f7ff', [2 + d * 5, 0, s * l], [3.2, .18, l]], ['big', '*#8ff0ff', [2 + d * 5, .1, s * l * .9], [1.4, .2, l * .72]]], [1, 3.4, s * 1.4])));
      return t => { w.forEach((q, i) => { q.rotation.x = (i < 2 ? 1 : -1) * (.35 + Math.sin(t * 26 + i) * .4); }); r.rotation.y = .45 + Math.sin(t * 1.4) * .25; r.rotation.z = Math.sin(t * 2) * .06; };
    },
    skull(r) { // a dead moon that laughs
      const tooth = (n, x, y, w, h) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * .2; return ['col', '#fff9e6', [x + (1 - Math.cos(a)) * 26, y, Math.sin(a) * 27], [w, h, w]]; });
      part(r, [['big', '#e9e2cf', [2, 10, 0], [33, 31, 29]], ['big', '#e2dac4', [-16, -9, 0], [15, 15, 17]], ...[-1, 1].flatMap(s => [['big', '#d8cfb8', [-21, -3, s * 15], [9, 5.5, 8]], ['big', '#cfc5ac', [-25, 19, s * 11.5], [7, 4, 11], [s * -.2, 0, 0]], ['big', '*#14040e', [-26, 8, s * 11.5], [7.5, 9, 8]], ['big', '*#ff3a1f', [-31.5, 8, s * 11.5], [2.4, 3, 3]], ['ball', '*#ffe25a', [-33.6, 8, s * 11.5], 1.3], ['ball', '*#14040e', [-30.2, -5, s * 2.2], [2, 4, 1.7], [s * .3, 0, 0]]]), ...tooth(7, -30, -20, 2.1, 8), ...[[8, 38, 10, 7], [16, 32, -16, 9], [-8, 38, -10, 4.5], [20, 16, 24, 7], [-4, 34, 18, 3.5]].flatMap(([x, y, z, q]) => [['ball', '#c4b99e', [x, y, z], q]])]);
      const j = part(r, [['big', '#ded6c0', [-11, -9, 0], [16, 6.5, 16.5]], ['big', '#d8cfb8', [-24, -10, 0], [6, 5, 8]], ...tooth(7, -28.5, 0, 2, 7)], [0, -25, 0]); return t => { j.rotation.z = Math.abs(Math.sin(t * 4.4)) * .26; r.rotation.x = Math.sin(t * .9) * .12; r.rotation.y = Math.sin(t * .7) * .3; };
    },
    elder(r) { // nobody has a name for it
      const c = [['big', '#5a1030', [0, 0, 0], [30, 30, 32]]], z = []; for (let i = 0; i < 22; i++) { const y = 1 - 2 * (i + .5) / 22, q = Math.sqrt(1 - y * y), a = i * 2.4, s = 4 + (i * 7 % 5) * 1.3, p = [Math.cos(a) * q * 28, y * 28, Math.sin(a) * q * 30]; if (p[0] < 12) z.push([p, s, i]); }
      c.push(['big', '*#120008', [-25, -10, 0], [8, 7, 14]]); part(r, [...c, ...teeth(11, 12, -20, -5, false, 7), ...teeth(11, 12, -20, -15, true, 7)]);
      const ey = [0, 1, 2].map(k => part(r, z.filter(e => e[2] % 3 === k && Math.hypot(e[0][1] + 10, e[0][2]) > 13).flatMap(([p, s, i]) => eye(p[0], p[1], p[2], s, ['#ffd21f', '#31e3ff', '#ff3030'][i % 3])))), l = arms(r, 10, i => [[LEVELS.tube([[0, 22, 0], [7, 46, 4], [-5, 72, -5], [8 + i % 3 * 5, 92, 3], [20, 98 + i % 2 * 8, 8]], 5.5, .5, 24, 8), i % 2 ? '#7a1a44' : '#93244f'], ...[34, 48, 62, 76].map((y, k) => ['ball', '*#ffb13d', [k % 2 ? -4 : 2, y, k % 2 ? -3 : 2], 1.7 - k * .3])]); halo(r, '#ff3a5a', 150, .3);
      return t => { ey.forEach((q, i) => { q.scale.setScalar(1 + Math.sin(t * 2 + i * 2) * .025); }); l.forEach((q, i) => { q.rotation.set(Math.sin(t * 1.4 + i) * .22, 0, Math.cos(t * 1.1 + i * 1.9) * .2); }); r.rotation.x = t * .08; };
    },
  };
  // how: cross = in your way, touch it. chase = comes after you, roll to shake it off. stare = just watches. The strange ones (100,000 m and up) always keep their distance.
  // Ordinary visitors below 100,000 m. The strange ones live above it, the scariest highest up.
  const GUESTS = [
    { k: 'hero', min: 5000, max: 16000, how: 'hero', hello: 'Captain Zoom is here!', say: 'Captain Zoom gives you a push!' },
    { k: 'pig', size: .75, min: 2000, max: 46000, how: 'cross', say: 'Pigs can fly!' },
    { k: 'dragon', size: .6, min: 46000, max: 69000, how: 'cross', say: 'Dragon toll paid', snd: 'growl' },
    { k: 'ufo', size: .55, min: 69000, max: 1e5, how: 'ufo', hello: 'Is that a UFO?', say: 'Beam me up!', snd: 'alien' },
    { k: 'astro', size: .7, min: 80000, max: 1e5, how: 'cross', say: 'Lost astronaut high five!' },
    { k: 'whale', min: 1e5, max: 1e9, how: 'cross', hello: 'A whale with a garden!', say: 'Bounced off a sky whale', snd: 'whale' },
    { k: 'jelly', min: 1e5, max: 1e9, how: 'cross', hello: 'Giant jellyfish!', say: 'Jelly bounce!', snd: 'whale' },
    { k: 'moth', min: 1e5, max: 1e9, how: 'cross', hello: 'Moon moth!', say: 'Moth dust!', snd: 'flutter' },
    { k: 'alien', min: 1e5, max: 1e9, how: 'cross', hello: 'It is waving at you', say: 'Alien high five!', snd: 'alien' },
    { k: 'fish', min: 1e5, max: 1e9, how: 'cross', hello: 'Three eyes. Two legs.', say: 'Mutant fish slap!', snd: 'growl' },
    { k: 'squid', min: 105e3, max: 1e9, how: 'chase', hello: 'Space squid!', say: 'Squid shaken off!', snd: 'growl' },
    { k: 'watcher', min: 105e3, max: 1e9, how: 'cross', hello: 'Do not be afraid', say: 'Blessed!', snd: 'bell' },
    { k: 'angler', min: 110e3, max: 1e9, how: 'chase', hello: 'BEHIND YOU', say: 'Escaped the angler!', snd: 'shriek' },
    { k: 'gloop', min: 110e3, max: 1e9, how: 'chase', hello: 'It got out of the barrel', say: 'Gloop shaken off!', snd: 'gloop' },
    { k: 'tall', min: 115e3, max: 1e9, how: 'stare', hello: 'Do not look at him', say: 'He let you go', snd: 'whisper' },
    { k: 'queen', min: 115e3, max: 1e9, how: 'chase', hello: 'The Hive Queen', say: 'Escaped the Queen!', snd: 'chitter' },
    { k: 'gaze', min: 120e3, max: 1e9, how: 'stare', hello: 'Something is awake', say: 'It saw you', snd: 'shriek' },
    { k: 'skull', min: 125e3, max: 1e9, how: 'stare', hello: 'The dead moon laughs', say: 'You outlived it', snd: 'laugh' },
    { k: 'elder', min: 130e3, max: 1e9, how: 'stare', hello: 'It has always been here', say: 'It blinked first', snd: 'shriek' },
  ];
  function being(k) { if (!BEINGS[k]) return MODELS.visitor(k); const root = new T.Group(), r = new T.Group(); root.add(r); const tick = BEINGS[k](r), b = new T.Box3(); root.updateMatrixWorld(true); root.traverse(m => { if (m.isMesh) { b.expandByObject(m); m.material = hazy(m.material); m.frustumCulled = false; } }); root.userData.R = b.getSize(new T.Vector3()).length() / 3.2; root.rotation.order = 'YZX'; return { root, tick }; }

  // ---------- warp holes
  const swirl = (a, b) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) } },
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 a,b;void main(){float r=length(u),g=atan(u.y,u.x),s=.5+.5*sin(g*5.+9./(r+.18)-t*7.);vec3 c=mix(a,b,s)*smoothstep(.12,.75,r)*1.5;c+=vec3(1.)*smoothstep(.1,.0,abs(r-.9));gl_FragColor=vec4(c,smoothstep(1.,.94,r));}' });
  // far: metres it carries you, 250,000 and 500,000 miles
  const HOLES = [{ k: 'hole1', a: '#5b1fff', b: '#31e3ff', name: 'Warp hole!', to: 236000, far: 4.02e8, T: 4.6 }, { k: 'hole2', a: '#ff1f4d', b: '#ffb01f', name: 'THE DEEP HOLE', to: 285000, far: 8.05e8, T: 5.6 }], swirls = [];
  HOLES.forEach((h, i) => { MODELS.props[h.k] = { r: 7, hole: i + 1, air: true, color: h.b, make(b) {
    const m = new T.Mesh(new T.PlaneGeometry(30, 30), swirl(h.a, h.b)); m.rotation.y = -Math.PI / 2; b.g.add(m); swirls.push(m.material); put(b.g, ringOf(12, a => ['oct', '*' + h.b, [0, Math.cos(a) * 16, Math.sin(a) * 16], [.8, 2, .8], [a, 0, 0]])); } }; });
  // The inside of a warp hole: another dimension. A twisting neon tube in a black void, light pulled into long lines, a blinding core ahead.
  // It opens around the car like an iris and covers everything but the car. o: how far open, s: metres scrolled, k: 0 to 1 how far through, m: which hole.
  function makeTunnel() { const m = new T.Mesh(new T.CylinderGeometry(30, 30, 640, 40, 64, true).rotateX(Math.PI / 2), new T.ShaderMaterial({ depthWrite: false, depthTest: false, side: T.BackSide, uniforms: { t: { value: 0 }, o: { value: 0 }, s: { value: 0 }, k: { value: 0 }, m: { value: 0 } },
    vertexShader: 'varying vec2 u;varying float z;varying vec4 q;uniform float t,k;void main(){u=uv;vec3 p=position;z=p.z;float d=max(0.,-z);p.xy*=(1.-smoothstep(170.,318.,d))*(1.+.10*sin(d*.05-t*9.)*k);p.x+=sin(t*1.5)*d*d*.0011;p.y+=cos(t*1.1)*d*d*.0009;q=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position=q;}',
    fragmentShader: `varying vec2 u;varying float z;varying vec4 q;uniform float t,o,s,k,m;
      vec3 hue(float h){vec3 a=.5+.5*cos(6.2832*(h+vec3(0.,.33,.67))),b=vec3(1.,.28+.4*sin(6.2832*h),.12+.5*max(0.,cos(6.2832*h)));return mix(a,b,m);}
      float rnd(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float rays(float n,float len,float v,float hit){float c=u.x*n,i=floor(c),f=abs(fract(c)-.5),l=(z-s*v)/len+rnd(vec2(i,n))*9.,j=floor(l);return step(hit,rnd(vec2(i,j)))*smoothstep(.0,.9,fract(l))*smoothstep(1.,.93,fract(l))*smoothstep(.5,.1,f);}
      void main(){ vec2 e=q.xy/q.w; float rim=length(e)-o*1.6; if(rim>0.) discard;
        float d=max(0.,-z)/320., a=u.x+(z+s*.35)*.0011*(1.+k), w=.5+.5*sin(6.2832*(a*3.+sin(a*12.566+z*.012+t)*.12)+z*.03-t*5.);
        vec3 r=hue(a*2.+z*.002-t*.35); vec3 c=r*w*w*.34*(1.-k*.4)+hue(a+t*.2)*.03;
        vec2 g=vec2(a*20.,(z-s)/30.),f=abs(fract(g)-.5),y=fwidth(g); float edge=smoothstep(.46-y.x*1.5,.5,f.x),ring=smoothstep(.46-y.y*1.5,.5,f.y)*(1.-k*.75),soft=smoothstep(.2,.5,f.x)*.5+smoothstep(.2,.5,f.y)*.4*(1.-k*.75);
        c+=r*(edge+ring)*1.3+r*soft*.35+vec3(edge*ring);
        c+=(vec3(.8)+hue(floor(u.x*110.)*.07)*.6)*rays(110.,70.+190.*k,1.7,.80-.22*k)*1.2+hue(u.x*3.+t*.3)*rays(46.,120.+260.*k,1.25,.72-.2*k)*1.1;
        float b=smoothstep(.42-.12*k,.96,d); c=mix(c,vec3(1.)-(1.-hue(t*.25))*.25*(1.-b),b*b); c+=hue(t*.5)*smoothstep(-.14,0.,rim)*step(o,.98)*1.6;
        gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = -.5; scene.add(m); return m; }
  let inside = false; // o: 0 to 1 how much of the tunnel shows, s: how far it has scrolled, k: 0 to 1 how far through
  function warpView(cam, t, o, s, k, m) { inside = o > .5; if (!tunnel) return; tunnel.visible = o > .01; if (!tunnel.visible) return; const u = tunnel.material.uniforms; u.t.value = t; u.o.value = o; u.m.value = m || 0; u.s.value = s; u.k.value = k; tunnel.position.copy(cam.position); tunnel.quaternion.copy(cam.quaternion); }

  // ---------- bombs. up: how high they throw the car, r: blast radius, need: giants beaten first
  const BOMBS = [
    { id: 'big', name: 'Big Bomb', up: 1500, price: 500, need: 0, r: 60, size: 1, c: '#2b2f45', c2: '#ff6a13' },
    { id: 'nuke', name: 'Nuclear Bomb', up: 6000, price: 3000, need: 2, r: 170, size: 1.3, c: '#ffd21f', c2: '#1b1f3a' },
    { id: 'mega', name: 'Megaton Bomb', up: 22000, price: 12000, need: 4, r: 380, size: 1.7, c: '#e8262d', c2: '#ffffff' },
    { id: 'tsar', name: 'Tsar Bomb', up: 110000, price: 45000, need: 6, r: 800, size: 2.4, c: '#3f5a3c', c2: '#ff3030' },
  ];
  function bomb(id) { if (bombs[id]) return bombs[id]; const b = BOMBS.find(q => q.id === id), g = new T.Group(), n = id === 'big' ? [['big', b.c, [0, 0, 0], 2], ['cyl', '#5b617d', [0, 2, 0], [.6, .8, .6]], ['ball', '*#ffb01f', [0, 2.9, 0], .5]] : [['big', b.c, [0, 0, 0], [1.6, 2.7, 1.6]], ['cyl', b.c2, [0, .3, 0], [1.63, .5, 1.63]], ['cone', b.c, [0, 2.6, 0], [1.2, 3, 1.2], [Math.PI, 0, 0]], ...ringOf(4, a => ['box', b.c2, [Math.cos(a) * 1.1, 3.4, Math.sin(a) * 1.1], [1.4, 1.8, .18], [0, -a, 0]]), ['ball', '*#ff3030', [-1.5, .9, 0], .35]];
    part(g, n); g.scale.setScalar(b.size); g.visible = false; scene.add(g); return bombs[id] = g; }
  // Mushroom cloud: a stem, a boiling cap and a flat ring. It stands ahead of the car, where the camera can see all of it.
  function makeCloud() {
    const g = new T.Group(), hot = ['+#ff7a1f', '+#ffa733', '+#ff5a1a', '+#ffc24a'], smoke = ['#a8705a', '#8a5a50', '#c08a68', '#74504e'], l = [], s = []; let k = 0; const rnd = () => { k = (k + .61803) % 1; return k; };
    ringOf(15, (a, i) => l.push(['ball', smoke[i % 4], [Math.cos(a) * .7, .02 + rnd() * .1, Math.sin(a) * .7], .27 + rnd() * .1], ['ball', hot[i % 4], [Math.cos(a + .2) * .55, -.2, Math.sin(a + .2) * .55], .24]));
    ringOf(9, (a, i) => l.push(['ball', i % 3 ? smoke[(i + 2) % 4] : hot[1], [Math.cos(a) * .4, .24 + rnd() * .08, Math.sin(a) * .4], .3 + rnd() * .08])); l.push(['ball', smoke[2], [0, .4, 0], .38], ['ball', '*#fff0b0', [0, -.16, 0], [.6, .24, .6]]);
    for (let i = 0; i < 20; i++) { const y = i / 20, a = i * 2.4, w = .1 + .1 * Math.pow(Math.abs(y - .5) * 2, 2); s.push(['ball', i % 2 ? hot[i % 4] : smoke[i % 4], [Math.cos(a) * w, y, Math.sin(a) * w], [.13 + w * .6, .1, .13 + w * .6]]); }
    const cap = part(g, l), stem = part(g, s), skirt = part(g, ringOf(32, (a, i) => ['ball', i % 2 ? '#d8b89a' : '+#ffb35a', [Math.cos(a) * (1 + i % 3 * .08), .02, Math.sin(a) * (1 + i % 3 * .08)], [.13, .06 + i % 3 * .02, .13]])), wave = new T.Mesh(new T.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, side: T.DoubleSide, depthWrite: false, fog: false })); g.add(wave); const h = halo(g, '#ffb35a', 1, .8); g.visible = false; scene.add(g);
    return { g, cap, stem, skirt, wave, h, t: 99, R: 1 };
  }
  const calm = () => { if (cloudG) cloudG.g.visible = false; };
  function explode(x, y, z, R) { const q = cloudG; if (!q) return; q.t = 0; q.R = R; q.g.position.set(x, y, z); q.g.visible = true; }
  function cloudStep(dt) { const q = cloudG; if (!q || !q.g.visible) return; q.t += dt; const t = q.t, R = q.R, e = 1 - Math.exp(-t * 2.4), grow = R * (.25 + .75 * e) * (1 + t * .05); q.cap.scale.set(grow, grow * .82, grow); q.cap.position.y = R * (.2 + 1.35 * e + t * .05); q.cap.rotation.y = t * .12; q.stem.scale.set(R * (.55 + .45 * e), q.cap.position.y, R * (.55 + .45 * e)); q.skirt.scale.setScalar(R * (.4 + 1.5 * e)); q.wave.scale.setScalar(R * (.3 + t * 3.4)); q.wave.material.opacity = Math.max(0, .7 - t * .5); q.h.position.y = q.cap.position.y; q.h.scale.setScalar(R * 6 * (1 + t * .3)); q.h.material.opacity = Math.max(.12, 1 - t * .7); if (t > 14) q.g.visible = false; }

  // Built a piece at a time while the player is in the garage, so nothing stutters on the way up.
  const todo = []; function init(sc) { scene = sc; LEVELS.init(sc, todo); for (const L of LAYERS) todo.push(() => buildKit(L.id)); todo.push(() => { tunnel = makeTunnel(); }, () => { cloudG = makeCloud(); }, () => BOMBS.forEach(b => bomb(b.id))); for (const q of new Set(GUESTS.map(q => q.k))) if (BEINGS[q]) todo.push(() => { const v = cast[q] = being(q); v.root.visible = false; scene.add(v.root); }); }
  const cast = {}; const warm = () => { if (!todo.length) return false; todo.shift()(); return true; }, ready = () => { while (warm()); };
  function step(dt, cam, t, y) { scenery(cam.position, t, inside ? -1e9 : y); LEVELS.step(cam.position, t, y, cam, inside); cloudStep(dt); for (const m of swirls) m.uniforms.t.value = t; }
  window.HEIGHTS = { kit: { G, put, ringOf, halo, hazy, compact }, LAYERS, at, GUESTS, being, cast, HOLES, BOMBS, bomb, explode, calm, warpView, init, warm, ready, step, get inside() { return inside; }, get todo() { return todo.length; } };
})();
