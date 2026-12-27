// Sky, ground, scenery, ramp, coins, particles.
(function () {
  const T = THREE, { mat, glow, geo, label } = MODELS, C = CORE;
  const ZONES = [
    { to: 510, ground: '#6ccb4b', side: '#57b43a', top: '#2f9bf0', low: '#c9efff', fog: '#c9efff', light: '#fff4dc', glow: '#fff2c0', kind: 'tree', w: { k: 0, c: '#fffbe0', n: .7, s: .5, v: [1.5, .4, .5], sway: 3 } },
    { to: 1230, ground: '#ffe08a', side: '#37c3e8', top: '#19a7ea', low: '#d6f6ff', fog: '#d0f3ff', light: '#fff6de', glow: '#fff6d8', kind: 'palm', w: { k: 4, c: '#ffffff', n: .5, s: .5, v: [3, .6, 1], sway: 2 } },
    { to: 2900, ground: '#8bd24a', side: '#6fbf35', top: '#3aa0f2', low: '#fff0c2', fog: '#f6f0cd', light: '#fff0c8', glow: '#ffe9a0', kind: 'shroom', w: { k: 0, c: '#eaff9a', n: .8, s: .8, v: [.4, 1.2, 0], sway: 4 } },
    { to: 5600, ground: '#b9c3cf', side: '#9fb0c0', top: '#4a6484', low: '#b4c4d4', fog: '#a9bacb', light: '#e4ecf6', glow: '#8fa6bd', kind: 'tower', w: { k: 1, c: '#d8e8f8', n: 1, s: 1.5, v: [-6, -62, 3], sway: 0 }, dim: .72, storm: 1 },
    { to: 8800, ground: '#2f9d58', side: '#1f7f45', top: '#16a39a', low: '#d9f7b5', fog: '#c4eeb4', light: '#fff3c0', glow: '#fff0a0', kind: 'jungle', w: { k: 2, c: '#8fe05a', n: .55, s: .9, v: [3, -4, 1.5], sway: 6 } },
    { to: 12700, ground: '#c98b5a', side: '#b27244', top: '#f2732e', low: '#ffe0a3', fog: '#ffd39a', light: '#ffd9a0', glow: '#ffb04a', kind: 'scrap', w: { k: 0, c: '#ff8a2e', n: .9, s: .5, v: [2, 7, 0], sway: 5 } },
    { to: 17200, ground: '#5a6db3', side: '#44549a', top: '#5b3fc4', low: '#ff9fb8', fog: '#eb9cc0', light: '#ffc9d6', glow: '#ff8fb0', kind: 'city', w: { k: 2, c: '#ffc2dc', n: .8, s: .8, v: [4, -3.4, 2], sway: 6 } },
    { to: 22400, ground: '#2aa79b', side: '#168578', top: '#0d4f8c', low: '#7ff0d8', fog: '#74dccb', light: '#d8fff4', glow: '#c8fff0', kind: 'coral', w: { k: 3, c: '#e6fffa', n: .7, s: 1, v: [0, 6, 0], sway: 3 } },
    { to: 28300, ground: '#c4c8d4', side: '#a5aaba', top: '#05081d', low: '#33407a', fog: '#2b366a', light: '#ffffff', glow: '#8ea2ff', kind: 'crater', w: { k: 4, c: '#ffffff', n: .8, s: .7, v: [-2, -2, 1], sway: 1 }, night: 1 },
    { to: 600000, ground: '#f0bd55', side: '#dd9f34', top: '#e8452f', low: '#ffe07a', fog: '#ffd27a', light: '#ffe3a1', glow: '#ffd24a', kind: 'gold', w: { k: 4, c: '#ffe98a', n: 1, s: .8, v: [1, -3, .5], sway: 3 } },
  ].map((z, i, a) => Object.assign(z, { from: i ? a[i - 1].to : -2500, i }));
  const zoneAt = x => ZONES.find(z => x < z.to) || ZONES[9];
  const LOW = matchMedia('(pointer: coarse)').matches; // phones get lighter scenery and soft blob shadows instead of a shadow map
  const LANE = 14, LAP = CORE.GIANTS[9].x + 2400;

  function rng(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  // scenery per zone: [model, min height, max height, share, yaw towards the road]
  const SCENE = {
    tree: [['tree1', 14, 24, 1], ['tree3', 12, 20, 5], ['pine2', 16, 26, 4], ['house2', 11, 14, 1], ['house3', 10, 13, 1], ['rock1', 3, 6, 1]],
    palm: [['palm1', 13, 20, 4], ['palm2', 16, 26, 4], ['rock3', 4, 8, 1], ['house2', 10, 13, 1]],
    shroom: [['shroom1', 10, 22, 4], ['shroom2', 14, 30, 4], ['house1', 18, 26, 1], ['tree3', 14, 22, 2], ['pine2', 18, 30, 2]],
    tower: [['bld1', 24, 32, 3], ['bld2', 30, 42, 3], ['bld3', 24, 32, 3], ['bld4', 34, 50, 2], ['sky2', 60, 90, 2], ['sky3', 80, 130, 1], ['tree1', 12, 16, 1]],
    jungle: [['tree1', 28, 48, 1], ['tree3', 24, 44, 5], ['palm1', 22, 36, 2], ['palm2', 26, 44, 2], ['shroom2', 10, 20, 1], ['rock2', 10, 24, 1]],
    scrap: [['drill', 26, 50, 3], ['barrel', 8, 16, 3], ['crate', 8, 18, 3], ['rock3', 8, 20, 3], ['cactus1', 14, 24, 2]],
    city: [['sky1', 90, 170, 3], ['sky2', 70, 120, 3], ['sky3', 90, 180, 3], ['sky4', 90, 200, 3], ['bld4', 40, 60, 2], ['bld2', 34, 48, 2]],
    coral: [['crystal1', 22, 60, 4], ['crystal2', 26, 80, 4], ['mineral', 16, 44, 4], ['rock2', 16, 40, 2]],
    crater: [['rock1', 6, 18, 3], ['rock2', 16, 46, 4], ['lander', 20, 34, 2], ['crystal2', 14, 30, 1]],
    gold: [['coins', 18, 60, 4], ['bars', 14, 40, 4], ['cactus1', 18, 34, 2], ['cactus2', 18, 34, 2], ['rock3', 12, 34, 2]],
  };

  // Thin high clouds: soft noise drawn once into a small repeating picture, so the sky only has to look it up.
  function wisps() {
    const N = 256, d = new Uint8Array(N * N * 4), r = rng(31), L = [4, 8, 16, 32, 64].map(n => Array.from({ length: n * n }, r)), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = .5; [4, 8, 16, 32, 64].forEach((n, i) => { const X = x / N * n, Y = y / N * n, x0 = Math.floor(X), y0 = Math.floor(Y), u = sm(X - x0), w = sm(Y - y0), q = L[i], g = (b, c) => q[(c % n) * n + b % n]; v += a * ((g(x0, y0) * (1 - u) + g(x0 + 1, y0) * u) * (1 - w) + (g(x0, y0 + 1) * (1 - u) + g(x0 + 1, y0 + 1) * u) * w); a *= .5; }); const k = (y * N + x) * 4; d[k] = d[k + 1] = d[k + 2] = Math.max(0, Math.min(255, (v - .22) * 460)); d[k + 3] = 255; }
    const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  function create(canvas) {
    const R = new T.WebGLRenderer({ canvas, antialias: !LOW || devicePixelRatio < 2.5, powerPreference: 'high-performance' });
    ASSETS.reflections(R); R.shadowMap.enabled = !LOW; R.shadowMap.type = LOW ? T.PCFShadowMap : T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.5, 11000);
    scene.fog = new T.Fog('#c9efff', 400, 3000);
    const hemi = new T.HemisphereLight('#ffffff', '#a9b58c', 1.75), sun = new T.DirectionalLight('#fff4dc', 2.5);
    sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12;
    scene.add(hemi, sun, sun.target);
    const skyU = { a: { value: new T.Color() }, b: { value: new T.Color() }, n: { value: 0 }, sc: { value: new T.Color('#fff2c0') }, sd: { value: new T.Vector3(.86, .2, -.42).normalize() }, sp: { value: 1 }, nb: { value: 0 }, fg: { value: new T.Color() }, cl: { value: 1 }, tm: { value: 0 }, ct: { value: wisps() } };
    const sky = new T.Mesh(new T.SphereGeometry(9000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;uniform vec3 a,b,sc,sd;uniform vec3 fg;uniform float n,sp,nb,cl,tm;uniform sampler2D ct;float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}void main(){float t=smoothstep(-.02,.5,p.y);vec3 c=mix(b,a,t);vec3 q=floor(p*170.);float s=step(.9965,h(q));vec3 f=fract(p*170.)-.5;if(nb>.001){vec3 w=p*3.1;float k=sin(w.x*2.3+sin(w.y*3.7+w.z*1.9))*sin(w.z*2.9+sin(w.x*2.1-w.y*1.3))+.5*sin(w.y*5.3+w.x*1.7);vec3 nc=.5+.5*cos(6.283*(vec3(.0,.33,.67)+k*.35+p.y*.4));c=mix(c,c*.45+nc*nc*.6,nb*smoothstep(-.4,1.,k));}if(cl>.01&&p.y>.03){vec2 u=p.xz/(p.y+.16)*.16;float w=texture2D(ct,u+vec2(tm*.0016,0.)).r*texture2D(ct,u*2.3+vec2(tm*.003,.37)).r;c=mix(c,vec3(1.),cl*smoothstep(.16,.62,w)*smoothstep(.03,.2,p.y)*.8);}c+=n*s*smoothstep(.5,.1,length(f))*step(.02,p.y);float d=max(0.,dot(normalize(p),sd));c=mix(mix(fg,sc,.55*pow(d,5.)),c,mix(1.,smoothstep(.0,.13,p.y),cl));c+=sp*sc*(smoothstep(.9986,.9992,d)*1.2+pow(d,220.)*.55+pow(d,24.)*.28+pow(d,5.)*.1);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    sky.renderOrder = -1; scene.add(sky);

    // land, road and scenery live in land.js
    const rnd = rng(77), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), land = LAND.create(scene, ZONES, SCENE, LANE, rng, label, mat, glow, { hemi, sun }), cloudM = land.cloudM;
    for (let x = 100; x <= 36000; x += x < 1000 ? 100 : x < 4000 ? 200 : 1000) {
      const m = new T.Mesh(new T.PlaneGeometry(24, 8), new T.MeshBasicMaterial({ map: label(x.toLocaleString('en-US') + ' m', { w: 512, h: 170, size: 150 }), transparent: true, opacity: .9, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); m.position.set(x + 7, .12, 0); scene.add(m);
    }

    const giants = C.GIANTS.map(d => { const g = MODELS.giant(d); scene.add(g.root); return g; });

    // ramp
    let rampG = null, pads = [], crowd = null; const banner = label('SPACE BUFFLUNGA', { w: 1024, h: 220, size: 122, fg: '#ffd21f' });
    // light pillar that marks the next giant from far away
    const pil = (() => { const g = new T.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, .5, 0), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) > .5 ? 0 : 1; c.push(v, v, v); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#ffd86a', vertexColors: true, transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; })(); let goalQ = null; const goal = q => { goalQ = q || null; };
    function setRamp(r) {
      if (rampG) { scene.remove(rampG); rampG.traverse(m => { if (m.geometry && !Object.values(geo).includes(m.geometry)) m.geometry.dispose(); }); }
      rampG = new T.Group(); scene.add(rampG); const W = 13, P = r.pts;
      const strip = (z0, z1, up, color, thick) => {
        const pos = [], idx = []; P.forEach((p, i) => { const nx = -Math.sin(p.th), ny = Math.cos(p.th); for (const [z, h] of [[z0, up], [z1, up], [z1, up - thick], [z0, up - thick]]) pos.push(p.x + nx * h, p.y + ny * h, z); if (i) { const a = (i - 1) * 4, b = i * 4; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; idx.push(a + k, a + j, b + k, a + j, b + j, b + k); } } });
        const n = (P.length - 1) * 4; idx.push(n, n + 1, n + 2, n, n + 2, n + 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
        const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); const m = new T.Mesh(f, mat(color, { side: T.DoubleSide, roughness: .5 })); m.castShadow = m.receiveShadow = true; rampG.add(m);
      };
      strip(-W, W, 0, '#ff6a13', 1.6); strip(-W - 1, -W, 1.8, '#ffb01f', 4); strip(W, W + 1, 1.8, '#ffb01f', 4); strip(-.4, .4, .04, '#ffffff', .06); strip(-6.7, -6.4, .04, '#ffc79e', .06); strip(6.4, 6.7, .04, '#ffc79e', .06);
      // timing stripes near the lip
      const leg = mat('#f4f6fa'), step = Math.max(8, r.H / 9); let next = P[0].x + 2;
      for (const p of P) if (p.x >= next && p.y > 4 && p.x < -1) { next += step; for (const z of [-W, W]) { const m = new T.Mesh(geo.cyl, leg); m.scale.set(1.3, p.y, 1.3); m.position.set(p.x, p.y / 2 - .6, z); m.castShadow = true; rampG.add(m); } for (let y = 24; y < p.y - 12; y += 42) { const m = new T.Mesh(geo.box, leg); m.scale.set(1.1, 1.1, W * 2); m.position.set(p.x, y, 0); rampG.add(m); } }
      for (const s of [-1]) { const f = new T.Mesh(geo.cyl, leg); f.scale.set(.18, 9, .18); f.position.set(P[0].x + 1, r.H + 4.5, s * (W + .3)); rampG.add(f); const q = new T.Mesh(geo.box, mat(s > 0 ? '#22b8e6' : '#ffd21f')); q.scale.set(3.4, 2, .1); q.position.set(P[0].x - .8, r.H + 8, s * (W + .3)); rampG.add(q); }
      // chevrons on the deck, cross braces, grandstands with a crowd, start house and launch arch
      { const V = new T.Shape(); [[-1.6, -3.4], [.2, -3.4], [2.4, 0], [.2, 3.4], [-1.6, 3.4], [.6, 0]].forEach((p, i) => V[i ? 'lineTo' : 'moveTo'](...p)); const l = []; for (let s = 16; s < r.L - 10; s += 24) l.push(C.rampAt(r, s)); const m = new T.InstancedMesh(new T.ShapeGeometry(V).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#ffa04f', side: T.DoubleSide }), l.length), zx = new T.Vector3(0, 0, 1), q = new T.Quaternion(), o = new T.Vector3(1.8, 1, 1.5); l.forEach((p, i) => m.setMatrixAt(i, M4.compose(new T.Vector3(p.x - Math.sin(p.th) * .07, p.y + Math.cos(p.th) * .07, 0), q.setFromAxisAngle(zx, p.th), o))); m.frustumCulled = false; m.receiveShadow = true; rampG.add(m); }
      { let prev = null, nx = P[0].x + 2; const red = mat('#e8323c'), bar = (a, b, t) => { const d = new T.Vector3().subVectors(b, a), m = new T.Mesh(geo.box, red); m.scale.set(t, d.length(), t); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; rampG.add(m); }; for (const p of P) if (p.x >= nx && p.y > 4 && p.x < -1) { nx += step; if (prev) for (const z of [-W, W]) for (let y = 0; y < Math.min(p.y, prev.y) - 15; y += 66) { const t = Math.min(y + 66, Math.min(p.y, prev.y) - 4); bar(new T.Vector3(prev.x, y, z), new T.Vector3(p.x, t, z), .95); bar(new T.Vector3(p.x, y, z), new T.Vector3(prev.x, t, z), .95); } prev = p; } }
      { const low = P.reduce((a, p) => p.y < a.y ? p : a), seat = ['#2f6fe0', '#3b82f6'], l = [[], []], S = new T.Group(), rnd2 = rng(5); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const b = new T.Mesh(geo.box, mat(i % 2 ? seat[0] : seat[1])); b.scale.set(74, 1.6 + i * 1.7, 2.6); b.position.set(low.x - 4, b.scale.y / 2, s * (W + 7 + i * 2.6)); b.castShadow = b.receiveShadow = true; S.add(b); for (let k = 0; k < (LOW ? 20 : 34); k++) if (rnd2() < .88) l[k % 2].push([low.x - 40 + (k + .5) * 72 / (LOW ? 20 : 34) + rnd2() * .5, 1.6 + i * 1.7, s * (W + 7 + i * 2.6), s]); }
          for (let i = 0; i < 13; i++) { const roof = new T.Mesh(geo.box, mat(i % 2 ? '#ffffff' : '#ff4d6d')); roof.scale.set(6, .5, 17); roof.position.set(low.x - 40 + i * 6, 18.4 + (i % 2) * .12, s * (W + 14)); roof.rotation.x = s * .1; roof.castShadow = true; S.add(roof); } for (let i = 0; i < 13; i++) { const t = new T.Mesh(geo.box, mat(i % 2 ? '#ff6a13' : '#ffd21f')); t.scale.set(6, 1.6, .4); t.position.set(low.x - 40 + i * 6, 17, s * (W + 5.6)); S.add(t); } for (const x of [-40, -16, 8, 32]) { const t = new T.Mesh(geo.cyl, mat('#e8edf8')); t.scale.set(.35, 18, .35); t.position.set(low.x + x, 9, s * (W + 22)); S.add(t); } }
        rampG.add(S); const fg = MODELS.fan(), fm = new T.MeshLambertMaterial({ vertexColors: true }), CL = ['#ff4d7d', '#ffd21f', '#31c6ff', '#59e07a', '#ffffff', '#ff8a1f', '#b06bff'], cc = new T.Color(); r.crowd = l.map(a => { const m = new T.InstancedMesh(fg, fm, a.length); a.forEach(([x, y, z, s], i) => { m.setMatrixAt(i, M4.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), s > 0 ? Math.PI / 2 : -Math.PI / 2), new T.Vector3(1.25, 1.1 + rnd2() * .35, 1.25))); m.setColorAt(i, cc.set(CL[Math.floor(rnd2() * CL.length)])); }); m.frustumCulled = false; rampG.add(m); return m; }); crowd = r.crowd; }
      { const x = P[0].x + 31, A = new T.Group(); for (const z of [-1, 1]) { const m = new T.Mesh(geo.cyl, mat('#ffffff')); m.scale.set(.6, 17, .6); m.position.set(x, r.H + 8, z * (W + 1.8)); A.add(m); for (let i = 0; i < 4; i++) { const q = new T.Mesh(geo.cyl, mat('#ff6a13')); q.scale.set(.66, 1.5, .66); q.position.set(x, r.H + 2 + i * 4, z * (W + 1.8)); A.add(q); } } const b = new T.Mesh(geo.box, mat('#1b1f3a')); b.scale.set(1, 4.8, W * 2 + 6); b.position.set(x, r.H + 14.6, 0); A.add(b); for (const y of [12, 17.2]) { const q = new T.Mesh(geo.box, glow('#ffd21f')); q.scale.set(1.2, .45, W * 2 + 6.4); q.position.set(x, r.H + y, 0); A.add(q); } rampG.add(A); const t = new T.Mesh(new T.PlaneGeometry(W * 2 + 4, 4.2), new T.MeshBasicMaterial({ map: banner, transparent: true })); t.rotation.y = -Math.PI / 2; t.position.set(x - .7, r.H + 14.6, 0); rampG.add(t); }
      { const e = P[P.length - 1]; for (const z of [-1, 1]) { const m = new T.Mesh(geo.cyl, mat('#1b1f3a')); m.scale.set(2, e.y + 1, 2); m.position.set(e.x - 1, (e.y + 1) / 2, z * (W + 1.4)); rampG.add(m); for (let i = 0; i < 5; i++) { const f = new T.Mesh(geo.cyl, glow(i % 2 ? '#ffffff' : '#ffd21f')); f.scale.set(2.1, 1.4, 2.1); f.position.set(e.x - 1, e.y - i * 5 - 1, z * (W + 1.4)); rampG.add(f); } } }
      // light gates and wall markers: they stream past faster and faster
      const dots = []; for (let s = 6; s < r.L; s += 13) { const p = C.rampAt(r, s); for (const z of [-1, 1]) dots.push([p, z * (W + .35), s]); }
      const dm = new T.InstancedMesh(geo.box, new T.MeshBasicMaterial({ color: '#fff' }), dots.length), dc = new T.Color(), ds = new T.Vector3(5.5, .6, 1), dq = new T.Quaternion(), dp = new T.Vector3(), dz = new T.Vector3(0, 0, 1);
      dots.forEach(([p, z, s], i) => { dm.setMatrixAt(i, M4.compose(dp.set(p.x - Math.sin(p.th) * 2.1, p.y + Math.cos(p.th) * 2.1, z), dq.setFromAxisAngle(dz, p.th), ds)); dm.setColorAt(i, dc.set(Math.round(s / 13) % 2 ? '#ffffff' : '#e8262d')); }); dm.frustumCulled = false; rampG.add(dm);
      r.gates = []; const ng = 5 + Math.round(r.L / 270); for (let i = 0; i < ng; i++) { const s = r.L * (.2 + .76 * i / (ng - 1)), p = C.rampAt(r, s), g = new T.Group(), gc = glow(i === ng - 1 ? '#ffd21f' : i % 2 ? '#31e3ff' : '#ff4d7d'); for (const z of [-1, 1]) { const m = new T.Mesh(geo.box, gc); m.scale.set(1.3, 17, 1.3); m.position.set(0, 8.5, z * (W + 1.5)); g.add(m); } const t = new T.Mesh(geo.box, gc); t.scale.set(1.3, 1.5, W * 2 + 4.3); t.position.y = 17; g.add(t); g.position.set(p.x, p.y, 0); g.rotation.z = p.th; rampG.add(g); r.gates.push({ s, hit: false }); }
      pads = []; const lanes = [-8, 0, 8]; for (let i = 0; i < 3; i++) {
        const s = r.L * (.36 + i * .2), p = C.rampAt(r, s), z = lanes[Math.floor(Math.random() * 3)], g = new T.Group();
        const base = new T.Mesh(geo.box, glow('#19d3ff')); base.scale.set(7, .12, 4.4); g.add(base); for (let k = 0; k < 3; k++) for (const t of [-1, 1]) { const c = new T.Mesh(geo.box, glow('#ffffff')); c.scale.set(.6, .14, 2.2); c.rotation.y = t * .7; c.position.set(-2 + k * 2, .03, t * .75); g.add(c); }
        g.position.set(p.x - Math.sin(p.th) * .12, p.y + Math.cos(p.th) * .12, z); g.rotation.z = p.th; rampG.add(g); pads.push({ s, z, used: false, g });
      }
      MODELS.compact(rampG, true); return pads;
    }

    // coins
    const NC = 420, coinG = MODELS.coinGeo(1.5);
    const coinM = new T.InstancedMesh(coinG, new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .3, emissive: '#c27a00', emissiveIntensity: .5, envMap: ASSETS.env, envMapIntensity: .8 }), NC); coinM.frustumCulled = false; scene.add(coinM); const coins = [];
    // particles: chunky debris + soft puffs
    const mk = (g, m, n) => { const k = new T.InstancedMesh(g, m, n); k.frustumCulled = false; const z = new T.Matrix4().makeScale(0, 0, 0), w = new T.Color('#fff'); for (let i = 0; i < n; i++) { k.setMatrixAt(i, z); k.setColorAt(i, w); } scene.add(k); return { m: k, p: Array.from({ length: n }, () => ({ t: 0 })), i: 0 }; };
    const deb = mk(geo.box, new T.MeshLambertMaterial({ color: '#fff' }), 420), puf = mk(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ color: '#fff', map: MODELS.glowTex, transparent: true, opacity: .7, depthWrite: false }), 260), col = new T.Color();
    function emit(pool, o) { const i = pool.i = (pool.i + 1) % pool.p.length; Object.assign(pool.p[i], { t: o.life, life: o.life, x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s, g: o.g || 0, r: Math.random() * 6, grow: o.grow || 0 }); pool.m.setColorAt(i, col.set(o.c)); pool.m.instanceColor.needsUpdate = true; }
    const rr = (a, b) => a + Math.random() * (b - a);
    const fx = {
      burst(x, y, z, c, n, vx, sc) { for (let i = 0; i < n; i++) emit(deb, { x: x + rr(-1.5, 1.5), y: y + rr(0, 2.5), z: z + rr(-1.5, 1.5), vx: vx * rr(.3, 1.1) + rr(-9, 9), vy: rr(4, 20), vz: rr(-16, 16), g: 26, s: rr(.25, .9) * (sc || 1), life: rr(.8, 1.8), c: Array.isArray(c) ? c[i % c.length] : c }); },
      puff(x, y, z, c, n, s, v) { for (let i = 0; i < n; i++) emit(puf, { x, y, z, vx: rr(-1, 1) * (v || 4), vy: rr(0, 1) * (v || 4), vz: rr(-1, 1) * (v || 4), s: s * rr(.6, 1.2), grow: s * 1.2, life: rr(.35, .8), c }); },
      confetti(x, y, z, vx) { fx.burst(x, y, z, ['#ff6a13', '#ffd21f', '#22b8e6', '#ff4d7d', '#59e07a', '#ffffff'], 60, vx || 0, .8); },
    };
    const pos = new T.Vector3(), scl = new T.Vector3();
    function stepPool(k, dt, spin) { k.p.forEach((p, i) => { if (p.t <= 0 && !p.on) return; p.t -= dt; p.on = p.t > 0; const f = Math.max(0, p.t / p.life); p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .2 && p.g) { p.y = .2; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } p.r += dt * 8; E.set(spin ? p.r : 0, spin ? p.r * .7 : 0, 0); const s = p.on ? (spin ? p.s * Math.min(1, f * 3) : (p.s + p.grow * (1 - f)) * Math.min(1, f * 1.6)) : 0; M4.compose(pos.set(p.x, p.y, p.z), spin ? Q.setFromEuler(E) : Q.copy(cam.quaternion), scl.set(s, s, s)); k.m.setMatrixAt(i, M4); }); k.m.instanceMatrix.needsUpdate = true; }

    // wind streaks around the car
    const NS = 130, stM = new T.InstancedMesh(geo.box, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false }), NS); stM.frustumCulled = false; scene.add(stM); const st = Array.from({ length: NS }, () => ({ a: 0, b: 0, t: -1 })), sv = new T.Vector3(), sx = new T.Vector3(1, 0, 0), sd = new T.Vector3(), sn = new T.Vector3();
    function streaks(dt, p, vx, vy, pow) {
      stM.material.opacity += (pow * .55 - stM.material.opacity) * Math.min(1, 6 * dt); stM.visible = stM.material.opacity > .01; if (!stM.visible) return; const v0 = Math.hypot(vx, vy) || 1, v = Math.min(1100, v0); sd.set(vx / v0, vy / v0, 0); sn.set(-sd.y, sd.x, 0); Q.setFromUnitVectors(sx, sd); const len = 3 + v * .09;
      st.forEach((q, i) => { q.t -= v * dt; if (q.t < -34) { q.t = 40 + Math.random() * 130; q.a = Math.random() * 6.28; q.b = 8 + Math.random() * 20; } const c = Math.cos(q.a) * q.b, s = Math.sin(q.a) * q.b; M4.compose(sv.set(p.x + sd.x * q.t + sn.x * c, Math.max(.4, p.y + 3 + sd.y * q.t + sn.y * c), p.z + s), Q, scl.set(len, .07, .07)); stM.setMatrixAt(i, M4); }); stM.instanceMatrix.needsUpdate = true;
    }
    const blob = new T.Mesh(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .3, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .09; scene.add(blob);

    // ---------- weather: one cloud of points wrapped around the camera
    let space = 0, target = ZONES[0].w, now0 = ZONES[0].w, fade = 0, bolt = 0, nextBolt = 5; const NW = LOW ? 700 : 1500;
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: NW * 3 }, Math.random), 3)); wg.setAttribute('seed', new T.Float32BufferAttribute(Array.from({ length: NW }, Math.random), 1));
    const wU = { drift: { value: new T.Vector3() }, cam: { value: new T.Vector3() }, t: { value: 0 }, sway: { value: 1 }, size: { value: 1 }, px: { value: 1 }, n: { value: 1 }, kind: { value: 0 }, col: { value: new T.Color() }, al: { value: 0 } };
    const weather = new T.Points(wg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: wU,
      vertexShader: 'attribute float seed;uniform vec3 drift,cam;uniform float t,sway,size,px,n;varying float s;varying float o;void main(){s=seed;vec3 q=position*120.+drift*(.6+seed*.8)+vec3(sin(t*.7+seed*40.),cos(t*.9+seed*70.),sin(t*.5+seed*90.))*sway;q=cam+mod(q-cam+60.,120.)-60.;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;float d=-m.z;o=step(seed,n)*smoothstep(60.,38.,d)*smoothstep(1.,6.,d);gl_PointSize=clamp(size*px*(.6+seed)*420./max(d,1.),1.5,120.);}',
      fragmentShader: 'uniform float kind,al,t;uniform vec3 col;varying float s;varying float o;void main(){vec2 p=gl_PointCoord-.5;float r=length(p),a;if(kind<.5)a=smoothstep(.5,.0,r);else if(kind<1.5)a=smoothstep(.022,.0,abs(p.x+p.y*.1))*smoothstep(.5,.2,abs(p.y))*.8;else if(kind<2.5){float k=t*2.+s*40.;vec2 q=mat2(cos(k),-sin(k),sin(k),cos(k))*p;a=1.-smoothstep(.2,.26,length(vec2(q.x*(1.6+sin(k*1.3)),q.y)));}else if(kind<3.5)a=smoothstep(.06,.0,abs(r-.38))+smoothstep(.12,.0,length(p-vec2(.13,-.13)));else a=(smoothstep(.5,.0,r)*.4+smoothstep(.05,.0,min(abs(p.x),abs(p.y)))*smoothstep(.5,.1,r))*(.5+.5*sin(t*5.+s*60.));gl_FragColor=vec4(col,a*al*o);}' })); weather.frustumCulled = false; scene.add(weather);
    // high up: rocks tumble past, so speed still reads where there is no ground to see
    const NR = 45, RX = 1500, rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: '#a9b4e8', flatShading: true, fog: false }), NR); rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks); const belt = Array.from({ length: NR }, () => { const a = Math.random() * 6.28, d = 60 + Math.random() * 380; return { x: Math.random() * RX, y: Math.random() * 700, z: (Math.random() < .5 ? -1 : 1) * d, r: a, s: 2 + Math.pow(Math.random(), 3) * 22 }; });
    const wrapTo = (v, c, w) => c + (((v - c + w / 2) % w) + w) % w - w / 2;
    function asteroids() { rocks.visible = space > .35 && cam.position.y < 26000 && !HEIGHTS.inside; if (!rocks.visible) return; const f = Math.min(1, (space - .35) * 2.5), many = 8 + 37 * Math.min(1, Math.max(0, (cam.position.y - 9000) / 4000)); belt.forEach((b, i) => { const x = wrapTo(b.x, cam.position.x + 500, RX), y = wrapTo(b.y, cam.position.y, 700), e = f * b.s * Math.min(1, Math.max(0, many - i)) * Math.min(1, (RX / 2 - Math.abs(x - cam.position.x - 500)) / 150); M4.compose(pos.set(x, y, b.z), Q.setFromEuler(E.set(b.r + tt * .5, tt * .3, b.r)), scl.set(e, e * .8, e)); rocks.setMatrixAt(i, M4); }); rocks.instanceMatrix.needsUpdate = true; }
    // birds
    const NB = 42, bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute([.8, 0, 0, -.5, 0, 0, -.2, 1, 2.4, -.5, 0, 0, .8, 0, 0, -.2, 1, -2.4], 3)); bg.computeVertexNormals();
    const birds = new T.InstancedMesh(bg, new T.MeshBasicMaterial({ color: '#39415c', side: T.DoubleSide }), NB); birds.frustumCulled = false; scene.add(birds); const flock = Array.from({ length: NB }, (_, i) => ({ f: Math.floor(i / 14), x: (i % 14 % 2 ? 1 : -1) * Math.ceil((i % 14) / 2) * 5, d: Math.ceil((i % 14) / 2) * 4.5, p: Math.random() * 6 }));
    // soft cloud shadows sliding over the land
    const shade = Array.from({ length: 22 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: MODELS.glowTex, color: '#0b1c3a', transparent: true, opacity: .2, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.set(120 + Math.random() * 160, 70 + Math.random() * 90, 1); m.position.set(Math.random() * 1400, .16, (Math.random() - .5) * 420); m.renderOrder = 1; scene.add(m); return m; });
    // ringed planet for the moon zone
    const planet = new T.Group(); { const pm = new T.Mesh(new T.SphereGeometry(520, 40, 28), new T.MeshBasicMaterial({ color: '#7f6bff', fog: false, transparent: true })), rg = new T.Mesh(new T.RingGeometry(700, 1050, 64), new T.MeshBasicMaterial({ color: '#ffd9a0', side: T.DoubleSide, transparent: true, opacity: .6, fog: false })), sh = new T.Mesh(new T.SphereGeometry(524, 40, 28), new T.MeshBasicMaterial({ color: '#150d3d', transparent: true, opacity: .55, fog: false })); sh.position.set(60, -110, 130); rg.rotation.set(1.25, .35, 0); planet.add(pm, sh, rg); planet.visible = false; scene.add(planet); }
    function air(dt, f) {
      if (target !== now0) { fade -= dt * 2; if (fade <= 0) { now0 = target; fade = 0; } } else fade = Math.min(1, fade + dt * 1.2); const w = now0, u = wU; u.t.value = tt; u.kind.value = w.k; u.col.value.set(w.c); u.n.value = w.n; u.size.value = w.s * (w.k === 1 ? 3.6 : 1.5); u.sway.value = w.sway; u.al.value = (1 - space) * fade * (w.k === 1 ? .8 : .95); u.px.value = R.getPixelRatio() * innerHeight / 900; u.cam.value.copy(cam.position); u.drift.value.x += w.v[0] * dt; u.drift.value.y += w.v[1] * dt; u.drift.value.z += w.v[2] * dt;
      birds.visible = cur.n < .4 && cur.storm < .5; if (birds.visible) { flock.forEach((b, i) => { const sp = 1500, bx = ((b.f * 520 + tt * 11 - f.x) % sp + sp) % sp - 260; M4.compose(pos.set(f.x + bx - b.d, 95 + b.f * 38 + Math.sin(tt * .4 + b.f) * 12, [-135, 170, -230][b.f] + b.x + Math.sin(tt * .13 + b.f * 2) * 30), Q.identity(), pos.distanceTo(cam.position) < 55 ? scl.set(0, 0, 0) : scl.set(2.3, 2.3 * Math.sin(tt * 7 + b.p), 2.3)); birds.setMatrixAt(i, M4); }); birds.instanceMatrix.needsUpdate = true; }
      for (const m of shade) { m.position.x += dt * 7; if (m.position.x < f.x - 350) m.position.x += 1500; else if (m.position.x > f.x + 1250) m.position.x -= 1500; m.material.opacity = .2 * (1 - cur.n); }
      planet.visible = cur.n > .03 && cam.position.y < 380; if (planet.visible) { planet.position.set(cam.position.x + 3900, cam.position.y + Math.max(-250, 1250 - cam.position.y * .6), -1900); planet.children.forEach((m, i) => { m.material.opacity = cur.n * [1, .55, .6][i]; }); planet.rotation.y = tt * .01; }
      bolt = Math.max(0, bolt - dt * 3.2); if (cur.storm > .6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { nextBolt -= dt; if (nextBolt < 0) { nextBolt = 5 + Math.random() * 7; bolt = 1; SND.thunder(); } } if (bolt > 0) { hemi.intensity += bolt * 2.2; skyU.b.value.lerp(tmp.set('#ffffff'), bolt * .6); }
    }
    const cur = { top: new T.Color(ZONES[0].top), low: new T.Color(ZONES[0].low), fog: new T.Color(ZONES[0].fog), light: new T.Color(ZONES[0].light), glow: new T.Color(ZONES[0].glow), n: 0, dim: 1, storm: 0 }, tmp = new T.Color(), tm2 = new T.Color(), SPACE = { top: '#04061a', low: '#2a5fd0', fog: '#2a5fd0' };
    const HIGH = [[400, null], [950, '#1d49c8', '#86c8ff', .12, 0], [1500, '#02030d', '#0b1636', 1, 0], [3200, '#0627b8', '#1f5cff', .5, 0], [26000, '#2a0670', '#7a24e0', .8, 0], [51000, '#4d0410', '#d01426', .7, 0], [85000, '#0d0330', '#8c1fb8', 1, 1], [126500, '#ff8c00', '#ffd23a', .1, .2], [156000, '#ffffff', '#fffbe8', 0, 0], [176500, '#f4f4f8', '#ffffff', 0, 0], [190000, '#000000', '#07040f', .35, 0], [210500, '#000000', '#0a0512', .3, 0], [222000, '#052405', '#4fb81f', .25, .12], [245000, '#0a2a06', '#6fd42a', .2, .2], [256000, '#1c0440', '#d81f8e', .8, .3], [276500, '#120338', '#b01fd0', .9, .5], [286000, '#1a0008', '#ff4a1f', 1, 1]].map(q => q[1] ? [q[0], new T.Color(q[1]), new T.Color(q[2]), q[3], q[4]] : q), skyT = new T.Color(), skyL = new T.Color();
    function heights(y) { // sky colours for a height, or null near the ground
      if (y <= HIGH[0][0]) return null; let i = 1; while (i < HIGH.length - 1 && y > HIGH[i][0]) i++; const A = HIGH[i - 1], B = HIGH[i], t = Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0]))), e = t * t * (3 - 2 * t);
      if (!A[1]) return { t: e, top: B[1], low: B[2], n: B[3] * e, nb: B[4] * e }; skyT.copy(A[1]).lerp(B[1], e); skyL.copy(A[2]).lerp(B[2], e); return { t: 1, top: skyT, low: skyL, n: A[3] + (B[3] - A[3]) * e, nb: A[4] + (B[4] - A[4]) * e };
    }
    function mood(x, k, y) { const sp = space = Math.min(1, Math.max(0, ((y || 0) - 300) / 1100)); const z = x > LAP ? ZONES[Math.floor((x - LAP) / 3600) % 10] : zoneAt(x); // past the last giant the sky keeps changing
      const H = heights(y || 0); for (const n of ['top', 'low', 'fog', 'light', 'glow']) { tmp.set(z[n]); if (sp && SPACE[n]) tmp.lerp(tm2.set(SPACE[n]), sp * (n === 'top' ? 1 : .72)); if (H && SPACE[n]) tmp.lerp(n === 'top' ? H.top : H.low, H.t); cur[n].lerp(tmp, H ? Math.min(1, k * 2) : k); } scene.fog.near = 380 + Math.min(6000, (y || 0) * .7); scene.fog.far = scene.fog.near + 1350 + Math.min(6000, (y || 0) * 1.5); cur.n += ((H ? H.n : Math.max(z.night || 0, sp)) - cur.n) * k; skyU.nb.value += ((H ? H.nb : 0) - skyU.nb.value) * k; skyU.a.value.copy(cur.top); skyU.b.value.copy(cur.low); skyU.n.value = cur.n; cur.dim += ((z.dim || (z.night ? .8 : 1)) - cur.dim) * k; cur.storm += ((z.storm || 0) * (1 - sp) - cur.storm) * k; hemi.intensity = 1.75 * cur.dim; sun.intensity = 2.5 * cur.dim * (1 - cur.storm * .35); skyU.fg.value.copy(cur.fog); skyU.cl.value += ((H ? Math.max(0, 1 - H.t * 1.6) : 1) * (1 - (z.night || 0)) * (1 - cur.storm * .6) - skyU.cl.value) * k; skyU.sc.value.copy(cur.glow); skyU.sp.value = (1 - cur.storm * .85) * ((y || 0) > 24000 ? Math.max(0, 1 - (y - 24000) / 3000) : 1); cloudM.color.set('#ffffff').lerp(tmp.set('#56657a'), cur.storm).lerp(tmp.set('#5a64a8'), cur.n * .8).lerp(tmp.copy(cur.glow), .22 * (1 - cur.storm)); cloudM.emissiveIntensity = .75 * (1 - .75 * Math.max(cur.storm, cur.n)); target = z.w; scene.fog.color.copy(cur.fog); sun.color.copy(cur.light); }
    let tt = 0;
    function step(dt, f, now) { // f: focus point (the car)
      land.step(dt, cam, tt, api.idle); HEIGHTS.step(dt, cam, tt, cam.position.y); if (api.idle) HEIGHTS.warm(); if (crowd && cam.position.x < 500) crowd.forEach((m, i) => { m.position.y = Math.abs(Math.sin(tt * 6 + i * 1.57)) * .5; });
      pil.visible = !!goalQ && !goalQ.fall && goalQ.def.x > f.x - 50; if (pil.visible) { const r = goalQ.def.h * .42; pil.position.set(goalQ.def.x, 0, 0); pil.scale.set(r, goalQ.def.h * 5 + 250, r); pil.material.opacity = (.1 + .03 * Math.sin(tt * 2.4)) * Math.min(1, Math.abs(goalQ.def.x - cam.position.x) / (goalQ.def.h * 5)); } LOOK.uSunV.value.copy(skyU.sd.value).transformDirection(cam.matrixWorldInverse); LOOK.uSunC.value.copy(cur.glow); LOOK.uRim.value = .34 * cur.dim;
      tt += dt; skyU.tm.value = tt; air(dt, f); asteroids(); sky.position.copy(cam.position);
      sun.position.set(f.x - 70, f.y + 190, f.z + 85); sun.target.position.set(f.x + 12, f.y, f.z);
      for (const g of giants) {
        g.root.visible = Math.abs(g.def.x - cam.position.x) < 4200;
        if (!g.root.visible) continue;
        if (g.fall) { const f = g.fall; f.w += (1.1 + f.a * 2.4) * dt; f.a = Math.min(1.52, f.a + f.w * dt); f.x += f.v * dt; f.v *= 1 - Math.min(1, 1.1 * dt); f.vy -= 16 * dt; f.y = Math.max(0, f.y + f.vy * dt); g.body.position.set(f.x, f.y, f.side * f.a * g.def.h * .12); g.body.rotation.set(f.side * f.a, 0, -f.a * .25);
          if (f.a >= 1.52 && !f.done) { f.done = true; if (Math.abs(g.def.x - cam.position.x) < 900) SND.boom(); for (let i = 0; i < 14; i++) fx.puff(g.def.x + f.x + (Math.random() - .5) * g.def.h * .5, 3, f.side * g.def.h * (.1 + i / 14), '#ffffff', 1, 4 + g.def.h / 22, 14); } if (g.mixer) g.mixer.update(dt); continue; }
        g.hit = Math.max(0, g.hit - dt); const w = g.hit > 0 ? Math.sin(g.hit * 22) * .05 * g.hit : 0;
        g.body.rotation.z = w; g.body.rotation.x = Math.sin(tt * .9 + g.def.x) * .018; g.body.position.y = g.baseY;
        g.body.scale.y = 1 + Math.sin(tt * 1.7 + g.def.x) * .008; if (g.mixer && Math.abs(g.def.x - f.x) < 1500) g.mixer.update(dt);
      }
      { let n = 0; for (let i = 0; i < coins.length && n < NC; i++) { const c = coins[i]; if (c.got || c.x < cam.position.x - 30 || c.x > cam.position.x + 900 || (c.x < cam.position.x + 13 && Math.hypot(c.x - cam.position.x, c.y - cam.position.y, c.z - cam.position.z) < 12)) continue; Q.setFromEuler(E.set(0, tt * 3.5 + i * .25, 0)); coinM.setMatrixAt(n++, M4.compose(pos.set(c.x, c.y, c.z), Q, scl.set(1, 1, 1))); } coinM.count = n; coinM.instanceMatrix.needsUpdate = true; }
      stepPool(deb, dt, true); stepPool(puf, dt, false);
    }
    let cap = LOW ? 1.5 : 2, slowN = 0; // lowers the resolution if the device cannot keep up
    function pace(ms) { slowN = ms > 21 ? slowN + 1 : Math.max(0, slowN - 2); if (slowN > 45 && cap > 1.05) { cap -= .25; slowN = 0; resize(); } else if (slowN > 90 && sun.castShadow) { sun.castShadow = false; slowN = 0; } }
    function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, cap)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    resize(); addEventListener('resize', resize);
    HEIGHTS.init(scene); const api = { idle: true, warm() { try { R.compile(scene, cam); } catch (e) {} }, goal, R, scene, cam, giants, setRamp, coins, NC, fx, streaks, pace, blob, mood, step, cur, ZONES, zoneAt, LANE, sun };
    return api;
  }
  window.WORLD = { create, ZONES, zoneAt, LANE };
})();
