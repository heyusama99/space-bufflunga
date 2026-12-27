// Studio shots of the game's own models on a clear background, for the icon and store pictures.
// artPiece({ w, h, fov, cam: [x,y,z], look: [x,y,z], key, rimc }, scene => {...}) gives a PNG data URL.
(() => {
  const T = THREE, R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); ASSETS.reflections(R);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0);
  window.artPiece = (o, fill) => {
    const s = new T.Scene(), c = new T.PerspectiveCamera(o.fov || 30, o.w / o.h, .1, 9000); s.fog = new T.Fog('#fff', 8000, 9000); c.position.set(...o.cam); if (o.up) c.up.set(...o.up); c.lookAt(...(o.look || [0, 0, 0]));
    const d = c.position.distanceTo(new T.Vector3(...(o.look || [0, 0, 0]))), L = (col, n, x, y, z, sh) => { const l = new T.DirectionalLight(col, n), v = new T.Vector3(x, y, z).applyQuaternion(c.quaternion).multiplyScalar(d); l.position.copy(v).add(new T.Vector3(...(o.look || [0, 0, 0]))); l.target.position.set(...(o.look || [0, 0, 0])); if (sh) { l.castShadow = true; l.shadow.mapSize.set(4096, 4096); const r = d * .5; Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: d * 4 }); l.shadow.bias = -.0004; l.shadow.normalBias = d * .0009; l.shadow.radius = 5; } s.add(l, l.target); };
    s.add(new T.HemisphereLight(o.top || '#bfd4ff', o.low || '#ff7ab0', o.hemi || 1.15)); L(o.key || '#fff0d0', o.keyn || 2.9, -.6, .8, .75, true); L(o.rim || '#ff4fd8', o.rimn || 3.6, 1, .25, -.75); L(o.rim2 || '#39d5ff', o.rimn || 3, -1, .1, -.8);
    fill(s, c); R.setPixelRatio(1); R.setSize(o.w * 2, o.h * 2, false); R.render(s, c); const a = document.createElement('canvas'); a.width = o.w; a.height = o.h; const g = a.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, o.w, o.h); return a.toDataURL('image/png');
  };
  window.artCar = (id, o = {}) => { const k = MODELS.car(id); k.under.visible = k.beams.visible = false; if (o.paint && k.paint) k.paint.color.set(o.paint); k.flame.visible = !!o.flame; if (o.flame) k.flame.scale.setScalar(o.flame); k.wings.visible = o.wings !== false; const g = new T.Group(); k.root.position.y = -1.4; g.add(k.root); g.rotation.order = 'YZX'; g.rotation.set(o.roll || 0, o.yaw || 0, o.pitch || 0); return g; };
  window.artGiant = (id, t = 0, act) => { const q = MODELS.giant({ ...CORE.GIANTS.find(d => d.id === id), x: 0 }); if (q.mixer) { if (act && q.acts[act]) { Object.values(q.acts).forEach(a => a.stop && a.stop()); q.acts[act].reset().play(); } q.mixer.update(t); } return q; };
})();
