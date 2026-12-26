// Loads the downloaded CC0 models (packed by tools/pack.py, authors in models/credits.json) and bakes them into light static geometry.
(function () {
  const T = THREE, raw = {}, cache = {};
  const TOTAL = 11770274; // bytes in both packs, written by tools/pack.py
  async function load(onProgress) {
    let got = 0; const packs = await Promise.all([1, 2].map(async i => {
      const r = await fetch(`models/pack${i}.json`); if (!r.ok) throw Error('models ' + r.status); const rd = r.body.getReader(), d = new TextDecoder(); const t = [];
      for (;;) { const { done, value } = await rd.read(); if (done) { t.push(d.decode()); return JSON.parse(t.join('')); } got += value.length; t.push(d.decode(value, { stream: true })); onProgress(Math.min(.9, got / TOTAL * .9)); }
    }));
    const all = Object.assign({}, ...packs), names = Object.keys(all), dec = t => { const b = atob(t), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; }; let done = 0;
    await Promise.all(names.map(async k => { const b = dec(all[k]); all[k] = null; raw[k] = await new GLTFLoader().parseAsync(b, ''); if (k === 'cash') for (const t of ['king', 'hero']) raw[t] = await new GLTFLoader().parseAsync(b, ''); onProgress(.9 + .1 * ++done / names.length); }));
    onProgress(1);
  }
  const finish = m => LOOK.mat(Object.assign({ roughness: .68, metalness: 0 }, m));
  // Merge meshes into at most one untextured (vertex coloured) part plus one part per texture.
  function merge(meshes, M) {
    const flat = { p: [], n: [], c: [] }, tex = new Map(), v = new T.Vector3(), N = new T.Matrix3(), w = new T.Matrix4(), wh = new T.Color(1, 1, 1);
    for (const m of meshes) {
      const g = m.geometry, A = g.attributes, ix = g.index, cnt = ix ? ix.count : A.position.count, mt = m.material; w.multiplyMatrices(M, m.matrixWorld); N.getNormalMatrix(w);
      if (m.isSkinnedMesh) m.skeleton.update();
      const map = mt.map || null; let o = flat; if (map) { const cut = mt.transparent || mt.alphaTest > 0, k = map.uuid + cut; o = tex.get(k); if (!o) tex.set(k, o = { p: [], n: [], u: [], map, cut }); }
      const col = mt.color || wh, ca = A.color; const flip = w.determinant() < 0;
      for (let q = 0; q < cnt; q++) {
        const j = flip ? q - q % 3 + (2 - q % 3) : q, i = ix ? ix.getX(j) : j;
        m.getVertexPosition(i, v).applyMatrix4(w); o.p.push(v.x, v.y, v.z);
        if (A.normal) { v.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); o.n.push(v.x, v.y, v.z); } else o.n.push(0, 1, 0);
        if (map) o.u.push(A.uv.getX(i), A.uv.getY(i)); else o.c.push(col.r * (ca ? ca.getX(i) : 1), col.g * (ca ? ca.getY(i) : 1), col.b * (ca ? ca.getZ(i) : 1));
      }
    }
    const out = [], mk = (o, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); if (o.c) g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); if (o.u) g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); out.push({ g, mat }); };
    if (flat.p.length) mk(flat, finish({ vertexColors: true, side: T.DoubleSide }));
    for (const o of tex.values()) { o.map.anisotropy = 4; mk(o, finish({ map: o.map, alphaTest: o.cut ? .4 : 0, side: T.DoubleSide })); }
    return out;
  }
  // Rounds off low-poly parts: neighbouring faces share their shading unless the corner between them is sharp (k: cosine of the sharpest angle kept smooth).
  function round(g, k) {
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, F = new Float32Array(n), at = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); b.cross(c); F[i] = b.x; F[i + 1] = b.y; F[i + 2] = b.z; for (let j = 0; j < 3; j++) { const q = i + j, id = Math.round(P.getX(q) * 500) + ',' + Math.round(P.getY(q) * 500) + ',' + Math.round(P.getZ(q) * 500); let l = at.get(id); if (!l) at.set(id, l = []); l.push(q); } }
    for (const l of at.values()) for (const q of l) { const i = q - q % 3, x = F[i], y = F[i + 1], z = F[i + 2], m = Math.hypot(x, y, z); if (!m) continue; let X = 0, Y = 0, Z = 0; for (const r of l) { const j = r - r % 3, u = F[j], v = F[j + 1], w = F[j + 2], o = Math.hypot(u, v, w); if (o && (x * u + y * v + z * w) / (m * o) >= k) { X += u; Y += v; Z += w; } } const o = Math.hypot(X, Y, Z) || 1, s = X * N.getX(q) + Y * N.getY(q) + Z * N.getZ(q) < 0 ? -1 : 1; N.setXYZ(q, s * X / o, s * Y / o, s * Z / o); }
  }
  const meshesOf = k => { const l = [], s = raw[k].scene; s.updateMatrixWorld(true); s.traverse(o => { if (o.isMesh) l.push(o); }); return l; };
  const boxOf = parts => { const b = new T.Box3(); parts.forEach(p => { p.g.computeBoundingBox(); b.union(p.g.boundingBox); }); return b; };
  // o: {h|len|w: target size, yaw}. Result stands on y = 0, centred on x and z.
  function fit(box, o) { const s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), k = o.h ? o.h / s.y : o.len ? o.len / s.x : o.w / Math.max(s.x, s.z); return new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-c.x, o.mid ? -c.y : -box.min.y, -c.z)); }
  // Fewer triangles for distant copies: snap points to a grid and drop what collapses.
  function thin(g, cell) {
    const P = g.attributes.position, K = g.attributes.color, U = g.attributes.uv, map = new Map(), id = [], at = []; for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) / cell) + ',' + Math.round(P.getY(i) / cell) + ',' + Math.round(P.getZ(i) / cell); let n = map.get(k); if (n == null) { n = at.length; map.set(k, n); at.push([0, 0, 0, 0]); } const a = at[n]; a[0] += P.getX(i); a[1] += P.getY(i); a[2] += P.getZ(i); a[3]++; id.push(n); }
    const p = [], c = [], u = [], seen = new Set(); for (let i = 0; i < P.count; i += 3) { const t = [id[i], id[i + 1], id[i + 2]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const key = t.slice().sort().join(); if (seen.has(key)) continue; seen.add(key); for (let j = 0; j < 3; j++) { const a = at[t[j]]; p.push(a[0] / a[3], a[1] / a[3], a[2] / a[3]); if (K) c.push(K.getX(i + j), K.getY(i + j), K.getZ(i + j)); if (U) u.push(U.getX(i + j), U.getY(i + j)); } }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (K) o.setAttribute('color', new T.Float32BufferAttribute(c, 3)); if (U) o.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); o.computeVertexNormals(); return o;
  }
  // Darken towards the ground so objects sit in the scene instead of floating on it.
  function ground(g, h) { const P = g.attributes.position; let K = g.attributes.color; if (!K) g.setAttribute('color', K = new T.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3)); for (let i = 0; i < P.count; i++) { const t = Math.min(1, Math.max(0, P.getY(i) / (h * .55))), k = .62 + .46 * t * (2 - t); K.setXYZ(i, K.getX(i) * k, K.getY(i) * (k * .985 + .015), K.getZ(i) * (k * .95 + .06)); } }
  function bake(k, o) {
    const id = k + JSON.stringify(o); if (cache[id]) return cache[id];
    const p = merge(meshesOf(k), new T.Matrix4().makeRotationY(o.yaw || 0)), M = fit(boxOf(p), o); p.forEach(q => { q.g.applyMatrix4(M); if (o.lod && !q.mat.alphaTest && q.g.attributes.position.count > 1100) q.g = thin(q.g, 10 / o.lod); if (!o.mid) { const b = boxOf([q]); ground(q.g, Math.max(1e-3, o.h || b.max.y)); q.mat.vertexColors = true; } q.g.computeBoundingSphere(); }); return cache[id] = p;
  }
  const group = (parts, sh) => { const g = new T.Group(); parts.forEach(p => { const m = new T.Mesh(p.g, p.mat); m.castShadow = sh !== false; m.receiveShadow = true; g.add(m); }); return g; };
  // Glossy car materials share one small reflection map.
  let env = null; const gloss = [];
  function reflections(R) {
    const s = new T.Scene(), add = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); return m; };
    const sky = new T.SphereGeometry(50, 24, 16), P = sky.attributes.position, C = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 50; c.set(y < 0 ? '#6f5a45' : '#dff2ff').lerp(new T.Color(y < 0 ? '#2c2620' : '#2f8fe8'), Math.min(1, Math.abs(y) * 1.5)); C.push(c.r, c.g, c.b); } sky.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    s.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); const w = new T.Color(5, 5, 4.6); for (const z of [-1, 1]) add(new T.PlaneGeometry(60, 5), w, 0, 24, z * 16).rotation.x = Math.PI / 2; add(new T.PlaneGeometry(8, 8), w, -30, 18, 10).lookAt(0, 0, 0);
    const p = new T.PMREMGenerator(R); env = p.fromScene(s, .03).texture; p.dispose(); gloss.forEach(m => { m.envMap = env; m.needsUpdate = true; });
  }
  const shiny = o => { const m = new T.MeshPhysicalMaterial(Object.assign({ envMap: env, envMapIntensity: .62, side: T.DoubleSide }, o)); gloss.push(m); return m; };
  const ROLE = {
    paint: c => shiny({ color: c, roughness: .32, metalness: .55, clearcoat: 1, clearcoatRoughness: .04 }), dark: () => shiny({ color: '#0d0f14', roughness: .3, metalness: .4, clearcoat: 1, clearcoatRoughness: .06 }),
    glass: () => shiny({ color: '#05070c', roughness: .04, metalness: .6, envMapIntensity: 1.5 }), rim: () => shiny({ color: '#c9ced8', roughness: .2, metalness: 1 }), trim: () => shiny({ color: '#15171c', roughness: .55, metalness: .2 }), tire: () => new T.MeshStandardMaterial({ color: '#15161a', roughness: .9, side: T.DoubleSide }),
    head: () => new T.MeshBasicMaterial({ color: '#f4fbff', side: T.DoubleSide }), tail: () => new T.MeshBasicMaterial({ color: '#ff2436', side: T.DoubleSide }),
  };
  const roles = { // which role each source material plays
    concept: n => /Paint 1/.test(n) ? 'paint' : /Paint 2|Mirror/.test(n) ? 'dark' : /Glass/.test(n) ? 'glass' : /Rim|Disc/.test(n) ? 'rim' : /Tire/.test(n) ? 'tire' : /Headlight/.test(n) ? 'head' : /Brakelight|Signal/.test(n) ? 'tail' : 'trim',
    wedge: n => ({ mat2: 'paint', mat17: 'glass', mat22: 'rim', mat14: 'tail', mat8: 'tail', mat15: 'head', mat25: 'head' })[n] || 'trim',
  };
  // Some models come with the front wheels turned as if steering. Turn each wheel until it is at its thinnest, so its axle points straight across and it spins true.
  function straighten(p, b) {
    if (b.max.z - b.min.z > (b.max.y - b.min.y) * .9) return; // a whole axle in one piece
    const wide = a => { const s = Math.sin(a), c = Math.cos(a); let lo = 1e9, hi = -1e9; for (const q of p) { const P = q.g.attributes.position; for (let i = 0; i < P.count; i += 3) { const z = P.getZ(i) * c - P.getX(i) * s; if (z < lo) lo = z; if (z > hi) hi = z; } } return hi - lo; };
    let best = 0, w = wide(0) * .97; for (let d = -45; d <= 45; d++) { const n = wide(d * Math.PI / 180); if (n < w) { w = n; best = d * Math.PI / 180; } } if (!best) return;
    p.forEach(q => q.g.rotateY(best)); const m = boxOf(p).getCenter(new T.Vector3()); p.forEach(q => q.g.translate(-m.x, -m.y, -m.z));
  }
  // Car: body parts by material, wheels on their own pivots so they can spin.
  function car(k, len, yaw, o) {
    o = o || {}; const all = meshesOf(k), wr = o.wheels || /wheel|tire_/i, isW = m => wr.test(m.name), R = new T.Matrix4().makeRotationY(yaw), whole = boxOf(merge(all, R)), F = fit(whole, { len }), M = F.clone().multiply(R), mine = {};
    const mk = r => mine[r] || (mine[r] = ROLE[r](o.color)), role = roles[k];
    const dress = (ms, M, wh) => { if (!role) { const p = merge(ms, M); p.forEach(q => { round(q.g, wh ? .62 : .8); const c = q.mat; q.mat = shiny({ map: c.map, vertexColors: c.vertexColors, alphaTest: c.alphaTest, roughness: .34, metalness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .5 }); }); return p; } const by = {}; ms.forEach(m => { const r = role(m.material.name); (by[r] = by[r] || []).push(m); }); return Object.keys(by).flatMap(r => merge(by[r], M).map(q => ({ g: q.g, mat: mk(r) }))); };
    const root = new T.Group(), body = group(dress(all.filter(m => !isW(m)), M)), wheels = [], sets = {}; root.add(body); let r = .4;
    all.filter(isW).forEach(m => { const q = m.name.match(/(Front|Rear)(L|R)/), id = q ? q[0] : m.name; (sets[id] = sets[id] || []).push(m); });
    for (const id in sets) { const p = dress(sets[id], M, true), b = boxOf(p), c = b.getCenter(new T.Vector3()); p.forEach(q => q.g.translate(-c.x, -c.y, -c.z)); straighten(p, b); const v = group(p); v.position.copy(c); r = (b.max.y - b.min.y) / 2; root.add(v); wheels.push(v); }
    const big = o.big; if (big) { const up = r * (big - 1) * 2 + .35; body.position.y = up; wheels.forEach(w => { w.scale.set(big, big, big); w.position.y = r * big; w.position.x *= 1.04; }); r *= big; whole.max.y += up / F.elements[0]; }
    const s = whole.getSize(new T.Vector3()).multiplyScalar(F.elements[0]); return { g: root, wheels, r, size: s, lift: body.position.y, paint: mine.paint || null };
  }
  window.ASSETS = { get env() { return env; }, reflections, raw, load, bake, group, car, merge, meshesOf, boxOf };
})();
