(() => { const o = {}, only = q => { q.root.children.forEach(m => { m.visible = m === q.body; }); return q.root; };
  const face = (id, cam, look, fov, x = {}) => { const h = CORE.GIANTS.find(d => d.id === id).h, q = artGiant(id, .4); return artPiece({ w: 1400, h: 1400, fov, cam: cam.map(v => v * h), look: look.map(v => v * h), ...x }, s => s.add(only(q))); };
  o.gary = face('dino', [-1.25, .62, -.28], [0, .76, 0], 40, { low: '#8a1bff', top: '#ffe0c0', hemi: 1.3, rim: '#ffc23d', rim2: '#ff5fd0', rimn: 4 });
  const car = (id, cam, c, x = {}) => artPiece({ w: 1400, h: 1000, fov: 26, cam, rim: '#fff0b0', rim2: '#7ae7ff', low: '#6f7bff', hemi: 1.7, keyn: 3, ...x }, s => { const k = artCar(id, { pitch: .42, yaw: x.yaw || 0, roll: x.roll || 0, wings: x.wings, paint: c }); s.add(k); });
  o.hatch = car('hatch', [9, 2.6, 13], '#ffd21f', { roll: -.12 });
  o.hatchf = car('hatch', [13, 2, 9], '#19c8ff', { roll: -.2 });
  o.racer = car('super', [9, 4, 13], null, { roll: -.2 });
  o.midas = car('midas', [10, 2.4, 12], null, { roll: -.15 });
  return o; })()
