// The land: hills, mountains, water, the road, trees, ground cover and zone gates.
(function () {
  const T = THREE, C = CORE, LOW = matchMedia('(pointer: coarse)').matches;
  // off: how far the land drops away from the road, amp: hills, mt: mountains on the horizon
  // c: shore or edge, low ground, high ground, mountain, peak. road: tarmac. water: deep, shallow
  const LANDS = [
    { name: 'Green Acres', off: 0, amp: 26, mt: 190, c: ['#6cc244', '#4fae3f', '#2f8f3a', '#4a8a72', '#f4fbff'], road: '#5b6377' },
    { name: 'Sugar Beach', off: -21, amp: 27, mt: 150, c: ['#f7dc94', '#efcb78', '#63c451', '#3f9d58', '#8fd08a'], road: '#8d7f78', water: ['#0c8fd0', '#45dcea'] },
    { name: 'Mushroom Meadow', off: 1, amp: 34, mt: 170, c: ['#8fca48', '#6fb63f', '#4a9a38', '#6f9a66', '#ffe9c0'], road: '#7a6a58' },
    { name: 'Storm City', off: 0, amp: 5, mt: 240, c: ['#98a5b3', '#8494a4', '#75879a', '#5c6d82', '#dfe8f2'], road: '#3f4655' },
    { name: 'Big Jungle', off: -3, amp: 40, mt: 260, c: ['#4fae4a', '#2f9148', '#1f7540', '#1f6b4a', '#7fc46a'], road: '#7b5f45', water: ['#14706a', '#3fc9a0'] },
    { name: 'Rust Canyon', off: 2, amp: 46, mt: 330, c: ['#e09a5e', '#cf7f47', '#b7622f', '#a24d2c', '#ffd9a0'], road: '#6d4b3e', mesa: 1 },
    { name: 'Neon Skyline', off: 0, amp: 6, mt: 210, c: ['#6d7dcb', '#5767b5', '#4a56a4', '#4a3f94', '#ff9fd0'], road: '#2c2f5c' },
    { name: 'Crystal Reef', off: -19, amp: 33, mt: 260, c: ['#6fd0b4', '#35ac96', '#219a8c', '#1f7f96', '#b8fff0'], road: '#1f6f78', water: ['#0a5f96', '#39d8d0'] },
    { name: 'Moon Valley', off: 1, amp: 30, mt: 300, c: ['#c9cedd', '#aeb4c8', '#8f96b0', '#7b83a6', '#eef2ff'], road: '#5d6484', crater: 1 },
    { name: 'Gold Coast', off: -2, amp: 34, mt: 280, c: ['#ffd97a', '#f2bc4e', '#dc9634', '#c77a2c', '#fff0b0'], road: '#a8642c', water: ['#d9772a', '#ffc65a'] },
  ];
  const GOLD = 4040, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, WATER = -2.2;
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  let Z = [];
  // Which lands meet at x, and how far along the change is.
  function at(x) { let i = 0; while (i < 9 && x >= Z[i].to) i++; const z = Z[i], W = 220; if (i < 9 && x > z.to - W) return [i, i + 1, sm(-W, W, x - z.to)]; if (i > 0 && x < z.from + W) return [i - 1, i, sm(-W, W, x - z.from)]; return [i, i, 0]; }
  const flats = C.GIANTS.map(q => ({ x: q.x, r: (q.id === 'cash' ? .7 : .41) * q.h })); // level ground under the giants
  function height(x, z) {
    let seam = 1; const G = Z[9].from; if (x > G) { const u = (x - G) % GOLD; seam = sm(0, 260, Math.min(u, GOLD - u)); if (x > G + GOLD) x = G + u; }
    const [i, j, t] = at(x), a = LANDS[i], b = LANDS[j], az = Math.abs(z), sd = z > 0 ? 2.1 : 0; let m = sm(30, 125, az) * seam; if (m <= 0) return -.06;
    for (const f of flats) { const d = Math.hypot(x - f.x, z); if (d < f.r * 1.9 + 20) m *= sm(f.r * 1.08, f.r * 1.9 + 20, d); }
    const off = mix(a.off, b.off, t), amp = mix(a.amp, b.amp, t), mt = mix(a.mt, b.mt, t);
    let n = .5 + .25 * Math.sin(x * .0131 + sd + 1.3 * Math.sin(z * .0117)) + .25 * Math.sin(z * .0173 + 1.7 * Math.sin(x * .0071 + sd)); const n2 = Math.sin(x * .047 + z * .031) * .5 + Math.sin(z * .061 - x * .023) * .5;
    const L = t < .5 ? a : b; if (L.mesa) n = Math.round(n * 3.2) / 3.2 * .8 + n * .2; if (L.crater) { const q = Math.sin(x * .021 + sd) * Math.sin(z * .024 + 1); if (q > .62) n -= (q - .62) * 1.7; else if (q > .5) n += (q - .5) * 1.5; }
    const rg = 1 - Math.abs(Math.sin(x * .0023 + sd * 1.7 + .9 * Math.sin(z * .0027))), r2 = 1 - Math.abs(Math.sin(x * .0061 + z * .0043 + sd));
    return m * (off + amp * n + amp * .13 * n2) + mt * sm(430, 1150, az) * (.18 + .62 * rg * rg + .3 * r2 * rg) * seam - .06;
  }
  const gray = new T.Color();
  function shade(x, z, h, out) { // ground colour from height, distance and a little noise
    const [i, j, t] = at(x > Z[9].from + GOLD ? Z[9].from + (x - Z[9].from) % GOLD : x), one = (k, o) => { const L = LANDS[k], c = L.C, az = Math.abs(z); if (L.water && az > 30 && h < 1.6) o.copy(c[0]); else if (az < 40) o.copy(c[0]).lerp(c[1], sm(20, 40, az)); else o.copy(c[1]).lerp(c[2], sm(2, L.amp * .9 + 4, h)); const m = sm(420, 700, az) * sm(L.amp * .8, L.amp + 50, h); if (m) o.lerp(c[3], m); const p = sm(L.mt * .52, L.mt * .68, h + hash(x, z) * 30); if (p) o.lerp(c[4], p); return o; };
    one(i, out); if (t) out.lerp(one(j, gray), t); const n = .9 + hash(Math.round(x), Math.round(z)) * .17; return out.multiplyScalar(n);
  }

  // ---------- small scenery made in code: light enough to use by the thousand
  function paintG(g, f) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, c = new Float32Array(p.count * 3), q = new T.Color(); for (let i = 0; i < p.count; i++) { f(q, p.getX(i), p.getY(i), p.getZ(i), Math.floor(i / 3)); q.toArray(c, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
  function join(l) { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const g of l) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, 3)); } o.computeBoundingSphere(); return o; }
  const two = (a, b, lo, hi) => { const A = new T.Color(a), B = new T.Color(b); return (q, x, y, z, f) => q.copy(A).lerp(B, Math.min(1, Math.max(0, (y - lo) / (hi - lo)))).multiplyScalar(.92 + hash(f, 3) * .16); };
  const tr = (g, x, y, z, sx, sy, sz, rx, ry, rz) => { g.scale(sx || 1, sy || sx || 1, sz || sx || 1); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  const lump = (r, d, s) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hash(Math.round(p.getX(i) * 9) + s, Math.round(p.getY(i) * 9) + Math.round(p.getZ(i) * 5)) - .5) * .28; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const trunk = (r, h, c, d) => paintG(tr(new T.CylinderGeometry(r * .6, r, h, 6), 0, h / 2, 0), two(d || '#5a3a22', c || '#8a5c36', 0, h));
  // each returns geometry about 10 units tall, standing on y = 0
  const MAKE = {
    pine: (a, b) => join([trunk(.55, 3), ...[[3.3, 4.2, 3.4], [2.6, 3.6, 5.6], [1.8, 3.1, 7.8]].map(([r, h, y], i) => paintG(tr(new T.ConeGeometry(r, h, 8), 0, y, 0, 1, 1, 1, 0, i * .5), two(a, b, y - h / 2, y + h / 2)))]),
    oak: (a, b) => join([trunk(.6, 5), ...[[0, 7, 0, 3], [1.9, 5.8, .7, 2.1], [-1.7, 5.7, -.9, 2.2], [.2, 5.6, -1.9, 1.9]].map(([x, y, z, r], i) => paintG(tr(lump(r, 1, i), x, y, z, 1, .88, 1), two(a, b, 4, 9.4)))]),
    cypress: (a, b) => join([trunk(.4, 2), paintG(tr(lump(1, 1, 4), 0, 5.8, 0, 1.6, 4.2, 1.6), two(a, b, 2, 9))]),
    bush: (a, b) => join([[0, 2.6, 0, 3.6], [3, 1.9, .8, 2.6], [-2.8, 1.8, -.6, 2.5]].map(([x, y, z, r], i) => paintG(tr(lump(r, LOW ? 0 : 1, i + 7), x, y, z, 1, .8, 1), two(a, b, 0, 5)))),
    tuft: (a, b) => join([0, 1, 2, 3, 4].map(i => paintG(tr(new T.ConeGeometry(.8, 8 + (i % 3) * 2, 3), 0, 4.4, 0, 1, 1, 1, 0, 0, (i - 2) * .22).translate((i - 2) * 1, 0, Math.sin(i * 2.4) * 1.6), two(a, b, 0, 9)))),
    flower: (a, b) => join([[-2, 5, 1], [1.6, 7, -1], [2.6, 4.4, 2]].flatMap(([x, h, z]) => [paintG(tr(new T.CylinderGeometry(.22, .3, h, 4), x, h / 2, z), two('#3f8f3a', '#5fbf45', 0, h)), paintG(tr(new T.IcosahedronGeometry(1.7, 0), x, h, z, 1, .55, 1), two(a, b, h - 1, h + 1))])),
    pebble: (a, b) => join([[0, 1.4, 0, 3], [3.4, .9, 1.2, 1.9], [-2.6, .8, 1.8, 1.6]].map(([x, y, z, r], i) => paintG(tr(lump(r, 0, i + 2), x, y, z, 1, .7, 1), two(a, b, 0, 3)))),
    shroomlet: (a, b) => join([[0, 6, 0, 3.4], [3.4, 3.6, 1, 2]].flatMap(([x, h, z, r]) => [paintG(tr(new T.CylinderGeometry(r * .24, r * .34, h, 7), x, h / 2, z), two('#e8d3b0', '#fff6e4', 0, h)), paintG(tr(new T.SphereGeometry(r, 9, 4, 0, 6.29, 0, 1.5), x, h - .4, z, 1, .75, 1), two(a, b, h, h + r * .7))])),
    shard: (a, b) => join([[0, 0, 0, 1.5, 10], [1.9, .3, .6, 1, 6.4], [-1.7, -.3, -.7, 1.1, 7.2], [.5, .2, -1.9, .8, 4.6]].map(([x, t, z, r, h]) => paintG(tr(new T.ConeGeometry(r, h, 5), x, h / 2 - .4, z, 1, 1, 1, 0, 0, -t), two(a, b, 0, h * .9)))),
    cloud: () => join([[0, 2.2, 0, 4.2], [4.6, 1.6, .8, 3.2], [-4.8, 1.5, -.6, 3.1], [1.8, 1.8, -2.6, 3], [-2, 1.7, 2.6, 3], [8, .9, 0, 1.9], [-8, .9, .4, 1.8], [1.4, 4.4, .4, 2.8]].map(([x, y, z, r]) => { const g = tr(new T.IcosahedronGeometry(r, LOW ? 1 : 2), x, y, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .18); return paintG(g, two('#b9cbe6', '#ffffff', -1, 3)); })),
    lamp: () => join([paintG(tr(new T.CylinderGeometry(.22, .34, 13, 6), 0, 6.5, 0), two('#2b3050', '#4a5278', 0, 13)), paintG(tr(new T.BoxGeometry(.3, .3, 4), 0, 13, -1.8), two('#4a5278', '#4a5278', 0, 1)), paintG(tr(new T.BoxGeometry(1.1, .4, 2.2), 0, 12.8, -3.6), (q) => q.set('#fff3b0').multiplyScalar(1.5))]),
    post: () => join([paintG(tr(new T.BoxGeometry(.5, 1.5, .5), 0, .75, 0), two('#e8edf6', '#ffffff', 0, 1.5)), paintG(tr(new T.BoxGeometry(.56, .45, .56), 0, 1.25, 0), q => q.set('#ff3b30'))]),
  };
  const PLANTS = [ // per land: grove trees, then ground cover. [kind, colours, size from, size to, share]
    { grove: [['pine', '#1f6b3a', '#57b84e', 14, 26, 4], ['oak', '#2f8a3a', '#8fd84f', 13, 22, 4]], cover: [['tuft', '#3f9a38', '#a8e05a', 1.2, 2.4, 5], ['flower', '#ff5f8a', '#ffd0dd', 1.2, 2, 2], ['flower', '#ffb01f', '#fff0a0', 1.2, 2, 2], ['bush', '#2f8a3a', '#7fd04f', 2.5, 5, 3]] },
    { grove: [], cover: [['tuft', '#5f9a3a', '#c8e070', 1.4, 2.8, 3], ['pebble', '#b79a72', '#f2dcae', 1.4, 3.4, 2], ['bush', '#2f8f4a', '#8fd860', 2.4, 4.6, 2]] },
    { grove: [['oak', '#3f8a2f', '#b0e050', 14, 26, 3], ['cypress', '#2f7a3f', '#86cc58', 14, 26, 2]], cover: [['shroomlet', '#d9304a', '#ff8a7a', 2, 5, 4], ['shroomlet', '#8a4fd8', '#d8a8ff', 2, 5, 2], ['tuft', '#5f9f38', '#c0e860', 1.4, 2.8, 4], ['flower', '#ffffff', '#ffe25a', 1.4, 2.2, 2]] },
    { grove: [['cypress', '#2d4f4a', '#5c8a78', 10, 16, 2]], cover: [['bush', '#3a5f56', '#6f9a88', 2.2, 4, 3], ['pebble', '#66727f', '#aab6c2', 1.2, 2.6, 2]] },
    { grove: [['oak', '#125a30', '#4fb84a', 24, 44, 5], ['cypress', '#155f38', '#56b85a', 22, 40, 2]], cover: [['bush', '#17683a', '#5cc04f', 4, 9, 5], ['tuft', '#1f7a3a', '#8fe05a', 2.4, 5, 5], ['flower', '#ff4fa0', '#ffc0e0', 2, 3.4, 2], ['flower', '#ff7a1f', '#ffe08a', 2, 3.4, 1]] },
    { grove: [], cover: [['pebble', '#8a4526', '#e0935a', 2, 7, 5], ['tuft', '#a8702f', '#f0c060', 1.4, 3, 4], ['bush', '#8a7a2f', '#c8b04f', 2, 3.6, 1]] },
    { grove: [['cypress', '#3a2f86', '#c07ae8', 14, 24, 3]], cover: [['bush', '#4a3a9a', '#ff8fd0', 2.4, 4.6, 4], ['flower', '#ff4fb0', '#ffd0f0', 1.6, 2.6, 2]] },
    { grove: [['shard', '#1f4fd0', '#8fe8ff', 18, 46, 3], ['shard', '#b0208a', '#ffa0e8', 16, 40, 3]], cover: [['shard', '#1f8fb0', '#b0fff0', 3, 8, 4], ['shard', '#c03a9a', '#ffc0f0', 3, 7, 2], ['pebble', '#1f7f80', '#8fe8d0', 2, 5, 2]] },
    { grove: [['shard', '#5a5fb0', '#d8dcff', 14, 30, 1]], cover: [['pebble', '#7f86a0', '#dfe4f4', 2, 8, 5], ['shard', '#6a5fd0', '#d0c8ff', 2.4, 6, 2]] },
    { grove: [['cypress', '#b8791f', '#ffe27a', 16, 30, 3]], cover: [['pebble', '#c0801f', '#ffe080', 2, 6, 4], ['bush', '#c98a24', '#ffe890', 2.4, 4.6, 3], ['tuft', '#c98a24', '#fff0a0', 1.6, 3.2, 3]] },
  ];

  function create(scene, ZONES, SCENE, LANE, rng, label, mat, glow, lights) {
    Z = ZONES; LANDS.forEach(l => { l.C = l.c.map(c => new T.Color(c)); l.R = new T.Color(l.road); if (l.water) l.W = l.water.map(c => new T.Color(c)); });
    // ---------- terrain in recycled strips around the camera
    const LEN = 450, NX = LOW ? 15 : 18, side = [19, 30, 42, 56, 74, 96, 122, 152, 188, 232, 286, 352, 432, 530, 650, 800, 990, 1240, 1600], COLS = [...side.slice().reverse().map(v => -v), ...side], NZ = COLS.length, N = LOW ? 8 : 9;
    const idx = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ - 1; j++) { const a = i * NZ + j, b = a + NZ; if ((i + j) % 2) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, a + 1, b + 1, a, b + 1, b); }
    // How the land looks from far up: soft patches of each land's colours, plus the road as a thin line. Rows of the picture: main, second and third colour, road.
    const zT = (() => { const W = 1024, d = new Uint8Array(W * 16), q = new T.Color(), o = new T.Color(), row = [L => L.water && L.off < -8 ? L.water[0] : L.c[1], L => L.water && L.off < -8 ? L.water[1] : L.c[2], L => L.water && L.off < -8 ? L.c[2] : L.c[0], L => L.road]; for (let r = 0; r < 4; r++) for (let i = 0; i < W; i++) { const x = i / W * 34000 - 3000; let a = ZONES.findIndex(z => x < z.to); if (a < 0) a = 9; const near = a && x - ZONES[a].from < 340 ? [a - 1, a, sm(-340, 340, x - ZONES[a].from)] : a < 9 && ZONES[a].to - x < 340 ? [a, a + 1, sm(-340, 340, x - ZONES[a].to)] : [a, a, 0]; q.set(row[r](LANDS[near[0]])).lerp(o.set(row[r](LANDS[near[1]])), near[2]).convertLinearToSRGB(); d.set([q.r * 255, q.g * 255, q.b * 255, 255], (r * W + i) * 4); } const t = new T.DataTexture(d, W, 4); t.colorSpace = T.SRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
    const fU = { zT: { value: zT }, uLit: { value: new T.Color(1, 1, 1) }, uUp: { value: 0 }, uEdge: { value: 0 }, uCam: { value: 0 } };
    const UNDER = `uniform sampler2D zT;uniform vec3 uLit;uniform float uUp,uEdge,uCam;
      vec3 under(vec2 p){float a=sin(p.x*.0021+2.*sin(p.y*.0013)),b=sin(p.y*.0017+1.7*sin(p.x*.0011+1.)),c=sin(p.x*.0041+p.y*.0033+1.2*sin(p.y*.0024-p.x*.0019)),u=(p.x+130.*b+70.*c+3000.)/34000.;
        vec3 q=mix(texture2D(zT,vec2(u,.125)).rgb,texture2D(zT,vec2(u,.375)).rgb,smoothstep(-1.1,1.1,a*.6+b*.4+c*.25));q=mix(q,texture2D(zT,vec2(u,.625)).rgb,.5*smoothstep(.1,1.1,b*c+a*.35));
        float w=fwidth(p.y)+.01;q=mix(q,texture2D(zT,vec2((p.x+3000.)/34000.,.875)).rgb,min(1.,36./w)*(1.-smoothstep(18.,18.+w,abs(p.y))));return q*uLit;}
      float soft(vec2 p){float d=p.x-uCam;return max(uUp,uEdge*max(smoothstep(900.,1500.,abs(p.y)),max(smoothstep(1700.,2600.,d),smoothstep(-150.,-400.,d))));}
`;
    const blend = s => s.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,under(wp.xz),soft(wp.xz));\n#include <colorspace_fragment>');
    const land = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), wU = Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { t: { value: 0 }, sun: LOOK.uSunC }, fU);
    land.onBeforeCompile = function (s) { T.Material.prototype.onBeforeCompile.call(this, s); Object.assign(s.uniforms, fU); s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 wp;\n' + UNDER + blend(s.fragmentShader); };
    const sea = new T.ShaderMaterial({ fog: true, uniforms: wU, vertexShader: 'attribute float dep;attribute vec3 c0;attribute vec3 c1;varying float d;varying vec3 a,b,w;\n#include <fog_pars_vertex>\nvoid main(){d=dep;a=c0;b=c1;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: UNDER + 'uniform float t;uniform vec3 sun;varying float d;varying vec3 a,b,w;\n#include <fog_pars_fragment>\nfloat wv(vec2 p){return sin(p.x*.11+t*.9+sin(p.y*.07+t*.5)*1.6)*sin(p.y*.13-t*.7+sin(p.x*.05)*1.4);}\nvoid main(){float s=smoothstep(-11.,-2.2,d);float v=wv(w.xz),v2=wv(w.zx*2.3+7.);vec3 c=mix(a,b,s*.85+.12*v);c+=sun*smoothstep(.62,.95,v*v2*1.6+.25*v)*.35;float f=smoothstep(-4.6+v2*.9+sin(t*1.1+w.x*.02)*.7,-2.6,d);c=clamp(mix(c,vec3(1.),f*.8),0.,1.);gl_FragColor=vec4(mix(c,under(w.xz),soft(w.xz)),1.);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
    const rtex = (() => { // kerb, tarmac, kerb across; 24 m along
      const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 2600; i++) { const v = 195 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * 512, Math.random() * 256, 3, 3); }
      g.fillStyle = 'rgba(0,0,0,.10)'; for (const x of [120, 196, 300, 376]) g.fillRect(x, 0, 18, 256); g.fillStyle = '#fff'; g.fillRect(44, 0, 6, 256); g.fillRect(462, 0, 6, 256); for (const x of [171, 337]) g.fillRect(x, 20, 6, 110);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#f0323c'; g.fillRect(0, i * 64, 30, 64); g.fillRect(482, i * 64, 30, 64); } const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
    })(), roadM = new T.MeshLambertMaterial({ map: rtex, vertexColors: true }), RW = LANE + 4;
    const strips = Array.from({ length: N }, () => {
      const g = new T.BufferGeometry(), n = (NX + 1) * NZ; for (const k of ['position', 'color']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new T.Mesh(g, land); m.receiveShadow = true; scene.add(m);
      const w = new T.BufferGeometry(); for (const k of ['position', 'c0', 'c1']) w.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3)); w.setAttribute('dep', new T.BufferAttribute(new Float32Array(n), 1)); w.setIndex(idx); const s = new T.Mesh(w, sea); scene.add(s);
      const r = new T.BufferGeometry(), RN = 10, p = [], u = [], ix = []; for (let i = 0; i <= RN; i++) for (const [z, uu] of [[-RW, 0], [-RW + 2, 30 / 512], [-RW + 2, 30 / 512], [RW - 2, 482 / 512], [RW - 2, 482 / 512], [RW, 1]]) { p.push(i / RN * LEN, 0, z); u.push(uu, i / RN * LEN / 25); } for (let i = 0; i < RN; i++) for (const k of [0, 2, 4]) { const a = i * 6 + k; ix.push(a, a + 1, a + 6, a + 6, a + 1, a + 7); }
      r.setAttribute('position', new T.Float32BufferAttribute(p, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); r.setAttribute('color', new T.BufferAttribute(new Float32Array(p.length).fill(1), 3)); r.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); r.setIndex(ix); r.boundingSphere = new T.Sphere(new T.Vector3(LEN / 2, 0, 0), LEN); const rd = new T.Mesh(r, roadM); rd.receiveShadow = true; rd.position.y = .03; scene.add(rd);
      return { k: null, m, s, rd };
    });
    const col = new T.Color();
    function fill(q, k) {
      q.k = k; const x0 = k * LEN, P = q.m.geometry.attributes, S = q.s.geometry.attributes; let wet = false, v = 0;
      for (let i = 0; i <= NX; i++) { const gi = k * NX + i, bx = x0 + i / NX * LEN, [a, b, t] = at(bx > Z[9].from + GOLD ? Z[9].from + (bx - Z[9].from) % GOLD : bx), A = LANDS[a].W || LANDS[b].W, B = LANDS[b].W || A;
        for (let j = 0; j < NZ; j++, v++) { const z0 = COLS[j], az = Math.abs(z0), J = az > 50 ? 1 : 0, w = az * .075, x = bx + (hash(gi, j) - .5) * J * 16, z = z0 + (hash(j, gi + 9) - .5) * J * w, h = height(x, z); P.position.setXYZ(v, x, h, z); shade(x, z, h, col); P.color.setXYZ(v, col.r, col.g, col.b); S.position.setXYZ(v, x, WATER, z); S.dep.setX(v, A ? h : 0); if (A) { if (h < WATER) wet = true; S.c0.setXYZ(v, mix(A[0].r, B[0].r, t), mix(A[0].g, B[0].g, t), mix(A[0].b, B[0].b, t)); S.c1.setXYZ(v, mix(A[1].r, B[1].r, t), mix(A[1].g, B[1].g, t), mix(A[1].b, B[1].b, t)); } } }
      for (const n of ['position', 'color']) P[n].needsUpdate = true; for (const n of ['position', 'dep', 'c0', 'c1']) S[n].needsUpdate = true; const sp = new T.Sphere(new T.Vector3(x0 + LEN / 2, 60, 0), 1680); q.m.geometry.boundingSphere = sp; q.s.geometry.boundingSphere = sp; q.wet = wet;
      q.rd.position.x = x0; const c = q.rd.geometry.attributes.color; for (let i = 0; i <= 10; i++) { const X = x0 + i / 10 * LEN, [a, b, t] = at(X); col.copy(LANDS[a].R).lerp(LANDS[b].R, t).multiplyScalar(1.15); for (const n of [2, 3]) c.setXYZ(i * 6 + n, col.r, col.g, col.b); } c.needsUpdate = true;
    }
    function follow(x, all) { // keep strips around the camera, a couple per frame at most
      const k0 = Math.floor((x - 420) / LEN); let n = all ? 99 : 2; for (let k = k0; k < k0 + N && n; k++) if (!strips.some(q => q.k === k)) { const q = strips.find(q => q.k === null || q.k < k0 || q.k >= k0 + N); fill(q, k); n--; }
    }
    // far underlay, seen from high up and beyond the strips
    // It is one plane that follows the camera: land colours melt into each other along wavy borders and it dissolves into the sky before it ends.
    const far = new T.Mesh(new T.PlaneGeometry(24000, 24000).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), fU),
      vertexShader: 'varying vec3 wp;\n#include <fog_pars_vertex>\nvoid main(){vec4 q=modelMatrix*vec4(position,1.);wp=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'varying vec3 wp;\n' + UNDER + '\n#include <fog_pars_fragment>\nvoid main(){gl_FragColor=vec4(under(wp.xz),1.-smoothstep(6000.,10300.,distance(cameraPosition,wp)));\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' })); far.position.y = -26; far.frustumCulled = false; far.renderOrder = -5; scene.add(far);

    // ---------- scenery
    let rnd = rng(77); const chunks = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3(), tint = new T.Color(), leafM = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), END = ZONES[9].from + GOLD, cache = {};
    function inst(parts, list, o) { for (const p of parts) { const m = new T.InstancedMesh(p.g, p.mat, list.length); list.forEach((l, i) => { m.setMatrixAt(i, M4.compose(p3.set(l.x, l.y || 0, l.z), Q.setFromAxisAngle(UP, l.r), s3.set(l.s, l.s * (l.t || 1), l.s))); if (o.vary) m.setColorAt(i, tint.setScalar(.84 + hash(i, l.x) * .3)); }); m.receiveShadow = !LOW && !o.small; m.castShadow = !!o.sh; m.computeBoundingSphere(); m.userData = { loop: o.loop || 0, far: o.far || 2600 }; m.visible = false; scene.add(m); chunks.push(m); } }
    const made = (k, a, b) => cache[k + a + b] || (cache[k + a + b] = [{ g: MAKE[k](a, b), mat: leafM }]);
    let signs = [], blobs = []; const clearOf = (x, z, r) => !flats.some(f => Math.hypot(x - f.x, z) < f.r * 1.25 + r);
    // A land is built a slice at a time (a few milliseconds per frame) so driving into it never stutters.
    let until = Infinity; const late = () => performance.now() > until;
    function* build(z) {
      rnd = rng(77 + z.i * 31); signs = []; blobs = [];
      const a = Math.max(z.from, -700), b = Math.min(z.to, END), L = SCENE[z.kind], tot = L.reduce((s, l) => s + l[3], 0), town = z.kind === 'tower' || z.kind === 'city', land = LANDS[z.i], by = {}, loop = z.i === 9 ? GOLD : 0, dry = h => !land.water || h > -.6;
      const put = (id, parts, x, zz, s, r, far, t) => { const y = height(x, zz); if (!dry(y) || x > b - 5) return; const lv = far && Math.abs(zz) > 210 ? 1 : 0; (by[id + lv] = by[id + lv] || { parts: lv ? far : parts, l: [] }).l.push({ x, y: y - .25 * s, z: zz, r, s, t }); if (Math.abs(zz) < 190) blobs.push([x, y, zz, s * 4.2, loop]); };
      const model = (k, x, zz, h, r) => { const far = ASSETS.bake(k, { h: 10, lod: 9 }), near = LOW ? ASSETS.bake(k, { h: 10, lod: 17 }) : ASSETS.bake(k, { h: 10 }); if (clearOf(x, zz, h * .4)) put(k, near, x, zz, h / 10, r, far); };
      const pick = l => { let r = rnd() * l.reduce((s, q) => s + q[q.length - 1], 0); for (const q of l) { r -= q[q.length - 1]; if (r <= 0) return q; } return l[0]; };
      if (town) { // blocks of buildings in rows along the road, taller further back
        const tall = L.filter(l => l[1] >= 60), low = L.filter(l => l[1] < 60); for (let row = 0; row < (LOW ? 4 : 6); row++) for (const s of [-1, 1]) for (let x = a + rnd() * 20; x < b; ) { if (late()) yield; const q = pick(row < 2 && low.length ? low : tall.length ? tall : L), h = q[1] + rnd() * (q[2] - q[1]), w = Math.max(30, h * .42) + 10 + rnd() * 26; if (rnd() < .86) { const X = x + w / 2, zz = s * (74 + row * 62 + h * .14 + rnd() * 10); model(q[0], X, zz, h, s < 0 ? 0 : Math.PI); if (z.kind === 'city' && row < 3) signs.push([X + (rnd() - .5) * h * .2, h * (.45 + rnd() * .2), zz - s * h * .24, h * .035 + .8, h * (.3 + rnd() * .3)]); } x += w * (LOW ? 1.25 : 1); }
      } else { const gap = LOW ? 46 : 32; for (let x = a; x < b; x += gap * (.4 + rnd() * 1.2)) { if (late()) yield; const q = pick(L), h = q[1] + rnd() * (q[2] - q[1]); model(q[0], x, (rnd() < .5 ? -1 : 1) * (52 + h * .35 + Math.pow(rnd(), 1.7) * 430), h, /house/.test(q[0]) ? (rnd() < .5 ? 0 : Math.PI) : rnd() * 6.28); } }
      const P = PLANTS[z.i]; if (P.grove.length) for (let x = a; x < b; x += (LOW ? 84 : 60) * (.5 + rnd())) { if (late()) yield; // trees grow in groves
        const s = rnd() < .5 ? -1 : 1, d = 66 + Math.pow(rnd(), 1.4) * 520, q = pick(P.grove), n = 3 + Math.floor(rnd() * 6), R = 12 + n * 4.5; for (let i = 0; i < n; i++) { const A = rnd() * 6.28, e = Math.sqrt(rnd()) * R, h = q[3] + rnd() * (q[4] - q[3]), X = x + Math.cos(A) * e, Y = s * Math.max(50 + h * .3, d + Math.sin(A) * e); if (clearOf(X, Y, 6)) put(q[0] + q[1], made(q[0], q[1], q[2]), X, Y, h / 10, rnd() * 6.28, null, .85 + rnd() * .35); } }
      for (const k in by) { if (late()) yield; const { parts, l } = by[k], n = Math.ceil((b - a) / 900), w = (b - a) / n; for (let i = 0; i < n; i++) { const c = l.filter(q => q.x >= a + i * w && q.x < a + (i + 1) * w); if (c.length) inst(parts, c, { loop, vary: true }); } }
      // ground cover close to the road
      const cov = {}, cn = Math.ceil((b - a) / 300), cw = (b - a) / cn; for (let i = 0; i < (b - a) / (LOW ? 9 : 5); i++) { if (i % 64 === 0 && late()) yield; const q = pick(P.cover), x = a + rnd() * (b - a), zz = (rnd() < .5 ? -1 : 1) * (LANE + 8 + Math.pow(rnd(), 1.5) * 105), y = height(x, zz); if (!dry(y) || !clearOf(x, zz, 2)) continue; const h = q[3] + rnd() * (q[4] - q[3]), id = q[0] + q[1] + '|' + Math.min(cn - 1, Math.floor((x - a) / cw)); (cov[id] = cov[id] || { q, l: [] }).l.push({ x, y: y - .1, z: zz, r: rnd() * 6.28, s: h / 10 }); }
      for (const k in cov) { if (late()) yield; inst(made(cov[k].q[0], cov[k].q[1], cov[k].q[2]), cov[k].l, { loop, vary: true, small: 1, far: LOW ? 380 : 800 }); }
    if (signs.length) { // neon signs in the city: plain bright boxes, no lights needed
      const n = 4, w = signs.length / n, NC = ['#ff3fa4', '#31e3ff', '#ffd21f', '#8dff3a', '#b06bff', '#ff6a3a']; for (let k = 0; k < n; k++) { const l = signs.sort((a, b) => a[0] - b[0]).slice(Math.floor(k * w), Math.floor((k + 1) * w)); if (!l.length) continue; const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffffff' }), l.length); l.forEach(([x, y, z, a, h], i) => { m.setMatrixAt(i, M4.compose(p3.set(x, y, z), Q.identity(), s3.set(a, h, a * .7))); m.setColorAt(i, tint.set(NC[Math.floor(hash(i, x) * NC.length)])); }); m.computeBoundingSphere(); m.userData = { loop: 0, far: 2600 }; scene.add(m); chunks.push(m); }
    }
    { // soft contact shadows ground everything
      const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = new T.MeshBasicMaterial({ map: MODELS.glowTex, color: '#0b1530', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), by = {}; for (const b of blobs) (by[Math.floor(b[0] / 900)] = by[Math.floor(b[0] / 900)] || []).push(b);
      for (const k in by) { const l = by[k], q = new T.InstancedMesh(g, m, l.length), e = 1, n = new T.Vector3(); l.forEach(([x, y, z, r], i) => { const hx = height(x + e, z) - height(x - e, z), hz = height(x, z + e) - height(x, z - e); n.set(-hx, 2 * e, -hz).normalize(); q.setMatrixAt(i, M4.compose(p3.set(x, y + .5, z), Q.setFromUnitVectors(UP, n), s3.set(r, 1, r))); }); q.computeBoundingSphere(); q.userData = { loop: l[0][4], far: 900 }; q.renderOrder = 1; scene.add(q); chunks.push(q); }
    }
    }
    // The first lands are ready at once. The rest are built one at a time while you are in the garage, or just before you get there.
    const todo = ZONES.slice(), all = g => { until = Infinity; for (const _ of g); }; all(build(todo.shift())); all(build(todo.shift())); let job = null;
    function more(x) { // build the nearest unbuilt land a slice per frame; if it is about to come into view, finish it now
      if (!job) { if (!todo.length) return; const k = todo.findIndex(z => z.from < x + 5200 && z.to > x - 600); const z = todo.splice(k < 0 ? 0 : k, 1)[0]; job = build(z); job.z = z; }
      until = job.z.from < x + 1800 ? Infinity : performance.now() + (LOW ? 3 : 5); if (job.next().done) job = null;
    }
    // lamps and marker posts along the road, repeating for ever
    rnd = rng(901);
    { const A = [], B = [], loop = 12000; for (let x = 40; x < loop + 40; x += 25) for (const s of [-1, 1]) (Math.round((x - 40) / 25) % 4 ? B : A).push({ x, z: s * (RW + 1.6), r: s > 0 ? 0 : Math.PI, s: 1 }); const lm = new T.MeshLambertMaterial({ vertexColors: true }), ga = [{ g: MAKE.lamp(), mat: lm }], gb = [{ g: MAKE.post(), mat: lm }]; for (let i = 0; i < A.length; i += 48) inst(ga, A.slice(i, i + 48), { loop, far: LOW ? 650 : 1100 }); for (let i = 0; i < B.length; i += 72) inst(gb, B.slice(i, i + 72), { loop, far: LOW ? 380 : 600, small: 1 }); }
    // clouds
    const cloudM = new T.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, emissive: '#c4d8f0', emissiveIntensity: .62 }); { const g = [{ g: MAKE.cloud(), mat: cloudM }], loop = 12000, n = LOW ? 48 : 70, l = []; for (let i = 0; i < n; i++) { const d = 170 + Math.pow(rnd(), .8) * 1500; l.push({ x: -600 + i * loop / n, y: 170 + rnd() * 330 + d * .08, z: (rnd() < .5 ? -1 : 1) * d, r: rnd() * .8 - .4, s: 4 + rnd() * 7 + d * .004, t: .7 + rnd() * .3 }); } for (let i = 0; i < n; i += 14) inst(g, l.slice(i, i + 14), { loop, far: 3600 }); }
    // a gate at the start of every land
    ZONES.slice(1).forEach(z => {
      const L = LANDS[z.i], g = new T.Group(), A = '#1b1f3a', add = (ge, m, x, y, w) => { const o = new T.Mesh(ge, m); o.position.set(x, y, w); o.castShadow = true; g.add(o); return o; }, H = 44, w = RW + 6;
      for (const s of [-1, 1]) { add(new T.CylinderGeometry(2.1, 3, H, 10), mat(L.c[2], { roughness: .5 }), 0, H / 2, s * w); for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(2.75, 2.9, 1.6, 10), mat('#ffffff', { roughness: .5 }), 0, 5 + i * 11, s * w); add(new T.SphereGeometry(3.4, 16, 10), glow(L.c[4]), 0, H + 3.4, s * w); add(new T.CylinderGeometry(4.4, 5, 2.2, 10), mat(A), 0, 1, s * w); }
      add(new T.BoxGeometry(2.4, 12, w * 2 + 5), mat(A, { roughness: .6 }), 0, H - 4, 0); add(new T.BoxGeometry(2.7, 1.2, w * 2 + 6), mat(L.c[0]), 0, H + 2.4, 0); add(new T.BoxGeometry(2.7, 1.2, w * 2 + 6), mat(L.c[0]), 0, H - 10.4, 0);
      const t = new T.Mesh(new T.PlaneGeometry(w * 2, 10), new T.MeshBasicMaterial({ map: label(L.name, { w: 1024, h: 256, size: 190 }), transparent: true })); t.rotation.y = -Math.PI / 2; t.position.set(-1.35, H - 4, 0); g.add(t); g.position.x = z.from; g.userData.far = 1800; scene.add(g); chunks.gates = (chunks.gates || []).concat(g);
    });
    function step(dt, cam, t, idle) {
      more(cam.position.x);
      const y = cam.position.y, near = y < 4300; far.position.x = cam.position.x; far.position.z = cam.position.z; fU.uCam.value = cam.position.x; fU.uEdge.value = sm(150, 800, y); fU.uUp.value = sm(1300, 3900, y);
      { const h = lights.hemi, u = lights.sun, k = Math.max(0, u.position.clone().sub(u.target.position).normalize().y) * u.intensity; fU.uLit.value.setRGB((h.color.r * h.intensity + u.color.r * k) / Math.PI * 1.05, (h.color.g * h.intensity + u.color.g * k) / Math.PI * 1.01, (h.color.b * h.intensity + u.color.b * k) / Math.PI * .95); }
      wU.t.value = t; for (const q of strips) { q.m.visible = q.rd.visible = near; q.s.visible = near && q.wet; } if (near) follow(cam.position.x, strips[0].k === null || !strips.some(q => q.k !== null && Math.abs(q.k * LEN - cam.position.x) < 900));
      for (const m of chunks) { const b = m.boundingSphere, u = m.userData, L = u.loop; if (L) m.position.x = Math.max(0, Math.round((cam.position.x + 700 - b.center.x) / L)) * L; const d = Math.abs(b.center.x + m.position.x - cam.position.x); m.visible = d - b.radius < (LOW && u.far > 2000 ? 1400 : u.far) + (u.far > 2000 ? Math.min(2600, cam.position.y * 1.6) : 0) && (u.far > 1200 || y < 700) && y < 4800; }
      for (const g of chunks.gates) g.visible = Math.abs(g.position.x - cam.position.x) < 1800;
    }
    return { step, cloudM, height, LANDS };
  }
  window.LAND = { create, height, LANDS };
})();
