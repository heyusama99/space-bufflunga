// Every car, giant and prop, built from simple shapes in code.
(function () {
  const T = THREE, mats = {}, V = (x, y, z) => new T.Vector3(x, y, z);
  const mat = (c, o) => { const k = c + JSON.stringify(o || 0); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.62, metalness: 0 }, o))); };
  const glow = c => mats['g' + c] || (mats['g' + c] = new T.MeshBasicMaterial({ color: c }));
  const gold = () => mat('#ffbf1f', { roughness: 0.28, metalness: 0.35, emissive: '#7a3d00', emissiveIntensity: 0.45 });
  const M = c => c.isMaterial ? c : mat(c);
  const geo = {
    ball: new T.SphereGeometry(1, 32, 22), box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 28),
    cone: new T.ConeGeometry(1, 1, 28), half: new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), tor: new T.TorusGeometry(1, 0.32, 14, 32),
    spike: new T.ConeGeometry(1, 1, 5),
  };
  function label(text, o) {
    o = Object.assign({ w: 1024, h: 192, bg: null, fg: '#fff', size: 120 }, o);
    const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const g = c.getContext('2d');
    const draw = () => {
      g.clearRect(0, 0, o.w, o.h); if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, o.w, o.h); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg; let s = o.size;
      do { g.font = `${s}px "Lilita One", Impact, sans-serif`; s -= 4; } while (g.measureText(text).width > o.w * 0.92 && s > 10);
      g.fillText(text, o.w / 2, o.h / 2 + 4);
    };
    draw(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (document.fonts) document.fonts.load('40px "Lilita One"').then(() => { draw(); t.needsUpdate = true; }).catch(() => {});
    return t;
  }

  // Folds plain coloured meshes into one or two, so a detailed object costs one draw instead of fifty.
  const oneS = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }), oneB = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  function compact(g, own) {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), sets = { s: [], b: [] }, M = new T.Matrix4(), N = new T.Matrix3(), v = new T.Vector3(), q = new T.Color();
    g.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.visible) return; const a = m.material; if (Array.isArray(a) || a.map || a.transparent) return; if (a.isMeshBasicMaterial) sets.b.push(m); else if (a.isMeshStandardMaterial && !a.isMeshPhysicalMaterial) sets.s.push(m); });
    for (const k in sets) { const l = sets[k]; if (l.length < 2) continue; const P = [], No = [], Co = []; for (const m of l) { const ge = m.geometry, A = ge.attributes, ix = ge.index, n = ix ? ix.count : A.position.count, a = m.material; M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); const fl = M.determinant() < 0; q.copy(a.color); if (a.emissive) { q.r += a.emissive.r * a.emissiveIntensity; q.g += a.emissive.g * a.emissiveIntensity; q.b += a.emissive.b * a.emissiveIntensity; }
        for (let i = 0; i < n; i++) { const j = fl ? i - i % 3 + 2 - i % 3 : i, e = ix ? ix.getX(j) : j; v.fromBufferAttribute(A.position, e).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, e).applyMatrix3(N).normalize(); No.push(v.x, v.y, v.z); const c = A.color && a.vertexColors; Co.push(q.r * (c ? A.color.getX(e) : 1), q.g * (c ? A.color.getY(e) : 1), q.b * (c ? A.color.getZ(e) : 1)); } m.parent.remove(m); if (own && !Object.values(geo).includes(ge)) ge.dispose(); }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(No, 3)); o.setAttribute('color', new T.Float32BufferAttribute(Co, 3)); const r = new T.Mesh(o, k === 's' ? oneS : oneB); r.castShadow = r.receiveShadow = k === 's'; g.add(r); }
    return g;
  }

  // Builder: adds meshes and, unless told not to, a matching collider in local units.
  class B {
    constructor() { this.g = new T.Group(); this.col = []; this.eyes = []; this.parts = {}; this.to = this.g; }
    add(ge, c, x, y, z, sx, sy, sz, rx, ry, rz) {
      const m = new T.Mesh(ge, M(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.castShadow = true; m.receiveShadow = true; this.to.add(m); return m;
    }
    ball(c, x, y, z, sx, sy, sz, solid) { sy = sy || sx; sz = sz || sx; if (solid !== false) this.col.push({ k: 'e', x, y, z, sx, sy, sz }); return this.add(geo.ball, c, x, y, z, sx, sy, sz); }
    box(c, x, y, z, sx, sy, sz, solid, rx, ry, rz) { if (solid !== false) this.col.push({ k: 'b', x, y, z, sx: sx / 2, sy: sy / 2, sz: sz / 2 }); return this.add(geo.box, c, x, y, z, sx, sy, sz, rx, ry, rz); }
    limb(c, a, b, r, solid) {
      const p = V(...a), q = V(...b), len = p.distanceTo(q), m = new T.Mesh(new T.CapsuleGeometry(r, len, 8, 18), M(c));
      m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize());
      m.castShadow = m.receiveShadow = true; this.to.add(m); if (solid !== false) this.col.push({ k: 'c', a, b, r }); return m;
    }
    cyl(c, x, y, z, r, h, solid, rx, rz, r2) {
      if (solid !== false) this.col.push({ k: 'b', x, y, z, sx: r * 0.85, sy: h / 2, sz: r * 0.85 });
      return this.add(r2 == null ? geo.cyl : new T.CylinderGeometry(r2 / r, 1, 1, 28), c, x, y, z, r, h, r, rx, 0, rz);
    }
    cone(c, x, y, z, r, h, rx, rz, g) { return this.add(g || geo.cone, c, x, y, z, r, h, r, rx, 0, rz); }
    eye(x, y, z, r, o) { // pupil follows the car
      o = o || {}; const e = new T.Group(); e.position.set(x, y, z); e.scale.setScalar(r);
      const w = new T.Mesh(geo.ball, o.white ? glow(o.white) : mat('#ffffff', { roughness: 0.25 })); e.add(w);
      if (o.iris) { const i = new T.Mesh(geo.ball, M(o.iris)); i.position.z = 0.34; i.scale.setScalar(0.74); e.add(i); }
      const p = new T.Mesh(geo.ball, mat('#14161c', { roughness: 0.15 })); p.position.z = o.iris ? 0.62 : 0.5; p.scale.setScalar(o.iris ? 0.5 : 0.58); e.add(p);
      const s = new T.Mesh(geo.ball, glow('#ffffff')); s.position.set(0.2, 0.26, 0.98); s.scale.setScalar(0.12); e.add(s);
      this.to.add(e); this.eyes.push(e); return e;
    }
    group(name, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); this.parts[name] = g; this.g.add(g); return g; }
  }

  // The ten giants. yaw turns each model to face the ramp (-x). arms: [left, right] swing in radians for models that come in a T-pose.
  const SPEC = {
    cash:  { live: 1, yaw: -Math.PI / 2, idle: 'Idle_Gun_Pointing', hit: 'HitRecieve' }, duck: { yaw: -Math.PI / 2 }, gnome: { yaw: Math.PI, arms: [-.95, .75], sh: .2 },
    zombie: { live: 1, yaw: -Math.PI / 2, idle: 'Idle', hit: 'HitReact' }, banana: { yaw: Math.PI, arms: [-.7, .9], sh: .2 }, robot: { yaw: Math.PI, arms: [.9, .9], sh: .2 },
    dino: { yaw: 0 }, mimic: { yaw: -Math.PI / 2 }, astro: { yaw: Math.PI, arms: [.8, -.8], sh: .24 }, king: { live: 1, yaw: -Math.PI / 2, idle: 'Idle', hit: 'HitRecieve' },
  };
  const OUTFIT = { Green: '#12a5c9', LightGreen: '#ff6a13', Brown: '#26315e', Brown2: '#ffffff', Black: '#1b1f3a', Grey: '#ffffff', Hair: '#4a2a18', Eyebrows: '#3a2012', Skin: '#e8a679', Eye: '#14161c' };
  function swing(parts, sp) { // bend T-pose arms at the shoulder
    let zm = 0, sy = 0, n = 0; const each = f => parts.forEach(p => { const a = p.g.attributes.position; for (let i = 0; i < a.count; i++) f(a, i, p.g.attributes.normal); });
    each((a, i) => { zm = Math.max(zm, Math.abs(a.getZ(i))); }); each((a, i) => { if (Math.abs(a.getZ(i)) > zm * .6) { sy += a.getY(i); n++; } }); sy /= n; const s0 = zm * (sp.sh + .12);
    each((a, i, N) => { const z = a.getZ(i), y = a.getY(i), s = Math.sign(z), d = Math.abs(z) - s0; if (d <= 0 || Math.abs(y - sy) > zm * .5) return; const t = (s < 0 ? sp.arms[0] : sp.arms[1]) * Math.min(1, d / (zm * .12)), c = Math.cos(t), q = Math.sin(t), u = y - sy; a.setZ(i, s * (s0 + d * c - u * q)); a.setY(i, sy + d * q + u * c); const ny = N.getY(i), nz = N.getZ(i) * s; N.setY(i, nz * q + ny * c); N.setZ(i, s * (nz * c - ny * q)); });
  }
  function cells(parts, H) { // box colliders from the real surface, on a coarse grid
    const C = H / 14, map = new Map(), put = (x, y, z) => { const k = Math.floor(y / C) * 4096 + Math.floor(z / C), b = map.get(k); if (!b) map.set(k, [x, x, y, y, z, z]); else { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); b[4] = Math.min(b[4], z); b[5] = Math.max(b[5], z); } };
    for (const p of parts) { const a = p.g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [.5, 0], [0, .5], [.5, .5], [.33, .33]]) { const w = 1 - u - v; put(a[i] * w + a[i + 3] * u + a[i + 6] * v, a[i + 1] * w + a[i + 4] * u + a[i + 7] * v, a[i + 2] * w + a[i + 5] * u + a[i + 8] * v); } }
    return [...map.values()].map(b => ({ k: 'b', x: (b[0] + b[1]) / 2, y: (b[2] + b[3]) / 2, z: (b[4] + b[5]) / 2, sx: (b[1] - b[0]) / 2, sy: (b[3] - b[2]) / 2, sz: (b[5] - b[4]) / 2 }));
  }
  function giant(def) {
    const A = ASSETS, sp = SPEC[def.id], root = new T.Group(), body = new T.Group(), u = def.h / 10, ped = .45 * u, H = def.h - ped; let parts, mixer = null, acts = null; body.position.y = ped; root.add(body); root.position.x = def.x; def = Object.assign({}, def); const homeX = def.x;
    if (sp.live) {
      const R = A.raw[def.id], s = R.scene, isK = def.id === 'king'; const find = n => R.animations.find(a => a.name.split('|').pop() === n);
      s.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (def.id !== 'zombie' && /backpack/i.test(o.name)) o.visible = false; const n = o.material.name; o.material = isK ? (/Eye$/.test(n) ? mat('#1b1f3a') : /Green$|Brown2/.test(n) && n !== 'Green' ? mat('#e8890c', { roughness: .3, metalness: .3, emissive: '#6b2f00', emissiveIntensity: .4 }) : gold()) : def.id === 'cash' ? mat(OUTFIT[n] || '#888888') : new T.MeshStandardMaterial({ map: o.material.map, roughness: .7 }); });
      mixer = new T.AnimationMixer(s); acts = { idle: mixer.clipAction(find(sp.idle)), hit: mixer.clipAction(find(sp.hit)) }; acts.hit.setLoop(T.LoopOnce); acts.idle.play(); mixer.update(.01);
      const hold = new T.Group(); hold.rotation.y = sp.yaw; hold.add(s); hold.updateMatrixWorld(true); const ms = []; s.traverse(o => { if (o.isMesh && o.visible) ms.push(o); });
      parts = A.merge(ms, new T.Matrix4()); const b = A.boxOf(parts), k = H / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3());
      hold.scale.setScalar(k); hold.position.set(-c.x * k, -b.min.y * k, -c.z * k); body.add(hold); const M = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z)); parts.forEach(p => p.g.applyMatrix4(M));
    } else { parts = A.bake(def.id, { h: H, yaw: sp.yaw }); if (sp.arms && !sp.done) { swing(parts, sp); sp.done = 1; parts.forEach(p => p.g.computeBoundingSphere()); } if (def.id === 'dino' && !sp.done) { sp.done = 1; parts.forEach(p => { p.g.scale(1, 1, 1.45); p.g.computeVertexNormals(); p.g.computeBoundingSphere(); }); } body.add(A.group(parts));
      if (def.id === 'dino') { // a face you can read from the road
        let mx = 0; parts.forEach(p => { const a = p.g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > H * .8 && a.getY(i) < H * .9) mx = Math.min(mx, a.getX(i)); });
        const F = new B(), h = H, dx = mx / H + .1, o = (ge, c, x, y, z, sx, sy, sz, rx, ry, rz) => F.add(ge, c, (x + dx) * h, y * h, z * h, sx * h, sy * h, sz * h, rx, ry, rz);
        for (const s of [-1, 1]) { o(geo.ball, '#ffffff', -.075, .915, s * .07, .05, .058, .05); o(geo.ball, '#ffb01f', -.107, .915, s * .066, .025, .034, .03); o(geo.ball, '#14161c', -.122, .915, s * .064, .015, .024, .02); o(geo.ball, '#ffffff', -.132, .93, s * .056, .006, .008, .007); o(geo.box, '#9c1b26', -.1, .975, s * .066, .05, .02, .105, s * -.42); o(geo.ball, '#5c0f18', -.158, .845, s * .03, .006, .01, .009); }
        o(geo.ball, '#ff6a5e', -.1, .835, 0, .075, .045, .092); o(geo.ball, '#4a0d16', -.108, .79, 0, .06, .034, .078); o(geo.ball, '#ff8fa0', -.128, .775, 0, .035, .014, .045); o(geo.ball, '#e8483f', -.098, .757, 0, .068, .026, .084);
        for (let i = 0; i < 7; i++) { const a = (i - 3) * .38, x = -.1 - Math.cos(a) * .062, z = Math.sin(a) * .08; o(geo.cone, '#fffdf2', x, .797, z, .011, .032, .011, Math.PI); if (i % 2) o(geo.cone, '#fffdf2', x + .004, .777, z * .95, .01, .024, .01); }
        body.add(compact(F.g));
      } }
    const col = cells(parts, H); col.forEach(c => { c.y += ped; });
    const extra = (k, o, x, z) => { const p = A.bake(k, o), g = A.group(p); g.position.set(x, ped, z); root.add(g); cells(p, o.h || H).forEach(c => { c.x += x; c.y += ped; c.z += z; col.push(c); }); };
    if (def.id === 'cash') { // money stacked on both sides, cheque held out in front
      for (const s of [-1, 1]) { extra('coins', { h: H * .3, yaw: s }, 5, s * 14); extra('bars', { h: H * .16, yaw: s * .5 }, -10, s * 12); }
      const t = label('1,000,000 COINS', { w: 1024, h: 320, bg: '#fffbe9', fg: '#17803d', size: 120 }), c = new T.Mesh(geo.box, [0, 1, 2, 3, 4, 5].map(i => i === 1 ? new T.MeshStandardMaterial({ map: t }) : mat('#fffbe9'))), cy = ped + H * .62; c.scale.set(.5, 8.6, 27.5); c.position.set(-H * .37, cy, 0); c.castShadow = true; root.add(c); col.push({ k: 'b', x: -H * .37, y: cy, z: 0, sx: .5, sy: 4.3, sz: 13.7 });
    }
    if (def.id === 'king') { const g = A.group(A.bake('crown', { w: H * .16 })); g.children.forEach((m, i) => { m.material = gold(); }); g.position.set(-H * .012, ped + H * .965, 0); body.add(g); g.position.y -= ped; for (const s of [-1, 1]) extra('bars', { h: H * .22, yaw: 0 }, 0, s * H * .42); }
    const P = new B(), pr = def.id === 'cash' ? 7 * u : 4.1 * u, di = (y, r, h, c, r2) => { const m = new T.Mesh(new T.CylinderGeometry(r2 || r, r, h, 56), M(c)); m.position.y = y; m.receiveShadow = m.castShadow = true; P.g.add(m); };
    di(ped * .14, pr * 1.16, ped * .28, '#1b1f3a'); di(ped * .42, pr * 1.09, ped * .36, '#ff6a13', pr * 1.05); di(ped * .62, pr * 1.06, ped * .06, '#ffd21f'); di(ped * .8, pr * 1.01, ped * .4, '#f4f6fc', pr); di(ped * 1.003, pr * .93, ped * .02, '#dfe5f4'); di(ped * 1.006, pr * .8, ped * .02, '#ffffff'); di(ped * 1.009, pr * .62, ped * .02, '#ffb54a'); di(ped * 1.012, pr * .52, ped * .02, '#ffffff');
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, m = new T.Mesh(new T.SphereGeometry(ped * .075, 8, 6), glow(i % 2 ? '#fff6c2' : '#ffd21f')); m.position.set(Math.cos(a) * pr * 1.1, ped * .42, Math.sin(a) * pr * 1.1); P.g.add(m); } // stage lights
    for (let i = 0; i < 6; i++) { const a = .55 + i * .418 - 1.05, x = Math.cos(a) * pr * 1.02, z = Math.sin(a) * pr * 1.02, c = ['#ff4d7d', '#31c6ff', '#ffd21f'][i % 3]; P.add(geo.cyl, '#e8edf8', x, ped + 1.5 * u, z, .05 * u, 3 * u, .05 * u); const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(1.3 * u, -.42 * u); f.lineTo(0, -.85 * u); const m = new T.Mesh(new T.ShapeGeometry(f), mat(c, { side: T.DoubleSide, emissive: c, emissiveIntensity: .25 })); m.position.set(x, ped + 2.95 * u, z); m.rotation.y = -.5; m.castShadow = true; P.g.add(m); } // flags at the back
    root.add(compact(P.g));
    const t = label(`${def.name}   ${def.h} m`, { fg: '#ffffff', size: 130, bg: '#ff6a13' }), fx = -pr * 1.12;
    const sg = new T.Mesh(new T.PlaneGeometry(6.4 * u, 1.2 * u), new T.MeshStandardMaterial({ map: t, roughness: .8 })); sg.position.set(fx - .1 * u, .62 * u, 0); sg.rotation.y = -Math.PI / 2; root.add(sg);
    const bk = new T.Mesh(geo.box, mat('#c44a00')); bk.scale.set(.12 * u, 1.36 * u, 6.6 * u); bk.position.set(fx, .64 * u, 0); root.add(bk);
    col.push({ k: 'b', x: 0, y: ped / 2, z: 0, sx: pr, sy: ped / 2, sz: 80 });
    const rest = root.children.filter(m => m !== body);
    return { def, root, body, col, hit: 0, baseY: ped, mixer, acts, r: pr, bonk() { this.hit = 1.3; if (acts) acts.hit.reset().play(); },
      // knocked over: base, sign and extras are gone, the body topples to one side and slides
      fall: null, ko(side, v) { this.bonk(); this.fall = { a: 0, w: .5, side, v: Math.min(v, 120) * .35, x: 0, y: ped, vy: 4 + u, done: false }; rest.forEach(m => { m.visible = false; }); },
      move(x) { def.x = x; root.position.x = x; this.stand(true); },
      stand(stay) { if (!stay) { def.x = homeX; root.position.x = homeX; } this.fall = null; body.position.set(0, ped, 0); body.rotation.set(0, 0, 0); rest.forEach(m => { m.visible = true; }); } };
  }

  // ---------- cars (point along +x, origin under the wheels)
  function shell(pts, w, color, bev) {
    const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -(w - bev * 2) / 2); const m = new T.Mesh(g, M(color)); m.castShadow = true; return m;
  }
  const paint = c => mat(c, { roughness: 0.3, metalness: 0.08 });
  const CAR = {
    hatch: ['hatch', 4.4, Math.PI / 2], van: ['roadster', 4.9, Math.PI / 2], monster: ['pickup', 5, Math.PI / 2, { big: 1.75 }], muscle: ['muscle', 5.1, Math.PI, { wheels: /Cylinder00/ }], wedge: ['wedge', 5, -Math.PI / 2, { color: '#5b1fd6' }],
    super: ['racer', 5.6, Math.PI], phantom: ['concept', 5.2, Math.PI / 2, { color: '#b00d24' }], rocket: ['ship', 6.2, Math.PI / 2], midas: ['concept', 5.4, Math.PI / 2, { color: '#e09a12' }],
  };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const halo = (c, o) => new T.MeshBasicMaterial({ map: glowTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
  function car(id) {
    const q = CAR[id], c = ASSETS.car(...q), g = c.g, z = c.size, ny = c.lift + z.y * .36;
    const under = new T.Mesh(new T.PlaneGeometry(z.x * 1.55, z.z * 2), halo('#31e3ff', .9)); under.rotation.x = -Math.PI / 2; under.position.y = .06; g.add(under);
    const beams = new T.Group(); for (const s of [-1, 1]) { const cg = new T.ConeGeometry(1.9, 13, 20, 1, true), cc = []; for (let i = 0; i < cg.attributes.position.count; i++) { const v = cg.attributes.position.getY(i) > 0 ? 1 : 0; cc.push(v, v, v); } cg.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); const m = new T.Mesh(cg, halo('#fff3c4', .5)); m.material.map = null; m.material.vertexColors = true; m.rotation.z = Math.PI / 2; m.position.set(z.x / 2 + 6.3, ny * .75, s * z.z * .33); beams.add(m); } beams.visible = false; g.add(beams);
    const fire = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#ff8a1f', transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })); fire.scale.set(2.6, 2.6, 1);
    const wings = new T.Group(); for (const s of [-1, 1]) { const w = shell([[-.7, 0], [.6, 0], [.1, 1.5], [-.6, 1.5]], .1, paint('#ffd21f'), .03); w.rotation.x = s * Math.PI / 2; w.position.set(-.2, ny + .12, s * Math.min(1.05, z.z * .42)); wings.add(w); } g.add(wings);
    const flame = new T.Group(); for (const s of id === 'rocket' || id === 'super' ? [0] : [-.45, .45]) [['#ff6a13', .36, 2.6], ['#ffe25a', .2, 1.7]].forEach(f => { const m = new T.Mesh(geo.cone, glow(f[0])); m.rotation.z = Math.PI / 2; m.scale.set(f[1], f[2], f[1]); m.position.set(-f[2] / 2, 0, s); flame.add(m); }); flame.position.set(-z.x / 2 + .1, ny * .8, 0); flame.visible = false; flame.add(fire); g.add(flame);
    const root = new T.Group(); g.position.y = -0.9; const tilt = new T.Group(); tilt.position.y = 0.9 * 1.5; tilt.scale.setScalar(1.5); tilt.add(g); root.add(tilt);
    return { root, tilt, wheels: c.wheels, wings, flame, under, beams, paint: c.paint, R: c.r };
  }

  // ---------- things you only meet high up. All original characters.
  function hero() { // Captain Zoom: one fist forward, cape streaming
    const R = ASSETS.raw.hero, s = R.scene, root = new T.Group(), suit = { Green: '#f4b400', LightGreen: '#ffffff', Brown: '#5b1fd6', Brown2: '#f4b400', Black: '#e8262d', Grey: '#e8262d', Hair: '#1b1f3a', Eyebrows: '#1b1f3a', Skin: '#d9976a', Eye: '#14161c' };
    s.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; if (/backpack/i.test(o.name)) o.visible = false; o.material = mat(suit[o.material.name] || '#5b1fd6'); });
    const mx = new T.AnimationMixer(s); mx.clipAction(R.animations.find(a => /\|Idle_Neutral$|^Idle_Neutral$/.test(a.name)) || R.animations[4]).play(); mx.update(.01); s.updateMatrixWorld(true);
    const b = {}; s.traverse(o => { if (o.isBone) b[o.name.replace(/[._]/g, '')] = o; });
    const aim = (n, d) => { const k = b[n]; if (!k) return; const q = new T.Quaternion(), p = new T.Quaternion(); k.parent.getWorldQuaternion(p); q.setFromUnitVectors(V(0, 1, 0), d.normalize()); k.quaternion.copy(p.invert().multiply(q)); k.updateMatrixWorld(true); };
    aim('UpperArmR', V(-.1, 1, .12)); aim('LowerArmR', V(0, 1, .05)); aim('UpperArmL', V(.28, -1, -.1)); aim('LowerArmL', V(.12, -1, 0));
    const capeG = new T.PlaneGeometry(.85, 1.5, 8, 12); capeG.translate(0, -.75, 0); const cape = new T.Mesh(capeG, mat('#e8262d', { side: T.DoubleSide, roughness: .6 })); cape.position.set(0, 1.5, -.16); cape.castShadow = true; s.add(cape); const base = capeG.attributes.position.array.slice();
    const badge = ASSETS.group(ASSETS.bake('bolt', { h: .3, mid: 1 })); badge.position.set(0, 1.27, .2); s.add(badge);
    const lie = new T.Group(); lie.rotation.set(0, Math.PI / 2, 0); const tip = new T.Group(); tip.rotation.x = 1.32; s.position.y = -1; tip.add(s); lie.add(tip); lie.scale.setScalar(5); root.add(lie);
    return { root, tick(t) { const a = capeG.attributes.position; for (let i = 0; i < a.count; i++) { const y = -base[i * 3 + 1]; a.setZ(i, -y * .12 - Math.sin(t * 13 - y * 5 + base[i * 3] * 2) * .11 * y); } a.needsUpdate = true; capeG.computeVertexNormals(); root.rotation.x = Math.sin(t * 1.8) * .22; } };
  }
  function visitor(kind) {
    if (kind === 'hero') return hero(); const root = new T.Group(), A = ASSETS;
    if (kind === 'pig') { const g = A.group(A.bake('pig', { h: 6, yaw: Math.PI / 2 })); g.position.y = -3; root.add(g); const ws = [-1, 1].map(s => { const w = shell([[-1.6, 0], [1.4, 0], [.4, 5], [-.8, 4.4], [-1.9, 3]], .16, '#ffffff', .05); const h = new T.Group(); w.rotation.x = s * Math.PI / 2; h.add(w); h.position.set(0, .8, s * 1.8); root.add(h); return h; }); return { root, tick(t) { ws.forEach((h, i) => { h.rotation.x = (i ? -1 : 1) * Math.sin(t * 9) * .7; }); root.rotation.z = Math.sin(t * 2) * .12; } }; }
    if (kind === 'astro') { const g = A.group(A.bake('astro', { h: 13, yaw: Math.PI })); g.position.y = -6.5; root.add(g); return { root, tick(t) { root.rotation.set(t * .35, 0, t * .5); } }; }
    if (kind === 'dragon') { const R = A.raw.dragon, s = R.scene; s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } }); const mx = new T.AnimationMixer(s), cl = R.animations.find(a => /Fast_Fly/i.test(a.name)) || R.animations[0]; if (cl) mx.clipAction(cl).play(); mx.update(.01); s.updateMatrixWorld(true); const ms = []; s.traverse(o => { if (o.isMesh) ms.push(o); }); const bx = A.boxOf(A.merge(ms, new T.Matrix4())), z = bx.getSize(V()), c = bx.getCenter(V()), k = 15 / Math.max(z.y, z.x * .6), h = new T.Group(); s.position.sub(c); h.add(s); h.scale.setScalar(k); h.rotation.y = Math.PI / 2; root.add(h); let last = 0; return { root, tick(t) { mx.update(Math.min(.05, Math.max(0, t - last))); last = t; } }; }
    const g = A.group(A.bake('ufo', { w: 15 })); root.add(g); const bm = new T.ConeGeometry(7, 17, 28, 1, true), cc = []; for (let i = 0; i < bm.attributes.position.count; i++) { const v = bm.attributes.position.getY(i) > 0 ? 1 : .12; cc.push(v, v, v); } bm.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); const beam = new T.Mesh(bm, halo('#7dffb0', .5)); beam.material.map = null; beam.material.vertexColors = true; beam.position.y = -8.5; root.add(beam); return { root, tick(t) { g.rotation.y = t * 2.2; beam.material.opacity = .35 + Math.sin(t * 8) * .12; } };
  }

  // ---------- props you can hit. loss: share of speed lost at toughness 1
  const use = (b, k, o, x, y, z) => { const g = ASSETS.group(ASSETS.bake(k, o)); g.position.set(x, y, z); b.g.add(g); return g; };
  const props = {
    crate: { r: 2.4, loss: .12, pay: 10, color: '#c98743', make(b) { [[0, 0, -1.05], [0, 0, 1.05], [0, 2, 0]].forEach(p => use(b, 'crate', { h: 2 }, ...p)); } },
    pins: { r: 2.4, loss: .08, pay: 14, color: '#ff8fc0', make(b) { [[0, -1.6], [0, 1.6], [1.6, 0]].forEach(p => use(b, 'cupcake', { h: 3 }, p[0], 0, p[1])); } },
    barrel: { r: 2.1, loss: 0, pay: 12, color: '#ff5a1f', boom: true, make(b) { use(b, 'barrel', { h: 3.2 }, 0, 0, 0); } },
    donut: { r: 3, loss: .14, pay: 18, color: '#ff8fc0', make(b) { const g = use(b, 'donut', { w: 5 }, .9, 2.6, 0); g.rotation.z = Math.PI / 2; } },
    bear: { r: 2.6, loss: .13, pay: 24, color: '#ff9fb4', make(b) { use(b, 'pig', { h: 3.4, yaw: -Math.PI / 2 }, 0, 0, 0); } },
    cone: { r: 1.9, loss: .05, pay: 8, color: '#ff6a13', make(b) { use(b, 'cone', { h: 2.8 }, 0, 0, 0); } },
    bot: { r: 2.4, loss: .16, pay: 26, color: '#ffb84a', make(b) { use(b, 'bot', { h: 3, yaw: -Math.PI / 2 }, 0, 0, 0); } },
    barrier: { r: 2.6, loss: .09, pay: 14, color: '#ff6a13', make(b) { use(b, 'barrier', { h: 3, yaw: Math.PI / 2 }, 0, 0, 0); } },
    bolt: { r: 5, pick: 'fuel', air: true, color: '#ffd21f', make(b) { use(b, 'bolt', { h: 5, mid: 1 }, 0, 0, 0); } },
    heart: { r: 5, pick: 'life', air: true, color: '#ff4d7d', make(b) { use(b, 'heart', { h: 4.6, mid: 1 }, 0, 0, 0); } },
    star: { r: 5, pick: 'double', air: true, color: '#ffd21f', make(b) { use(b, 'coin', { h: 6.5, mid: 1 }, 0, 0, 0); } },
    tramp: { r: 7.6, loss: 0, pay: 10, color: '#22b8e6', bounce: true, flat: true, make(b) { b.g.userData.k = 2.6; const D = (y, r, h, c, r2) => { const m = new T.Mesh(new T.CylinderGeometry(r2 || r, r, h, 40), M(c)); m.position.y = y; m.castShadow = true; b.g.add(m); }; D(.07, 3.05, .14, '#1b1f3a', 2.95);
      for (let j = 0; j < 4; j++) { const m = new T.Mesh(new T.TorusGeometry(2.45 - j * .05, .1, 8, 36), M(j % 2 ? '#ffffff' : '#ffb01f')); m.rotation.x = Math.PI / 2 + (j % 2 ? .035 : -.035); m.position.y = .2 + j * .13; m.castShadow = true; b.g.add(m); }
      D(.74, 2.75, .12, '#12305e', 2.85); const ring = new T.Mesh(new T.TorusGeometry(2.84, .17, 10, 44), glow('#3ff0ff')); ring.rotation.x = Math.PI / 2; ring.position.y = .78; b.g.add(ring); D(.81, 2.5, .03, '#22b8e6'); D(.83, 1.95, .03, '#ffffff'); D(.85, 1.4, .03, '#ff4d7d'); const S = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * .6283, r = i % 2 ? .5 : 1.15; S[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const st = new T.Mesh(new T.ShapeGeometry(S), glow('#fff6c2')); st.rotation.x = -Math.PI / 2; st.position.y = .88; b.g.add(st); } },
    balloon: { r: 5.2, loss: 0, pay: 30, color: '#ff4d7d', bounce: true, air: true, make(b) { for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.SphereGeometry(4.6, 10, 20, i * Math.PI / 4, Math.PI / 4), mat(i % 2 ? '#ffffff' : '#ff4d7d')); m.castShadow = true; b.g.add(m); } b.box('#a8703a', 0, -7, 0, 1.8, 1.5, 1.8); for (const x of [-1, 1]) for (const z of [-1, 1]) b.limb('#6b4a2a', [x * .8, -6.2, z * .8], [x * 2.2, -3.8, z * 2.2], .05); } },
    ring: { r: 6, loss: 0, pay: 25, color: '#59f0ff', ring: true, air: true, make(b) { b.add(new T.TorusGeometry(5, .45, 14, 40), glow('#31e3ff'), 0, 0, 0, 1, 1, 1, 0, Math.PI / 2); b.add(new T.TorusGeometry(4.3, .14, 10, 40), glow('#ffffff'), 0, 0, 0, 1, 1, 1, 0, Math.PI / 2); } },
    gift: { r: 6, gift: true, air: true, color: '#b06bff', make(b) { b.box('#8a3fff', 0, 0, 0, 5, 5, 5); b.box('#ffd21f', 0, 0, 0, 5.15, 5.15, 1.1); b.box('#ffd21f', 0, 0, 0, 1.1, 5.15, 5.15); b.box('#a35cff', 0, 2.6, 0, 5.7, 1.2, 5.7); for (const s of [-1, 1]) { const m = new T.Mesh(new T.TorusGeometry(1.1, .36, 10, 20), mat('#ffd21f')); m.position.set(0, 4, s * 1.1); m.rotation.y = Math.PI / 2; b.g.add(m); } } },
    // sky boosters, from lowest to highest. push: seconds, forward and upward pull in m/s²
    mrocket: { r: 9, mega: 'Rocket booster!', push: [1.5, 34, 52], air: true, color: '#ff6a13', make(b) { const g = b.g, a = (m, x, y, z, rx, rz) => { m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); g.add(m); };
      for (const z of [-2.3, 2.3]) { a(new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 8, 20), mat('#ffffff', { roughness: .3 })), 0, 0, z, 0, -Math.PI / 2); a(new T.Mesh(new T.ConeGeometry(1.5, 3.4, 20), mat('#e8262d', { roughness: .3 })), 5.7, 0, z, 0, -Math.PI / 2); a(new T.Mesh(new T.CylinderGeometry(1.56, 1.56, 1, 20), mat('#e8262d')), 1.6, 0, z, 0, -Math.PI / 2); a(new T.Mesh(new T.ConeGeometry(1.2, 6, 16), glow('#ffb01f')), -7, 0, z, 0, Math.PI / 2); } a(new T.Mesh(new T.BoxGeometry(2.4, .5, 8.5), mat('#1b1f3a')), -1.5, 0, 0); } },
    mjet: { r: 9, mega: 'Jet stream!', push: [2.1, 85, 34], air: true, color: '#59f0ff', make(b) { for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.TorusGeometry(8 - i * .9, .4, 12, 40), glow(i % 2 ? '#ffffff' : '#31e3ff')); m.rotation.y = Math.PI / 2; m.position.x = i * 7 - 10; b.g.add(m); const k = new T.Mesh(new T.ConeGeometry(1.7, 4, 4), glow('#ffd21f')); k.rotation.z = -Math.PI / 2; k.position.x = i * 7 - 9; b.g.add(k); } } },
    mcomet: { r: 9, mega: 'Comet ride!', push: [2.3, 80, 75], air: true, color: '#ffb01f', make(b) { b.g.add(new T.Mesh(new T.IcosahedronGeometry(4.2, 1), mat('#ff8a1f', { flatShading: true, emissive: '#ff4d12', emissiveIntensity: .8 }))); for (let i = 1; i < 7; i++) { const s = new T.Sprite(halo(i % 2 ? '#ff6a13' : '#ffe25a', .9 - i * .1)); s.material = new T.SpriteMaterial({ map: glowTex, color: i % 2 ? '#ff6a13' : '#ffe25a', transparent: true, opacity: (.95 - i * .11) * .6, depthWrite: false, blending: T.AdditiveBlending }); s.scale.setScalar((20 - i * 2) * .5); s.position.x = -i * 4; b.g.add(s); } } },
    mwarp: { r: 10, mega: 'Warp gate!', push: [1.6, 230, 70], air: true, color: '#b06bff', make(b) { const t = (r, w, c) => { const m = new T.Mesh(new T.TorusGeometry(r, w, 12, 48), glow(c)); m.rotation.y = Math.PI / 2; b.g.add(m); }; t(10, .9, '#b06bff'); t(8.6, .25, '#ffffff'); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const a = i * 1.2566 + j * .28, r = 8.2 - j * .85, m = new T.Mesh(geo.box, glow(j % 3 ? '#8a3fff' : '#ff7bf0')); m.scale.set(.3, 1.9 - j * .12, .55); m.position.set(j * .25, Math.cos(a) * r, Math.sin(a) * r); m.rotation.x = a; b.g.add(m); } } },
    mnova: { r: 10, mega: 'Supernova!', push: [1.4, 170, 215], air: true, color: '#fff3a0', make(b) { b.g.add(new T.Mesh(new T.IcosahedronGeometry(4, 2), glow('#fffbe0'))); const up = new T.Vector3(0, 1, 0), p = new T.IcosahedronGeometry(1, 0).attributes.position, seen = new Set(); for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), id = v.toArray().map(q => q.toFixed(1)).join(); if (seen.has(id)) continue; seen.add(id); const m = new T.Mesh(new T.ConeGeometry(1.5, 8, 8), glow(seen.size % 2 ? '#ffd21f' : '#ff4d7d')); m.quaternion.setFromUnitVectors(up, v); m.position.copy(v).multiplyScalar(6.5); b.g.add(m); } } },
  };
  function prop(k) { const b = new B(); props[k].make(b); const g = compact(b.g); if (props[k].pick || props[k].mega || props[k].gift) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: props[k].color, transparent: true, opacity: .42, depthWrite: false, blending: T.AdditiveBlending })); if (props[k].mega) { s.scale.set(17, 17, 1); s.material.opacity = .32; s.material.fog = false; } else s.scale.set(7.5, 7.5, 1); g.add(s); } g.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial) m.castShadow = false; }); if (!props[k].air) g.scale.setScalar(g.userData.k || 1.25); return g; }

  // what each giant throws at you
  const AMMO = { cash: 'coin', duck: 'duck', gnome: 'shroom2', zombie: 'barrel', banana: 'banana', robot: 'bolt', dino: 'rock3', mimic: 'crate', astro: 'rock3', king: 'crown' };
  function ammo(id) { const g = new T.Group(), k = ASSETS.raw[AMMO[id]] ? AMMO[id] : 'barrel', m = ASSETS.group(ASSETS.bake(k, { w: 8, mid: 1 })); g.add(m); const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#ff2436', transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.setScalar(11); g.add(s); return { g, spin: m }; }
  function moon() { const g = new T.Group(), m = new T.Mesh(new T.SphereGeometry(60, 48, 32), mat('#e9e4cf', { roughness: 1, emissive: '#6d6a5c', emissiveIntensity: .5 })); g.add(m); const n = new T.Vector3(), z = new T.Vector3(0, 0, 1); for (let i = 0; i < 46; i++) { const a = i * 2.39996, y = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - y * y), r = 3 + (i * 7919 % 10); n.set(Math.cos(a) * q, y, Math.sin(a) * q); for (const [k, c, o] of [[1, '#cfc8ae', .15], [.72, '#b9b196', .3]]) { const d = new T.Mesh(new T.CircleGeometry(r * k, 20), mat(c, { roughness: 1 })); d.position.copy(n).multiplyScalar(Math.sqrt(3600 - r * r * k * k) + o + r * r / 130); d.quaternion.setFromUnitVectors(z, n); g.add(d); } } const h = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#fff6cf', transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending, fog: false })); h.scale.setScalar(230); g.add(h); return g; }
  const fireball = () => { const g = new T.Group(); for (const [c, s, x, o] of [['#ff4d12', 11, -3, .5], ['#ffb01f', 8, 0, .5], ['#ff6a13', 9, -8, .38], ['#ff3fa4', 7, -13, .28]]) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.setScalar(s); m.position.x = x; m.userData.s = s; g.add(m); } g.visible = false; return g; };
  // Little spectators for the stands: one merged body and head, coloured per person.
  const fan = () => { const g = new T.Group(), a = (ge, c, y, s) => { const m = new T.Mesh(ge, M(c)); m.position.y = y; if (s) m.position.z = s; g.add(m); }; a(new T.CylinderGeometry(.34, .46, 1.1, 7), '#ffffff', .55); a(new T.SphereGeometry(.34, 8, 6), '#ffe0bd', 1.42); for (const s of [-1, 1]) a(new T.CylinderGeometry(.1, .1, .9, 5), '#ffffff', 1.5, s * .52); return compact(g).children[0].geometry; };
  // A coin with a raised rim and star, cheap enough to show by the hundred. Faces along x.
  function coinGeo(R) {
    const g = new T.Group(), a = (ge, c, x) => { const m = new T.Mesh(ge, mat(c)); m.rotation.y = Math.PI / 2; m.position.x = x || 0; g.add(m); }; const n = 20, rim = new T.CylinderGeometry(R, R, R * .26, n, 1, true).rotateX(Math.PI / 2); a(rim, '#ffb31a');
    const S = new T.Shape(); for (let i = 0; i < 10; i++) { const q = i * .62832 + Math.PI / 2, r = R * (i % 2 ? .25 : .56); S[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); }
    for (const s of [-1, 1]) { const f = (ge, c, d) => { if (s < 0) ge.rotateY(Math.PI); ge.translate(0, 0, s * d); a(ge, c); }; f(new T.RingGeometry(R * .78, R, n), '#ffe27a', R * .13); f(new T.CircleGeometry(R * .8, n), '#ffb91f', R * .07); f(new T.ShapeGeometry(S), '#fff0a8', R * .1); }
    return compact(g).children[0].geometry;
  }
  window.MODELS = { coinGeo, compact, fan, ammo, moon, fireball, visitor, glowTex, mat, glow, geo, label, giant, car, prop, props, shell, paint };
})();
