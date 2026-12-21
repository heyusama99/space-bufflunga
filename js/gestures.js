// One invisible layer over the whole screen. Any finger, anywhere:
//   drag = steer, hold still = nitro, flick = trick, tap = launch. A second finger also works as a hold.
// Tilt steering uses the motion sensor where there is one (the Android app, not the browser preview).
(function () {
  function pad(el, on) {
    let main = null; const held = new Set(), P = new Map(), now = () => performance.now();
    const ring = document.createElement('i'); ring.className = 'finger'; el.append(ring);
    const show = (x, y, c) => { ring.style.transform = `translate(${x}px,${y}px)`; ring.className = 'finger on ' + (c || ''); };
    const hold = p => { if (held.has(p.id)) return; held.add(p.id); on.hold(true); if (p === main) show(p.x, p.y, 'burn'); };
    const drop = p => { if (held.delete(p.id) && !held.size) on.hold(false); };
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {}
      const p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, ax: e.clientX, t: now(), far: 0, hist: [[now(), e.clientX, e.clientY]], fired: false }; P.set(p.id, p);
      if (!main) { main = p; show(p.x, p.y); } on.tap(e.pointerType); p.timer = setTimeout(() => { if (P.has(p.id) && p.far < 14) hold(p); }, 170);
    });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0)); const t = now(); p.hist.push([t, p.x, p.y]); while (p.hist.length > 2 && t - p.hist[0][0] > 100) p.hist.shift();
      if (p !== main) return; show(p.x, p.y, held.has(p.id) ? 'burn' : '');
      const h = p.hist[0], dx = p.x - h[1], dy = p.y - h[2]; if (Math.abs(dy) > 52 && Math.abs(dy) > Math.abs(dx) * 1.5 && t - (p.last || 0) > 220) { p.last = t; p.fired = true; p.hist = [[t, p.x, p.y]]; on.flick(0, Math.sign(dy)); return; } // fast up or down counts at once
      const d = p.x - p.ax; if (Math.abs(d) > 60) p.ax = p.x - Math.sign(d) * 60; on.steer(Math.abs(d) < 5 ? 0 : Math.max(-1, Math.min(1, d / 46)));
    });
    const up = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(p.id); clearTimeout(p.timer); const was = held.has(p.id); drop(p); const dt = now() - p.t, dx = p.x - p.x0, dy = p.y - p.y0;
      if (p === main) { main = null; on.steer(0); ring.className = 'finger'; } if (e.type === 'pointercancel' || was || p.fired) return;
      if (dt < 260 && Math.hypot(dx, dy) > 32) Math.abs(dx) > Math.abs(dy) ? on.flick(Math.sign(dx), 0) : on.flick(0, Math.sign(dy)); else if (dt < 260 && p.far < 14) on.click();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return { clear() { for (const p of P.values()) clearTimeout(p.timer); P.clear(); held.clear(); main = null; on.steer(0); on.hold(false); ring.className = 'finger'; } };
  }
  // Roll of the phone in degrees, right side down is positive, whichever way round it is held.
  const tilt = { ok: false, raw: 0, zero: 0, n: 0, start() {
    if (this.on) return; this.on = true; const go = () => addEventListener('devicemotion', e => {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null || Math.hypot(a.x, a.y, a.z) < 4) return; const q = ((screen.orientation && screen.orientation.angle) || 0) * Math.PI / 180, sx = a.x * Math.cos(q) - a.y * Math.sin(q), sy = a.x * Math.sin(q) + a.y * Math.cos(q);
      const d = Math.atan2(-sx, Math.hypot(sy, a.z)) * 180 / Math.PI; this.raw = this.ok ? this.raw + (d - this.raw) * .35 : d; this.ok = true;
    });
    try { const D = window.DeviceMotionEvent; if (D && D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') go(); }).catch(() => {}); else if (D) go(); } catch (e) {}
  }, centre() { this.zero = Math.max(-14, Math.min(14, this.raw)); },
  axis() { if (!this.ok) return 0; const d = this.raw - this.zero, m = Math.abs(d); return m < 2.5 ? 0 : Math.sign(d) * Math.min(1, (m - 2.5) / 17); } };
  window.GESTURES = { pad, tilt };
})();
