// Eleven worlds stacked on top of each other, from the first clouds to 100,000 m, where the strange beings start:
// their floating scenery, the beings who live there, warp holes, bombs and the mushroom cloud.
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
  const TAU = 6.2832, ringOf = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));

  // ---------- the layers. bed: looped ambience, gift: coins for finding it the first time ever
  const LAYERS = [
    { id: 'isles', y: 400, name: 'Sky Isles', bed: 'a_isles', gift: 100 },
    { id: 'jelly', y: 1500, name: 'Jelly Sea', bed: 'a_jelly', gift: 200 },
    { id: 'dragon', y: 3200, name: 'Dragon Heights', bed: 'a_dragon', gift: 350 },
    { id: 'saucer', y: 6000, name: 'Saucer Alley', bed: 'a_saucer', gift: 600 },
    { id: 'galaxy', y: 10000, name: 'The Galaxy', bed: 'space', gift: 900 },
    { id: 'gold', y: 16000, name: 'Golden Ruins', bed: 'a_gold', gift: 1400, perk: 'Double coins up here' },
    { id: 'white', y: 27000, name: 'The White Nothing', bed: 'a_white', gift: 2000 },
    { id: 'void', y: 40000, name: 'The Void', bed: 'a_void', gift: 3000 },
    { id: 'fallout', y: 57000, name: 'Fallout Zone', bed: 'a_fallout', gift: 4500, perk: 'Radiation refills nitro' },
    { id: 'hive', y: 77000, name: 'The Hive', bed: 'a_hive', gift: 6500 },
    { id: 'edge', y: 100000, name: 'The Edge of Everything', bed: 'a_edge', gift: 10000 },
  ];
  const at = y => { let i = LAYERS.length - 1; while (i >= 0 && y < LAYERS[i].y) i--; return i; };

  // ---------- scenery. Each entry: shapes, how many, size range, distance range from the road line, spin, tints
  const tree = (x, z, s) => [['cyl', '#7a4a2a', [x, 1.1 * s, z], [.25 * s, 1.6 * s, .25 * s]], ['cone', '#2fa84f', [x, 2.9 * s, z], [1.2 * s, 2.6 * s, 1.2 * s]], ['cone', '#46c765', [x, 4 * s, z], [.9 * s, 2 * s, .9 * s]]];
  const steps = Array.from({ length: 11 }, (_, i) => ['box', '#c9ccd6', [i * 1.3 - 7, i * .9 - 5, 0], [1.4, .5, 5]]);
  const horn = (n, c, r0, bend, len) => { const l = []; let x = 0, y = 0, a = 0; for (let i = 0; i < n; i++) { const r = r0 * (1 - i / n) + .12; l.push(['cyl', c, [x, y, 0], [r, len * 1.25, r], [0, 0, a]]); a += bend; x -= Math.sin(a) * len; y += Math.cos(a) * len; } return l; };
  const peep = (y, z, r, c) => [['ball', '*' + c, [0, y, z], [r * .5, r, r * 1.5]], ['ball', '*#000000', [-r * .35, y, z], [r * .3, r * .8, r * .35]]];
  const sign = [['cone', '#ffd21f', [0, 0, 0], [6, .8, 6], [Math.PI / 2, 0, 0]], ...ringOf(3, a => ['box', '#1b1f3a', [Math.cos(a) * 2.4, Math.sin(a) * 2.4, .6], [2.6, 1.7, .5], [0, 0, a]]), ['cyl', '#1b1f3a', [0, 0, .6], [.8, .5, .8], [Math.PI / 2, 0, 0]]];
  const hand = [['box', '#8d8198', [0, 0, 0], [2.2, 7, 6.4]], ['cyl', '#8d8198', [0, -8, 0], [2.4, 11, 2.4]], ...[-2.5, -.85, .85, 2.5].flatMap((z, i) => [['cyl', '#9c90a8', [0, 5.6 + (i % 3) * .5, z], [.72, 5, .72]], ['cyl', '#aa9fb6', [-1.1, 9.2 + (i % 3) * .5, z], [.6, 4, .6], [0, 0, .55]]]), ['cyl', '#9c90a8', [-.4, 1, 4.6], [.75, 5, .75], [.9, 0, 0]]];
  const KIT = {
    isles: [
      { n: 13, s: [4, 11], d: [90, 620], make: [['cone', '#8b6a4a', [0, -4, 0], [5, 8, 5], [Math.PI, 0, 0]], ['cone', '#a07c56', [2.4, -3, 1], [2.4, 5, 2.4], [Math.PI, 0, 0]], ['cyl', '#59c94f', [0, .2, 0], [5.2, 1, 5.2]], ...tree(-2.2, 1.6, 1), ...tree(.4, -2.6, .8), ['box', '#fff4dc', [2, 1.9, .6], [2, 2.4, 2]], ['pyr', '#e8463c', [2, 3.9, .6], [1.9, 1.6, 1.9], [0, .785, 0]], ['box', '*#7fd8ff', [-4.9, -5, -.8], [.3, 10, 1.4]]] },
      { n: 6, s: [6, 13], d: [180, 700], make: [['ball', '#ffffff', [0, -1, 0], [5, 2.2, 3.4]], ['ball', '#ffffff', [3.6, -.4, 1], [3, 2, 2.6]], ['ball', '#f2f6ff', [-3.6, -.6, -.6], [3, 1.8, 2.4]], ...[[-1.6, 0], [1.8, .8], [.2, -1.2]].flatMap(([x, z], i) => [['cyl', '#ffd9ec', [x, 3 + i, z], [.8, 4 + i * 2, .8]], ['cone', '#ff7fb8', [x, 6.2 + i * 2, z], [1.2, 2.4, 1.2]]])] },
    ],
    jelly: [
      { n: 18, s: [2.5, 8], d: [60, 480], spin: .15, tint: ['#ffffff', '#ff9be0', '#9bffe6', '#ffd49b'], make: [['dome', '*#c58bff', [0, 0, 0], [3.2, 2.8, 3.2]], ['cyl', '*#f6e3ff', [0, -.1, 0], [3, .5, 3]], ...ringOf(6, a => ['box', '*#e5b8ff', [Math.cos(a) * 2, -3.6, Math.sin(a) * 2], [.22, 6.5, .22], [.12 * Math.sin(a), 0, -.12 * Math.cos(a)]])] },
      { n: 9, s: [7, 16], d: [130, 640], make: [['ball', '#26508f', [0, -2, 0], [4, 2, 3.4]], ...[[-1.6, 0, .3], [1.4, .8, -.35], [.2, -1.2, .05], [0, 1.6, -.1]].flatMap(([x, z, a], i) => { const c = ['#ff5f8f', '#ff9a4d', '#ff7bd5', '#ffd34d'][i]; return [['cyl', c, [x, 1.4, z], [.42, 5, .42], [0, 0, a]], ['cyl', c, [x - a * 5 + .9, 3.6, z], [.28, 3, .28], [0, 0, a - .7]], ['ball', c, [x - a * 5.4, 4.2, z], .7]]; })] },
    ],
    dragon: [
      { n: 7, s: [9, 24], d: [120, 640], make: [['arch', '#6a5a8c', [0, 0, 0], [5, 6, 7]], ['cyl', '#5b4c7c', [-5, -2.4, 0], [1.2, 5, 1.2]], ['cyl', '#5b4c7c', [5, -1.2, 0], [1.2, 2.6, 1.2]], ['cone', '#4a3d68', [0, -6.6, 0], [6.5, 6, 3], [Math.PI, 0, 0]], ['box', '#7f6da6', [0, -3.6, 0], [13, 1, 5]]] },
      { n: 12, s: [4, 12], d: [70, 560], spin: .1, tint: ['#ffffff', '#ffb8f0', '#b8d4ff'], make: [['gem', '#4b3a72', [0, 0, 0], [4, 2.6, 3.4]], ['cone', '*#e07bff', [0, 3.6, 0], [1, 5, 1], [.1, 0, .15]], ['cone', '*#a65bff', [1.7, 2.8, .7], [.7, 3.6, .7], [.3, 0, -.4]], ['cone', '*#a65bff', [-1.6, 2.6, -.6], [.7, 3, .7], [-.3, 0, .5]], ['cone', '*#7a3be0', [.4, -3.2, 0], [.9, 4, .9], [Math.PI, 0, 0]]] },
      { n: 6, s: [6, 11], d: [160, 520], spin: .08, make: Array.from({ length: 7 }, (_, i) => ['tor', '#3b3050', [0, i * 3 - 9, 0], [1.4, 2.1, 1.4], [0, i % 2 ? Math.PI / 2 : 0, 0]]) },
    ],
    saucer: [
      { n: 14, s: [2.5, 8], d: [70, 560], spin: 1.4, make: [['ball', '#7d8596', [0, 0, 0], [5, 1, 5]], ['ball', '#4a5264', [0, -.5, 0], [3, .9, 3]], ['dome', '*#9dffcf', [0, .6, 0], [2, 1.9, 2]], ...ringOf(8, (a, i) => ['ball', i % 2 ? '*#ff4d4d' : '*#ffe25a', [Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3], .45])] },
      { n: 8, s: [8, 22], d: [150, 660], make: [['cone', '#5a1420', [0, 3, 0], [2.4, 14, 2.4]], ['cone', '#7a1c2b', [2.6, 0, .8], [1.8, 9, 1.8], [0, 0, -.2]], ['cone', '#7a1c2b', [-2.4, -.6, -1], [1.6, 8, 1.6], [0, 0, .25]], ['cone', '#3d0d17', [0, -7, 0], [4, 8, 4], [Math.PI, 0, 0]], ['ball', '*#ff6a3d', [0, -3.4, 0], [3.4, .5, 3.4]]] },
      { n: 5, s: [4, 8], d: [90, 420], spin: .3, make: [['box', '#c8ccd8', [0, 0, 0], [2, 2, 4]], ['box', '#2746a8', [0, 0, 6], [.2, 3.4, 7]], ['box', '#2746a8', [0, .8, -5], [.2, 3.4, 5], [.35, 0, 0]], ['dome', '#eef1f7', [-1.6, 0, 0], [1.6, 1, 1.6], [0, 0, Math.PI / 2]], ['ball', '*#ff3030', [0, 1.4, 1], .35]] },
    ],
    galaxy: [
      { n: 8, s: [9, 46], d: [230, 900], spin: .12, tint: ['#ff9f7a', '#7ab8ff', '#c79bff', '#8dffb4', '#ffe08a', '#ff8ac4'], make: [['ball', '#ffffff', [0, 0, 0], 1.0], ['ring', '#ffe8c8', [0, 0, 0], 1, [.45, 0, .2]], ['ball', '#d8d8e8', [-.4, .3, .3], .74]].map(q => q) },
      { n: 12, s: [3, 9], d: [80, 560], tint: ['#ffffff', '#ffd49b', '#a8f0ff'], make: [['gem', '*#ffffff', [0, 0, 0], 1.6], ['cone', '*#7fd0ff', [6, 2.2, 0], [1.3, 13, 1.3], [0, 0, -1.22]], ['cone', '*#ffffff', [3, 1.1, 0], [.8, 7, .8], [0, 0, -1.22]]] },
      { n: 8, s: [3, 10], d: [80, 520], spin: .5, tint: ['#ff9be0', '#9bd0ff', '#fff1a8'], make: [['oct', '*#ffffff', [0, 0, 0], [1, 5, 1]], ['oct', '*#e8e0ff', [0, 0, 0], [5, 1, 1]], ['oct', '*#e8e0ff', [0, 0, 0], [1, 1, 5]]] },
    ],
    gold: [
      { n: 13, s: [5, 14], d: [80, 600], make: [['cyl', '#ffe9b0', [0, 0, 0], [1.4, 13, 1.4]], ['box', '#ffc944', [0, 7, 0], [4, 1.2, 4]], ['box', '#ffc944', [0, -7, 0], [4.4, 1.4, 4.4]], ['box', '#fff3cf', [0, 8, 0], [5, .8, 5]], ...ringOf(6, a => ['box', '#f0c667', [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35], [.35, 12.6, .35]])] },
      { n: 7, s: [8, 24], d: [170, 720], spin: .25, make: [['pyr', '#ffc21f', [0, 3.4, 0], [5, 6, 5]], ['pyr', '#e29b12', [0, -3.4, 0], [5, 6, 5], [Math.PI, 0, 0]], ['thin', '*#fff6cf', [0, 0, 0], 7.4, [Math.PI / 2, 0, 0]], ['ball', '*#ffffff', [0, 7.4, 0], .8]] },
      { n: 5, s: [9, 18], d: [150, 620], make: [['arch', '#ffd772', [0, 2, 0], [5, 5, 6]], ['cyl', '#fff0c4', [-5, -2, 0], [1, 8, 1]], ['cyl', '#fff0c4', [5, -2, 0], [1, 8, 1]], ['box', '#ffc944', [0, -6.4, 0], [14, 1, 5]], ['cone', '#c98a1a', [0, -9.6, 0], [6, 6, 3], [Math.PI, 0, 0]], ['ball', '*#fffbe0', [0, 2, 0], 1.6]] },
    ],
    white: [
      { n: 11, s: [6, 26], d: [110, 700], make: [['box', '#0b0b10', [0, 0, 0], [2, 14, 6]]].concat([['box', '#17171f', [0, -7.4, 0], [3, .8, 7]]]) },
      { n: 9, s: [3, 7], d: [60, 420], make: [['box', '#1a1a20', [0, 0, 0], [.6, 9, 5]], ['box', '#8a1020', [-.3, -.1, 0], [.5, 8, 4]], ['ball', '#ffcf3d', [-.7, -.4, 1.5], .28], ['box', '#b01a2c', [-.5, 1.9, 0], [.3, 2.8, 2.8]], ['box', '#b01a2c', [-.5, -2, 0], [.3, 2.8, 2.8]]] },
      { n: 6, s: [5, 11], d: [90, 520], make: steps },
    ],
    void: [
      { n: 14, s: [4, 20], d: [80, 620], spin: .2, make: [['gem', '#1b1426', [0, 0, 0], [4, 3, 3.4]], ['gem', '#2a1f3a', [2.6, 1.2, 1], [2, 2.4, 2]], ['oct', '*#7a2fd0', [-1.4, 2.4, .6], [.6, 2, .6]]] },
      { n: 6, s: [6, 16], d: [140, 560], make: [['cyl', '#cfc9b8', [0, 0, 0], [.8, 18, .8], [0, 0, Math.PI / 2]], ...[-7, -4, -1, 2, 5].flatMap(x => [['arch', '#e3ddcb', [x, 0, 0], [3.6, 5, 3], [0, Math.PI / 2, Math.PI]]])] },
    ],
    fallout: [
      { n: 15, s: [2.5, 8], d: [55, 470], spin: .6, make: [['cyl', '#e8c81c', [0, 0, 0], [2.4, 6, 2.4]], ['cyl', '#2b2b22', [0, 1.7, 0], [2.5, .5, 2.5]], ['cyl', '#2b2b22', [0, -1.7, 0], [2.5, .5, 2.5]], ['ball', '*#7dff2e', [.5, 3.1, 0], [2, .9, 2]], ['ball', '*#7dff2e', [2.3, 1.8, .4], [.5, 1.7, .6]], ['ball', '*#b6ff6a', [-1.9, 2.3, 1.3], [.5, 1.1, .5]]] },
      { n: 6, s: [12, 34], d: [190, 760], make: [['tower', '#9aa294', [0, -5, 0], [5, 5, 5]], ['cyl', '#c23b2e', [0, 4.3, 0], [3.9, .7, 3.9]], ['ball', '*#9dff4a', [0, 5.4, 0], [3.3, 1.6, 3.3]], ['ball', '*#d3ff9e', [1.6, 7.6, .6], [2.2, 1.6, 2.2]], ['cone', '#4c5245', [0, -8, 0], [6, 6, 6], [Math.PI, 0, 0]]] },
      { n: 7, s: [2, 6], d: [60, 420], spin: .4, make: sign },
    ],
    hive: [
      { n: 11, s: [7, 22], d: [110, 700], make: [...[[0, 0, 13], [2.7, 1.5, 9], [-2.7, 1.5, 10], [0, -3.1, 7]].flatMap(([x, z, h], i) => [['hex', i % 2 ? '#3a1050' : '#4b1766', [x, h / 2 - 5, z], [1.7, h, 1.7]], ['hex', '*#ff4fd0', [x, h - 4.8, z], [1.3, .4, 1.3]], ...[0, 1, 2].map(k => ['hex', '*#36f5e0', [x, k * h / 3.6 - 2.4, z], [1.76, .3, 1.76]])]), ['cone', '#2a0a3c', [0, -8, 0], [5, 6, 5], [Math.PI, 0, 0]]] },
      { n: 14, s: [2, 6], d: [55, 430], make: [['ball', '*#b9ff5c', [0, 0, 0], [2, 3, 2]], ['ball', '#2a4a12', [-1, .4, 0], [1.2, 1.7, 1.2]], ...ringOf(5, a => ['cone', '#6b1f7a', [Math.cos(a) * 2, -2, Math.sin(a) * 2], [.7, 4.4, .7], [Math.sin(a) * .35, 0, -Math.cos(a) * .35]])] },
      { n: 5, s: [9, 20], d: [140, 600], make: [...horn(9, '#5a1a6e', 1.5, .28, 2.6), ['ball', '*#ff4fd0', [-9, 13, 0], 1.5]] },
    ],
    edge: [
      { n: 20, s: [1.5, 9], d: [50, 520], tint: ['#ff3030', '#ffffff', '#ffe25a', '#ff3030'], make: [...peep(0, -2, 1, '#ffffff'), ...peep(0, 2, 1, '#ffffff')] },
      { n: 9, s: [7, 20], d: [100, 560], sway: 1, make: [...horn(11, '#3a1f55', 1.9, .16, 2.4), ...Array.from({ length: 6 }, (_, i) => ['ball', '#b05a9a', [-1.2 - i * i * .17, i * 2.2, 0], .5 - i * .05])] },
      { n: 9, s: [6, 17], d: [90, 600], sway: 1, make: hand },
      { n: 10, s: [4, 16], d: [100, 620], spin: .8, tint: ['#ff5a5a', '#5affd2', '#ffe25a', '#c05aff', '#5a9bff'], make: [['knot', '*#ffffff', [0, 0, 0], 1.6]] },
      { n: 9, s: [3, 12], d: [80, 520], spin: .6, make: [['box', '#1a0030', [0, 0, 0], 3], ['box', '*#ff3fa4', [0, 0, 0], [3.2, 3.2, .5]], ['box', '*#31e3ff', [0, 0, 0], [3.2, .5, 3.2]], ['box', '*#ffd21f', [0, 0, 0], [.5, 3.2, 3.2]]] },
    ],
  };
  const RX = 2400, RY = 1500, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), rr = (a, b) => a + Math.random() * (b - a);
  const wrap = (v, c, w) => c + (((v - c + w / 2) % w) + w) % w - w / 2;
  let scene = null, tunnel = null, cloudG = null, bombs = {}; const sets = {};
  function buildKit(id) {
    const col = new T.Color(); sets[id] = KIT[id].map(k => {
      const g = compact(put(new T.Group(), k.make)), near = Math.round(k.n * (LOW ? 1 : 1.5)), n = near + 3; g.updateMatrixWorld(true);
      const ms = g.children.map(m => { const i = new T.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material, n); i.frustumCulled = false; i.visible = false; if (k.tint) for (let j = 0; j < n; j++) i.setColorAt(j, col.set(k.tint[j % k.tint.length])); scene.add(i); return i; });
      return { k, ms, l: Array.from({ length: n }, (_, i) => { const big = i >= near, u = Math.pow(Math.random(), 1.4); return { x: (big ? (i - near + Math.random()) / 3 : (i + Math.random()) / near) * RX, y: Math.random() * RY, z: (i % 2 ? -1 : 1) * (big ? rr(700, 1300) : k.d[0] * .75 + u * (k.d[1] - k.d[0])), r: Math.random() * TAU, s: big ? k.s[1] * rr(2.6, 4) : (k.s[0] + (.25 * Math.random() + .75 * u) * (k.s[1] - k.s[0])) * 1.5 }; }) }; // three huge ones far off give the layer depth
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
      part(r, [['cone', '#7a2fd0', [6, 0, 0], [4.2, 11, 4.2], [0, 0, -Math.PI / 2]], ['big', '#8f45e8', [0, 0, 0], [4, 4, 4]], ['ball', '#b478ff', [9, 0, 0], [2, .4, 5]], ...eye(-1.6, 1, -3, 1.6, '#ffb01f'), ...eye(-1.6, 1, 3, 1.6, '#ffb01f')]);
      const l = arms(r, 8, i => [['cone', i % 2 ? '#a45cff' : '#8f45e8', [-6, 2, 0], [.8, 11, .8], [0, 0, Math.PI / 2]], ['ball', '*#ff9bf0', [-7, 1.3, 0], .4], ['ball', '*#ff9bf0', [-4.6, 1.2, 0], .5]]); return t => { l.forEach((q, i) => { q.rotation.z = Math.sin(t * 3 + i * .8) * .28; }); };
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
    queen(r) {
      part(r, [['big', '#4b1766', [0, 0, 0], [6, 5, 5]], ['big', '#ff4fd0', [-2.6, 2.4, 0], [3.4, 2.6, 3.4]], ...[[-5, 1.6, 2.4, 1.6], [-5, 1.6, -2.4, 1.6], [-5, 4, 1.2, 1], [-5, 4, -1.2, 1], [-4, -.6, 3.6, .9], [-4, -.6, -3.6, .9]].flatMap(([x, y, z, s]) => [['ball', '*#36f5e0', [x, y, z], s], ['ball', '*#04302c', [x - s * .7, y, z], s * .5]]), ...[-2, -1, 0, 1, 2].map(i => ['cone', '*#ffd21f', [-.6, 7.4 - Math.abs(i), i * 1.7], [.7, 5, .7], [i * .24, 0, 0]]), ['big', '#2f0c42', [9, -1, 0], [7, 4, 4]], ['ball', '*#ff4fd0', [9, -1, 0], [1.2, 4.2, 4.2]], ['ball', '*#ff4fd0', [12, -1, 0], [.8, 3.7, 3.7]]]);
      const m = [-1, 1].map(s => part(r, [['cone', '#1c0628', [-3, -1, 0], [.9, 6, .9], [0, 0, 1.9]]], [-3.4, -2.4, s * 2])), l = [-1, 1].flatMap(s => [0, 1, 2].map(i => part(r, [['cyl', '#6b1f7a', [0, 1.6, s * 3], [.4, 7, .4], [s * 1.1, 0, 0]], ['cone', '#6b1f7a', [0, -.6, s * 7.4], [.45, 8, .45], [Math.PI - s * .2, 0, 0]]], [1 + i * 3, -1, s * 3.6])));
      return t => { m.forEach((q, i) => { q.rotation.y = (i ? 1 : -1) * (.2 + Math.abs(Math.sin(t * 8)) * .5); }); l.forEach((q, i) => { q.rotation.x = Math.sin(t * 9 + i * 1.3) * .22; }); };
    },
    skull(r) { // a dead moon that laughs
      part(r, [['big', '#e9e2cf', [0, 8, 0], [34, 32, 30]], ['big', '#ded6c0', [-14, -12, 0], [18, 14, 18]], ['big', '*#0a0008', [-27, 8, -12], [9, 10, 8.5]], ['big', '*#0a0008', [-27, 8, 12], [9, 10, 8.5]], ['ball', '*#ff3a1f', [-33, 8, -12], 3], ['ball', '*#ff3a1f', [-33, 8, 12], 3], ['pyr', '*#0a0008', [-31, -5, 0], [3, 8, 4]], ...[-2, -1, 0, 1, 2].map(i => ['box', '#fff9e6', [-30 + Math.abs(i) * 1.4, -19, i * 5], [4, 9, 4.4]]), ...[[4, 34, 12, 6], [12, 28, -20, 8], [-10, 36, -8, 4]].map(([x, y, z, s]) => ['ball', '#c4bba2', [x, y, z], s])]);
      const j = part(r, [['big', '#ded6c0', [-10, -8, 0], [18, 9, 17]], ...[-2, -1, 0, 1, 2].map(i => ['box', '#fff9e6', [-26 + Math.abs(i) * 1.4, 0, i * 4.8], [4, 8, 4.2]])], [0, -26, 0]); return t => { j.rotation.z = Math.abs(Math.sin(t * 4.4)) * .3; r.rotation.x = Math.sin(t * .9) * .12; };
    },
    elder(r) { // nobody has a name for it
      const c = [['big', '#5a1030', [0, 0, 0], [30, 30, 32]]], z = []; for (let i = 0; i < 22; i++) { const y = 1 - 2 * (i + .5) / 22, q = Math.sqrt(1 - y * y), a = i * 2.4, s = 4 + (i * 7 % 5) * 1.3, p = [Math.cos(a) * q * 28, y * 28, Math.sin(a) * q * 30]; if (p[0] < 12) z.push([p, s, i]); }
      c.push(['big', '*#120008', [-25, -10, 0], [8, 7, 14]]); part(r, [...c, ...teeth(11, 12, -20, -5, false, 7), ...teeth(11, 12, -20, -15, true, 7)]);
      const ey = [0, 1, 2].map(k => part(r, z.filter(e => e[2] % 3 === k && Math.hypot(e[0][1] + 10, e[0][2]) > 13).flatMap(([p, s, i]) => eye(p[0], p[1], p[2], s, ['#ffd21f', '#31e3ff', '#ff3030'][i % 3])))), l = arms(r, 10, i => [...horn(9, i % 2 ? '#7a1a44' : '#93244f', 4, .13, 9).map(q => [q[0], q[1], [q[2][0], q[2][1] + 24, 0], q[3], q[4]])]); halo(r, '#ff3a5a', 150, .3);
      return t => { ey.forEach((q, i) => { q.scale.setScalar(1 + Math.sin(t * 2 + i * 2) * .025); }); l.forEach((q, i) => { q.rotation.set(Math.sin(t * 1.4 + i) * .22, 0, Math.cos(t * 1.1 + i * 1.9) * .2); }); r.rotation.x = t * .08; };
    },
  };
  // how: cross = in your way, touch it. chase = grabs on, roll to shake it off. stare = too big to touch.
  // Ordinary visitors below 100,000 m. The strange ones live above it, the scariest highest up.
  const GUESTS = [
    { k: 'hero', min: 400, max: 1500, how: 'hero', hello: 'Captain Zoom is here!', say: 'Captain Zoom gives you a push!' },
    { k: 'pig', min: 1500, max: 3200, how: 'cross', say: 'Pigs can fly!' },
    { k: 'dragon', min: 3200, max: 6000, how: 'cross', say: 'Dragon toll paid', snd: 'growl' },
    { k: 'ufo', min: 6000, max: 1e5, how: 'ufo', hello: 'Is that a UFO?', say: 'Beam me up!', snd: 'alien' },
    { k: 'astro', min: 10000, max: 1e5, how: 'cross', say: 'Lost astronaut high five!' },
    { k: 'whale', min: 1e5, max: 1e9, how: 'cross', hello: 'A whale with a garden!', say: 'Bounced off a sky whale', snd: 'whale' },
    { k: 'jelly', min: 1e5, max: 1e9, how: 'cross', hello: 'Giant jellyfish!', say: 'Jelly bounce!', snd: 'whale' },
    { k: 'moth', min: 1e5, max: 1e9, how: 'cross', hello: 'Moon moth!', say: 'Moth dust!', snd: 'flutter' },
    { k: 'alien', min: 1e5, max: 1e9, how: 'cross', hello: 'It is waving at you', say: 'Alien high five!', snd: 'alien' },
    { k: 'fish', min: 1e5, max: 1e9, how: 'cross', hello: 'Three eyes. Two legs.', say: 'Mutant fish slap!', snd: 'growl' },
    { k: 'squid', min: 105e3, max: 1e9, how: 'chase', hello: 'Space squid!', say: 'Squid shaken off!', snd: 'growl' },
    { k: 'watcher', min: 105e3, max: 1e9, how: 'cross', hello: 'Do not be afraid', say: 'Blessed!', snd: 'bell' },
    { k: 'angler', min: 110e3, max: 1e9, how: 'chase', hello: 'BEHIND YOU', say: 'Escaped the angler!', snd: 'shriek' },
    { k: 'gloop', min: 110e3, max: 1e9, how: 'chase', hello: 'It got out of the barrel', say: 'Gloop shaken off!', snd: 'gloop' },
    { k: 'tall', min: 115e3, max: 1e9, how: 'stare', far: 70, size: 1.5, hello: 'Do not look at him', say: 'He let you go', snd: 'whisper' },
    { k: 'queen', min: 115e3, max: 1e9, how: 'chase', hello: 'The Hive Queen', say: 'Escaped the Queen!', snd: 'chitter' },
    { k: 'gaze', min: 120e3, max: 1e9, how: 'stare', far: 115, size: 1.3, hello: 'Something is awake', say: 'It saw you', snd: 'shriek' },
    { k: 'skull', min: 125e3, max: 1e9, how: 'stare', far: 105, size: 1.6, hello: 'The dead moon laughs', say: 'You outlived it', snd: 'laugh' },
    { k: 'elder', min: 130e3, max: 1e9, how: 'stare', far: 110, size: 1.7, hello: 'It has always been here', say: 'It blinked first', snd: 'shriek' },
  ];
  function being(k) { if (!BEINGS[k]) return MODELS.visitor(k); const root = new T.Group(), r = new T.Group(); root.add(r); const tick = BEINGS[k](r); return { root, tick }; }

  // ---------- warp holes
  const swirl = (a, b) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) } },
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 a,b;void main(){float r=length(u),g=atan(u.y,u.x),s=.5+.5*sin(g*5.+9./(r+.18)-t*7.);vec3 c=mix(a,b,s)*smoothstep(.12,.75,r)*1.5;c+=vec3(1.)*smoothstep(.1,.0,abs(r-.9));gl_FragColor=vec4(c,smoothstep(1.,.94,r));}' });
  const HOLES = [{ k: 'hole1', a: '#5b1fff', b: '#31e3ff', name: 'Warp hole!', to: 20000, T: 6 }, { k: 'hole2', a: '#ff1f4d', b: '#ffb01f', name: 'THE DEEP HOLE', to: 125000, T: 9.5 }], swirls = [];
  HOLES.forEach((h, i) => { MODELS.props[h.k] = { r: 7, hole: i + 1, air: true, color: h.b, make(b) {
    const m = new T.Mesh(new T.PlaneGeometry(30, 30), swirl(h.a, h.b)); m.rotation.y = -Math.PI / 2; b.g.add(m); swirls.push(m.material); put(b.g, ringOf(12, a => ['oct', '*' + h.b, [0, Math.cos(a) * 16, Math.sin(a) * 16], [.8, 2, .8], [a, 0, 0]])); } }; });
  function makeTunnel() { const m = new T.Mesh(new T.CylinderGeometry(30, 30, 520, 28, 1, true).rotateX(Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, uniforms: { t: { value: 0 }, o: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() } },
    vertexShader: 'varying vec2 u;varying float z;void main(){u=uv;z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;varying float z;uniform float t,o;uniform vec3 a,b;void main(){float g=u.x*6.2832,s=.5+.5*sin(g*6.+z*.05+t*9.),k=step(.86,fract(sin(floor(u.x*46.)*91.7)*43.7+z*.004+t*2.2));vec3 c=mix(a*.35,b,s*s)+k*.8;gl_FragColor=vec4(c,o*(.35+.5*s+k*.4));}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = -.5; scene.add(m); return m; }
  function warpView(cam, t, o, i) { if (!tunnel) return; tunnel.visible = o > .01; if (!tunnel.visible) return; const u = tunnel.material.uniforms; u.t.value = t; u.o.value = Math.min(1, o); u.a.value.set(HOLES[i].a); u.b.value.set(HOLES[i].b); tunnel.position.copy(cam.position); tunnel.quaternion.copy(cam.quaternion); }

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
  const todo = []; function init(sc) { scene = sc; for (const L of LAYERS) todo.push(() => buildKit(L.id)); todo.push(() => { tunnel = makeTunnel(); }, () => { cloudG = makeCloud(); }, () => BOMBS.forEach(b => bomb(b.id))); for (const q of new Set(GUESTS.map(q => q.k))) if (BEINGS[q]) todo.push(() => { const v = cast[q] = being(q); v.root.visible = false; scene.add(v.root); }); }
  const cast = {}; const warm = () => { if (!todo.length) return false; todo.shift()(); return true; }, ready = () => { while (warm()); };
  function step(dt, cam, t, y) { scenery(cam.position, t, y); cloudStep(dt); for (const m of swirls) m.uniforms.t.value = t; }
  window.HEIGHTS = { LAYERS, at, GUESTS, being, cast, HOLES, BOMBS, bomb, explode, calm, warpView, init, warm, ready, step, get todo() { return todo.length; } };
})();
