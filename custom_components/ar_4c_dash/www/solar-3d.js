// AR 4C Dash: the solar page's house. Panels, inverter, battery and grid, with the light
// running the way the power goes, under a sky that follows the sun and the weather.
// Loaded by ar-4c-dash.js the first time the page is opened, with three.js and utilities-3d.js.
//
//   const S = make(THREE, Utilities3D), v = new S();     v.el is the canvas
//   v.set([{ kind: "villa", pv, bat, grid }], false)     which parts this house has
//   v.sol = { pv, bat, grid, home, soc, online }         kW (bat + charging, grid + buying), %; online: false when the grid is off
//   v.labels()                                           where each value belongs on the picture
//   v.size(w, h); v.live(seconds, hour, weather); v.draw(seconds)
//
// hour: 5.5 is sunrise and 19 is sunset, whatever the season (the dash works it out)
export default function make(T, Base) {
const H = Math.PI / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
class S extends Base {
  // photovoltaic glass: dark blue cells with fine silver lines
  cells() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 192; const x = c.getContext("2d");
    x.fillStyle = "#8d8f96"; x.fillRect(0, 0, 128, 192);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const g = x.createLinearGradient(i * 32, j * 32, i * 32 + 32, j * 32 + 32); g.addColorStop(0, "#0b1a38"); g.addColorStop(1, "#132c5c"); x.fillStyle = g; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // a lit room behind glass: brighter at the ceiling, a hint of curtain
  room() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "#ffd79a"); g.addColorStop(0.35, "#f4ac58"); g.addColorStop(1, "#8a4a1c"); x.fillStyle = g; x.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 9; i++) { x.fillStyle = "rgba(60,26,8," + (0.12 + 0.1 * (i % 2)) + ")"; x.fillRect(i * 3.4, 0, 1.8, 64); x.fillRect(128 - i * 2.4, 0, 1.2, 64); }
    x.fillStyle = "rgba(50,22,8,.55)"; x.fillRect(52, 44, 40, 20); x.fillRect(60, 38, 5, 8);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  // light that travels along a line in the floor (or a wire)
  stream(p, pts, col, r = 0.013) {
    const cv = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)), false, "catmullrom", 0.02), len = cv.getLength();
    this.add(p, new T.TubeGeometry(cv, 90, r * 0.8, 8), this.line, 0, 0, 0, false);
    const c = document.createElement("canvas"); c.width = 128; c.height = 4; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.4, "rgba(255,255,255,.12)"); g.addColorStop(0.9, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 4);
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.repeat.set(Math.max(1, len / 0.42), 1);
    const m = new T.MeshBasicMaterial({ map: t, color: col, toneMapped: false, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
    const o = this.add(p, new T.TubeGeometry(cv, 90, r * 1.7, 8), m, 0, 0, 0, false); o.renderOrder = 7;
    let k = 0, off = 0;
    return (dt, kw) => { // + along the line, - back
      const on = Math.abs(kw) > 0.02 ? 1 : 0; k += (on - k) * 0.08; m.opacity = k;
      if (on) { const back = kw < 0; t.repeat.x = Math.abs(t.repeat.x) * (back ? -1 : 1); off += dt * (0.45 + Math.min(1.3, Math.abs(kw) * 0.28)); t.offset.x = -off; }
    };
  }
  villa(p, spec) {
    const hasB = spec.bat !== false, hasG = spec.grid !== false, hasP = spec.pv !== false, none = () => {};
    this.line = this.std(0x6a563a, { metalness: 0.95, roughness: 0.3 });
    const wall = this.phy(0xa89c8e, { roughness: 0.85 }), roof = (this.roofM = this.phy(0x4a4346, { roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.25 }));
    const box = (w, h, d, m, x, y, z, s) => this.add(p, new T.BoxGeometry(w, h, d), m, x, y + h / 2, z, s);
    const y0 = 0.28, hx = -0.12, hz = -0.42;
    // the house: two dark volumes, thin roofs with a gold edge
    box(1.9, 0.05, 1.12, roof, hx, y0, hz);
    box(1.66, 0.5, 0.84, wall, hx, y0 + 0.05, hz - 0.04);
    box(1.96, 0.05, 1.14, roof, hx, y0 + 0.55, hz + 0.02);
    box(1.08, 0.44, 0.74, wall, hx - 0.2, y0 + 0.6, hz - 0.08);
    box(1.32, 0.045, 0.98, roof, hx - 0.2, y0 + 1.04, hz - 0.05);
    const edge = (w, d, x, y, z) => { box(w + 0.012, 0.012, 0.012, this.gold, x, y, z + d / 2, false); for (const s of [-1, 1]) box(0.012, 0.012, d, this.gold, x + (s * w) / 2, y, z, false); };
    edge(1.96, 1.14, hx, y0 + 0.57, hz + 0.02); edge(1.32, 0.98, hx - 0.2, y0 + 1.058, hz - 0.05);
    for (const s of [-1, 1]) this.add(p, new T.CylinderGeometry(0.012, 0.012, 0.5, 10), this.gold, hx + s * 0.92, y0 + 0.3, hz + 0.54);
    // windows: warmer the more the house uses
    const win = new T.MeshBasicMaterial({ map: this.room(), toneMapped: false }), pane = (w, h, x, y, z) => { this.add(p, new T.PlaneGeometry(w, h), this.pane, x, y, z + 0.006, false).renderOrder = 3; this.add(p, new T.PlaneGeometry(w, h), win, x, y, z, false); };
    const f1 = hz - 0.04 + 0.422, f2 = hz - 0.08 + 0.372;
    pane(0.86, 0.38, hx - 0.33, y0 + 0.28, f1); pane(0.42, 0.27, hx - 0.44, y0 + 0.83, f2); pane(0.3, 0.27, hx + 0.08, y0 + 0.83, f2);
    const side = this.add(p, new T.PlaneGeometry(0.5, 0.36), win, hx + 0.832, y0 + 0.29, hz - 0.02, false); side.rotation.y = H;
    for (const x of [-0.613, -0.33, -0.047]) box(0.012, 0.38, 0.012, this.graph, hx + x, y0 + 0.09, f1, false);
    box(0.012, 0.27, 0.012, this.graph, hx - 0.44, y0 + 0.695, f2, false);
    const door = box(0.17, 0.35, 0.012, this.gold, hx + 0.27, y0 + 0.05, f1 - 0.002, false);
    // the panels on the roof
    const pv = this.phy(0xffffff, { map: this.cells(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.55, emissive: 0x1d4584, emissiveIntensity: 0 });
    const arr = new T.Group();
    for (let i = 0; i < 4; i++) { const g = new T.Mesh(new T.PlaneGeometry(0.285, 0.5), pv); g.position.set((i - 1.5) * 0.3, 0, 0.012); g.receiveShadow = true; arr.add(g); const f = new T.Mesh(new T.BoxGeometry(0.297, 0.512, 0.018), this.gold); f.position.set((i - 1.5) * 0.3, 0, 0); f.castShadow = true; arr.add(f); }
    arr.rotation.x = -H + 0.62; arr.position.set(hx - 0.2, y0 + 1.24, hz - 0.03); p.add(arr);
    const arr2 = new T.Group(); { const g = new T.Mesh(new T.PlaneGeometry(0.285, 0.46), pv), f = new T.Mesh(new T.BoxGeometry(0.297, 0.472, 0.018), this.gold); g.position.z = 0.012; arr2.add(f, g); const g2 = g.clone(), f2b = f.clone(); g2.position.x = f2b.position.x = 0.3; arr2.add(g2, f2b); }
    arr2.rotation.x = -H + 0.5; arr2.position.set(hx + 0.52, y0 + 0.74, hz + 0.0); p.add(arr2);
    // the battery: a slim slab; the line of light is its level
    const bx = 1.2, bz = 0.52, BW = 0.56, lm = new T.MeshBasicMaterial({ color: 0x6cc7f0, toneMapped: false }); let lv = { scale: {} };
    if (hasB) {
    box(BW, 1.04, 0.2, this.phy(0x6a6468, { roughness: 0.42, metalness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.25 }), bx, y0, bz); box(BW + 0.015, 0.012, 0.215, this.gold, bx, y0 + 1.025, bz); box(BW + 0.015, 0.012, 0.215, this.gold, bx, y0 + 0.02, bz);
    this.digits(p, bx, y0 + 0.855, bz + 0.103, BW * 0.96);
    box(0.06, 0.64, 0.01, this.std(0x0a090a), bx, y0 + 0.1, bz + 0.102, false);
    lv = this.add(p, new T.BoxGeometry(0.034, 1, 0.014), lm, bx, y0 + 0.11, bz + 0.106, false); lv.geometry.translate(0, 0.5, 0);
    }
    // the grid: a slender pylon and its wires
    const gx = -1.42, gz = 0.32;
    if (hasG) {
    const rod = (a, b, r = 0.011) => this.tube(p, [a, a.map((v, i) => (v + b[i]) / 2), b], r, this.graph2);
    const py = 1.75; for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod([gx + sx * 0.15, y0, gz + sz * 0.15], [gx + sx * 0.025, y0 + py, gz + sz * 0.025]);
    for (let i = 0; i < 5; i++) { const a = 0.15 - 0.125 * (i / 5), b = 0.15 - 0.125 * ((i + 1) / 5), ya = y0 + (py * i) / 5, yb = y0 + (py * (i + 1)) / 5, s = i % 2 ? 1 : -1; rod([gx - s * a, ya, gz + a], [gx + s * b, yb, gz + b], 0.007); rod([gx + a, ya, gz - s * a], [gx + b, yb, gz + s * b], 0.007); }
    // a lamp on top: green while the grid is there, red and slowly pulsing when it's off (only with a sensor for it)
    this.lampM = new T.MeshBasicMaterial({ color: 0x5fe39a, toneMapped: false }); this.lampO = this.add(p, new T.SphereGeometry(0.036, 20, 14), this.lampM, gx, y0 + py + 0.045, gz, false);
    this.lampH = new T.Sprite(new T.SpriteMaterial({ map: this.dot, color: 0x5fe39a, toneMapped: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); this.lampH.position.set(gx, y0 + py + 0.045, gz); p.add(this.lampH);
    for (const [h, w] of [[1.28, 0.34], [1.55, 0.25]]) { rod([gx - w, y0 + h, gz], [gx + w, y0 + h, gz], 0.012); for (const s of [-1, 1]) this.add(p, new T.SphereGeometry(0.022, 12, 8), this.gold, gx + s * w, y0 + h - 0.03, gz); }
    }
    // the inverter, on the wall: everything runs through it. Its dial shows what is feeding it
    const ix = 0.51, iz = f1 + 0.055, iy = y0 + 0.13, ih = 0.32;
    box(0.3, ih, 0.1, this.phy(0x2a272b, { roughness: 0.36, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.2 }), ix, iy, iz); box(0.31, 0.01, 0.11, this.gold, ix, iy + ih - 0.012, iz, false); box(0.31, 0.01, 0.11, this.gold, ix, iy + 0.002, iz, false);
    const dm = new T.MeshBasicMaterial({ color: 0xffb648, toneMapped: false }), dial = this.add(p, new T.TorusGeometry(0.066, 0.0095, 10, 60), dm, ix, iy + 0.18, iz + 0.053, false); this.add(p, new T.CircleGeometry(0.056, 40), this.std(0x050506, { roughness: 0.25 }), ix, iy + 0.18, iz + 0.052, false);
    const dg = this.add(p, new T.PlaneGeometry(0.42, 0.42), new T.MeshBasicMaterial({ map: this.dot, color: 0xffb648, toneMapped: false, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false }), ix, iy + 0.18, iz + 0.056, false); dg.renderOrder = 6;
    for (let i = 0; i < 3; i++) box(0.12, 0.006, 0.004, this.gold, ix, iy + 0.035 + i * 0.018, iz + 0.051, false);
    // the flows. Solar and grid go into the inverter; the house and the battery are fed from it
    const f = y0 + 0.012, sl = y0 + 0.062, w1 = f1 + 0.03;
    const sPV = !hasP ? none : this.stream(p, [[0.3, y0 + 1.03, -0.14], [0.36, y0 + 1.0, -0.1], [0.36, y0 + 0.66, -0.08], [0.4, y0 + 0.615, 0], [ix, y0 + 0.615, 0.1], [ix, y0 + 0.612, 0.185], [ix, y0 + 0.5, 0.187], [ix, y0 + 0.485, 0.12], [ix, iy + ih, iz]], 0xffb648);
    const sGR = !hasG ? none : this.stream(p, [[gx, f, gz + 0.02], [gx + 0.02, f, 0.72], [gx + 0.2, f, 0.78], [ix - 0.32, f, 0.78], [ix - 0.12, f, 0.74], [ix - 0.08, f, 0.5], [ix - 0.08, f, 0.17], [ix - 0.08, sl, 0.15], [ix - 0.08, sl, w1 + 0.03], [ix - 0.08, iy, iz]], 0x7fe0ae);
    const sBT = !hasB ? none : this.stream(p, [[ix + 0.08, iy, iz], [ix + 0.08, sl, w1 + 0.03], [ix + 0.08, sl, 0.15], [ix + 0.08, f, 0.17], [ix + 0.08, f, 0.46], [ix + 0.14, f, bz], [bx - BW / 2, f, bz]], 0x63c4f2);
    const sHM = this.stream(p, [[ix - 0.15, iy + 0.24, iz - 0.01], [ix - 0.19, iy + 0.29, w1 - 0.012], [ix - 0.23, iy + 0.305, w1 - 0.012], [hx + 0.14, iy + 0.305, w1 - 0.012], [hx + 0.06, iy + 0.29, w1 - 0.02]], 0xfff0d8);
    const warm = this.add(p, new T.PlaneGeometry(2.3, 0.95), new T.MeshBasicMaterial({ map: this.dot, color: 0xff9a3c, toneMapped: false, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false }), hx - 0.1, y0 + 0.004, 0.3, false); warm.rotation.x = -H; warm.renderOrder = 1;
    this.lawn(p, y0, [[hx, hz + 0.02, 1.0, 0.62]].concat(hasB ? [[bx, bz, 0.33, 0.17]] : [], hasG ? [[gx, gz, 0.2, 0.2]] : []));
    const st = { pv: 0, home: 0, soc: null }; let last = null;
    return (t, v) => {
      const d = this.sol, dt = last === null ? 0 : Math.min(0.1, t - last); last = t; const e = 0.05;
      st.pv += (d.pv - st.pv) * e; st.home += (d.home - st.home) * e; if (d.soc != null) st.soc = st.soc === null ? d.soc : st.soc + (d.soc - st.soc) * e;
      sPV(dt, d.pv); sBT(dt, d.bat); sGR(dt, d.grid); sHM(dt, d.home);
      // the dial takes the colour of its biggest source
      const src = d.pv >= Math.max(-d.bat, d.grid) && d.pv > 0.02 ? 0xffb648 : -d.bat >= d.grid && d.bat < -0.02 ? 0x63c4f2 : 0x7fe0ae; dm.color.lerp(this._c.set(src), 0.08); dg.material.color.copy(dm.color); dg.material.opacity = (0.16 + 0.2 * this.dark) * (0.9 + 0.1 * Math.sin(t * 2)); dial.rotation.z = t * 0.4;
      const w = clamp(0.35 + st.home * 0.32, 0.3, 1.25); const dk = this.dark; win.color.setRGB(0.03 + clamp(w, 0.35, 1) * dk * 0.97, 0.045 + clamp(w, 0.35, 1) * dk * 0.95, 0.075 + clamp(w, 0.35, 1) * dk * 0.92); warm.material.opacity = 0.36 * clamp(w, 0, 1) * dk;
      pv.emissiveIntensity = clamp(st.pv * 0.13, 0, 0.55) * (0.92 + 0.08 * Math.sin(t * 1.4));
      lv.scale.y = 0.62 * clamp((st.soc === null ? 60 : st.soc) / 100, 0.03, 1); if (this.show) this.show(d.soc);
      if (hasG && this.lampO) { const k = d.online !== undefined && d.online !== null, off = d.online === false, b = off ? 0.62 + 0.38 * Math.sin(t * 3.2) : 1; this.lampO.visible = this.lampH.visible = k; this.lampM.color.set(off ? 0xff4a3d : 0x5fe39a).multiplyScalar(off ? 0.45 + 0.55 * b : 1); this.lampH.material.color.set(off ? 0xff3a2c : 0x5fe39a); this.lampH.scale.setScalar(off ? 0.55 : 0.26); this.lampH.material.opacity = off ? 0.85 * b : 0.5; } const act = Math.abs(d.bat) > 0.02 ? 0.85 + 0.35 * Math.sin(t * 2.2) : 0.7; lm.color.setRGB(0.36 * act, 0.74 * act, 0.98 * act);
    };
  }
  // the battery's own display: its level in figures
  digits(p, x, y, z, w) {
    const c = document.createElement("canvas"); c.width = 384; c.height = 176;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    this.add(p, new T.PlaneGeometry(w, (w * 176) / 384), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }), x, y, z, false).renderOrder = 6;
    this.show = (v) => {
      const s = v == null ? "" : Math.round(v) + "%"; if (s === this.shown) return; this.shown = s;
      const g = c.getContext("2d"); g.clearRect(0, 0, 384, 176); g.font = "500 " + (s.length > 3 ? 138 : 158) + "px Inter,Roboto,-apple-system,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#eaf7ff"; g.shadowColor = "rgba(108,199,240,.8)"; g.shadowBlur = 16; g.fillText(s, 192, 94); t.needsUpdate = true;
    };
    this.shown = null;
  }
  // where the values belong on the picture, in its pixels: over the panels, on the grid's and the battery's line, on the house
  labels() {
    const o = this.pieces[0], q = this._q || (this._q = new T.Vector3()); if (!o) return [];
    return [["pv", -0.32, 1.93, -0.5], ["home", -0.45, 0.585, 0], ["grid", -0.62, 0.29, 1.12], ["bat", 0.82, 0.29, 0.98]].map((a) => { q.set(a[1], a[2], a[3]).applyMatrix4(o.matrixWorld).project(this.cam); return { k: a[0], x: ((q.x + 1) / 2) * this._w, y: ((1 - q.y) / 2) * this._h }; });
  }
  // a short lawn round the house; the power lines and the buildings stay clear of it
  lawn(p, y0, keep) {
    const g = new T.ConeGeometry(0.0075, 1, 3, 1); g.translate(0, 0.5, 0);
    const n = 5200, im = new T.InstancedMesh(g, this.std(0xffffff, { roughness: 0.8 }), n), o = new T.Object3D(), c1 = new T.Color(0x2c4a22), c2 = new T.Color(0x5f7c38); let k = 0;
    const lines = [[-1.42, 0.3, -1.4, 0.74], [-1.4, 0.76, 0.4, 0.76], [0.43, 0.1, 0.43, 0.76], [0.59, 0.1, 0.59, 0.5], [0.6, 0.52, 1.2, 0.52]];
    const near = (x, z) => lines.some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / l, 0, 1); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 0.05; });
    const m = new T.Mesh(new T.CircleGeometry(1.72, 96), this.std(0x263a1f, { roughness: 1 })); m.rotation.x = -H; m.position.y = y0 + 0.002; m.receiveShadow = true; p.add(m); this.soil = m.material;
    const rn = (i, q) => { const z = Math.sin(i * q + 2.1) * 43758.5453; return z - Math.floor(z); };
    for (let i = 0; i < 16000 && k < n; i++) { const a = rn(i, 12.9898) * 6.28318, r = Math.sqrt(rn(i, 78.233)) * 1.71, x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(x, z) || keep.some((q) => Math.abs(x - q[0]) < q[2] && Math.abs(z - q[1]) < q[3])) continue;
      o.position.set(x, y0, z); o.rotation.set(0.45 * (rn(i, 3.1) - 0.5), a * 7, 0.45 * (rn(i, 5.7) - 0.5)); o.scale.set(1, 0.03 + 0.032 * rn(i, 9.1), 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k++, new T.Color().lerpColors(c1, c2, rn(i, 7.3) ** 1.6)); }
    im.count = k; im.receiveShadow = true; p.add(im); this.grass = im;
  }
  _materials() { super._materials(); this._c = new T.Color(); this.pane = this.phy(0x000000, { roughness: 0.04, ior: 1.6, transparent: true, blending: T.AdditiveBlending, envMapIntensity: 1.6, depthWrite: false }); this.graph2 = this.std(0x8b7a62, { metalness: 0.95, roughness: 0.34 }); }
}

// ---------------- the sky: time of day and weather ----------------
const mix = (a, b, t) => a + (b - a) * t, st01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const WX = { // cover, dark (thick cloud), rain, snow, fog, wind, bolt
  sunny: [0.0, 0, 0, 0, 0, 0.4, 0], partlycloudy: [0.42, 0.05, 0, 0, 0, 0.6, 0], cloudy: [0.9, 0.35, 0, 0, 0.05, 0.6, 0], rainy: [1, 0.55, 0.55, 0, 0.12, 0.8, 0],
  storm: [1, 0.85, 1, 0, 0.12, 1.6, 1], pouring: [1, 0.72, 1, 0, 0.14, 1.1, 0], lightning: [1, 0.8, 0, 0, 0.05, 1.2, 1], sleet: [1, 0.4, 0.4, 0.6, 0.15, 0.7, 0],
  fog: [0.7, 0.2, 0, 0, 1, 0.15, 0], windy: [0.5, 0.1, 0, 0, 0, 3.2, 0], snowy: [0.95, 0.2, 0, 1, 0.25, 0.4, 0] };
const FALL = `attribute vec4 a; attribute float b; uniform float t, k, wind, sp, amt; varying float v;
  float ph(){ return fract(t*sp*(.85+.3*fract(a.w*7.3))+a.w); }`;
class Sky extends S {
  constructor() {
    super(T); this.sol = { pv: 0, bat: 0, grid: 0, home: 0, soc: null }; const W = this.wx = new T.Group(); this.scene.add(W);
    { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 14, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,.84)"); g.addColorStop(0.35, "rgba(255,255,255,.74)"); g.addColorStop(0.7, "rgba(255,255,255,.3)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); this.floorM = this.floor.children[0].material; this.floorM.map.dispose(); this.floorM.map = new T.CanvasTexture(c); }
    this.key = this.scene.children.filter((o) => o.isDirectionalLight)[0];
    this.hemi = new T.HemisphereLight(0xbfd8f0, 0x3a3226, 0); this.scene.add(this.hemi);
    this.now = { h: null, w: WX.sunny.slice() }; this.dark = 1; this.drift = 0; this.flash = 0; this.next = 3;
    // backdrop: worked out small, shown large; clouds from layered noise
    this.rt = new T.WebGLRenderTarget(300, 260, { depthBuffer: false, type: T.HalfFloatType });
    this.su = { t: { value: 0 }, top: { value: new T.Color() }, hor: { value: new T.Color() }, sun: { value: new T.Vector2() }, glow: { value: new T.Color() }, cover: { value: 0 }, lit: { value: new T.Color() }, shade: { value: new T.Color() }, fl: { value: 0 }, asp: { value: 1 } };
    const vs = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
    const q = (m) => { const s = new T.Scene(), o = new T.Mesh(new T.PlaneGeometry(2, 2), m); o.frustumCulled = false; s.add(o); return s; };
    this.skyS = q(new T.ShaderMaterial({ uniforms: this.su, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; uniform float t, cover, fl, asp; uniform vec3 top, hor, glow, lit, shade; uniform vec2 sun;
      float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03+vec2(17.1,9.2); a *= .5; } return s; }
      void main(){ vec2 p = vec2(u.x*asp, u.y); float y = clamp((u.y-.18)/.82, 0., 1.); vec3 c = mix(hor, top, pow(y, .75));
        float d = distance(p, vec2(sun.x*asp, sun.y)); c += glow*(exp(-d*d*26.)*.5+exp(-d*3.4)*.3)*(1.-cover*.93);
        vec2 q = vec2(p.x*1.5, u.y*3.4/(0.55+u.y))+vec2(t, 0.); float f = fb(q*1.7+fb(q*1.1+t*.3)*.9); float th = mix(.78, .24, cover); float m = smoothstep(th, th+.28, f);
        float s2 = fb((q+vec2(-.06, .1))*1.7+fb(q*1.1+t*.3)*.9); float li = clamp(.55+(f-s2)*2.6, 0., 1.);
        vec3 cl = mix(shade, lit, li)+glow*exp(-d*3.)*.35; c = mix(c, cl, m*.92*smoothstep(.05,.4,u.y)); c += vec3(.75,.82,1.)*fl*(.35+.65*m); gl_FragColor = vec4(c, 1.); }` }));
    this.showS = q(this.showM = new T.ShaderMaterial({ uniforms: { m: { value: this.rt.texture } }, vertexShader: vs, depthTest: false, depthWrite: false, transparent: true, fragmentShader: "varying vec2 u; uniform sampler2D m; void main(){ gl_FragColor = vec4(min(texture2D(m, u).rgb, vec3(.93)), smoothstep(.0, .5, u.y));\n#include <colorspace_fragment>\n gl_FragColor.rgb += (fract(sin(dot(u, vec2(12.98,78.23)))*43758.5)-.5)/255.; }" }));
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // stars
    const sg = new T.BufferGeometry(), sp = [], ss = []; for (let i = 0; i < 260; i++) { const r = (k) => { const z = Math.sin(i * k + 1.3) * 43758.5; return z - Math.floor(z); }; sp.push(r(12.98) * 2 - 1, r(78.23) * 1.25 - 0.25, 0); ss.push(r(37.7)); }
    sg.setAttribute("position", new T.Float32BufferAttribute(sp, 3)); sg.setAttribute("s", new T.Float32BufferAttribute(ss, 1));
    this.starM = new T.ShaderMaterial({ uniforms: { k: { value: 0 }, t: { value: 0 }, px: { value: this.dpr } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: "attribute float s; uniform float t, px; varying float v; void main(){ v = (.35+.65*s*s)*(.75+.25*sin(t*(1.+s*2.)+s*40.))*smoothstep(-.25,.25,position.y); gl_Position = vec4(position.xy,0.,1.); gl_PointSize = px*(1.+1.6*s*s*s); }", fragmentShader: "uniform float k; varying float v; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,.97,.92,k*v*smoothstep(.5,.2,d)); }" });
    this.starS = new T.Scene(); const so = new T.Points(sg, this.starM); so.frustumCulled = false; this.starS.add(so);
    // sun, moon and the arc they travel
    const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false, transparent: true, depthWrite: false }, o));
    this.ap = (a) => new T.Vector3(Math.cos(a) * 2.02, 0.62 + Math.sin(a) * 2.02 * 0.82, -1.15); const pts = []; for (let i = 0; i <= 60; i++) pts.push(this.ap(Math.PI * (0.03 + 0.94 * (i / 60))));
    this.arcM = basic(0xf3d39a, { opacity: 0.4 }); W.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.005, 6), this.arcM));
    this.orb = new T.Mesh(new T.SphereGeometry(0.12, 40, 28), basic(0xfff0cf)); this.halo = new T.Sprite(new T.SpriteMaterial({ map: (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(Math.exp(-((i / 10) ** 2) * 5) * (1 - i / 10)).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(), color: 0xffb04a, toneMapped: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    const mc = document.createElement("canvas"); mc.width = 128; mc.height = 64; const mx = mc.getContext("2d"); mx.fillStyle = "#e9e6dc"; mx.fillRect(0, 0, 128, 64); for (let i = 0; i < 26; i++) { mx.fillStyle = "rgba(150,150,158,.28)"; mx.beginPath(); mx.arc((i * 37) % 128, (i * 23) % 64, 2 + (i % 5) * 1.8, 0, 7); mx.fill(); }
    const mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; this.moon = new T.Mesh(new T.SphereGeometry(0.095, 40, 28), basic(0xffffff, { map: mt })); W.add(this.halo, this.orb, this.moon);
    // clouds near the house
    this.puffs = []; const tx = [1, 2, 3].map((z) => this.puff(z)); for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tx[i % 3], transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })), w = 1.5 + (i % 4) * 0.35; s.scale.set(w, w * 0.5, 1); s.userData = { x: (i / 9) * 6.4, y: 2.08 + ((i * 0.37) % 0.75), z: i % 3 === 0 ? -0.75 : -1.7, v: 0.05 + 0.03 * (i % 3), k: i }; s.renderOrder = 8 + (i % 3 === 0 ? 1 : 0); W.add(s); this.puffs.push(s); }
    this.rainM = this.falling(620, 2.3, `v = b>.5 ? 0. : 1.; float p = ph(); float y = mix(3.4, a.z, p); if (b>.5) y += .15; vec3 q = vec3(a.x+wind*(y-.3)*-.16, max(y, a.z), a.y);`, "vec3(.78,.87,.97)", 0.5);
    this.snowM = this.flakes(420); this.dropM = this.splash(240);
    // lightning
    this.boltM = basic(0xeaf0ff, { opacity: 0, blending: T.AdditiveBlending }); this.bolt = new T.Mesh(new T.BufferGeometry(), this.boltM); W.add(this.bolt);
    // ground mist
    this.mists = []; for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tx[i % 3], transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); s.scale.set(3.2, 1.0, 1); s.userData = { x: i * 0.9, y: 0.42 + (i % 3) * 0.2, z: i % 2 ? 1.1 : -0.1 + (i % 3) * 0.3 }; s.renderOrder = 12; W.add(s); this.mists.push(s); }
  }
  puff(z) { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d"), r = (k) => { const q = Math.sin(k * 91.7 + z * 17.3) * 43758.5; return q - Math.floor(q); };
    for (let i = 0; i < 90; i++) { const a = r(i) * 2 - 1, cx = 128 + a * 88, R = (16 + 26 * r(i + 200)) * (1 - Math.abs(a) * 0.55), cy = 82 - r(i + 400) * 42 * (1 - a * a), l = Math.round(196 + 59 * clamp((92 - cy) / 48, 0, 1)), g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(${l},${l},${l},.2)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  // the height where a drop lands: roofs, battery, lawn, floor
  top(x, z) { const i = (a, b, w, d) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2; return i(-0.32, -0.47, 1.32, 0.98) ? 1.37 : i(-0.12, -0.4, 1.96, 1.14) ? 0.89 : this.hasB !== false && i(1.2, 0.52, 0.56, 0.2) ? 1.32 : Math.hypot(x, z) < 1.9 ? 0.29 : 0.01; }
  seeds(n, two) { const A = [], B = [], P = []; for (let i = 0; i < n; i++) { const r = (k) => { const q = Math.sin(i * k + 0.7) * 43758.5; return q - Math.floor(q); }, x = r(12.9) * 5.2 - 2.6, z = r(78.2) * 3.6 - 1.7, a = [x, z, this.top(x, z), r(37.7)]; for (let j = 0; j < (two ? 2 : 1); j++) { A.push(...a); B.push(j); P.push(0, 0, 0); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("a", new T.Float32BufferAttribute(A, 4)); g.setAttribute("b", new T.Float32BufferAttribute(B, 1)); return g; }
  fm(sp, vs, fs) { return new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, wind: { value: 0 }, sp: { value: sp }, amt: { value: 1 }, px: { value: this.dpr } }, vertexShader: vs, fragmentShader: fs }); }
  put(o) { o.frustumCulled = false; o.renderOrder = 11; this.wx.add(o); return o; }
  falling(n, sp, body, col, al) { const m = this.fm(sp, FALL + `void main(){ ${body} v *= step(fract(a.w*13.7), amt); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, `uniform float k; varying float v; void main(){ gl_FragColor = vec4(${col}, k*v*${al}); }`); m.o = this.put(new T.LineSegments(this.seeds(n, true), m)); return m; }
  flakes(n) { const m = this.fm(0.16, "uniform float px;" + FALL + `void main(){ float p = ph(); float y = mix(3.4, a.z, p); v = smoothstep(0.,.05,p); vec3 q = vec3(a.x+sin(t*.8+a.w*40.)*.09+wind*(y-.3)*-.2, y, a.y+cos(t*.6+a.w*30.)*.07); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); gl_PointSize = px*(1.6+2.2*fract(a.w*5.1)); }`, "uniform float k; varying float v; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,1.,1.,k*v*smoothstep(.5,.15,d)); }"); m.o = this.put(new T.Points(this.seeds(n), m)); return m; }
  splash(n) { const m = this.fm(2.3, "uniform float px; varying float r;" + FALL + `void main(){ float p = ph(); r = p*4.; v = (p<.25 ? 1.-r : 0.)*step(fract(a.w*13.7), amt); gl_Position = projectionMatrix*viewMatrix*vec4(a.x, a.z+.012, a.y, 1.); gl_PointSize = px*16.; }`, "uniform float k; varying float v, r; void main(){ vec2 q = (gl_PointCoord-.5)*vec2(1.,2.6); float d = length(q), R = .1+.36*r; gl_FragColor = vec4(.85,.92,1.,k*v*.6*smoothstep(.07,.0,abs(d-R))); }"); m.o = this.put(new T.Points(this.seeds(n), m)); return m; }
  strike() { const mk = (x, y, z, x2, y2, w, P, I) => { const n = 11; let px = x; for (let i = 0; i <= n; i++) { const f = i / n, jx = i && i < n ? (Math.random() - 0.5) * 0.26 : 0, nx = mix(x, x2, f) + jx, ny = mix(y, y2, f), ww = w * (1 - f * 0.6), b = P.length / 3; P.push(nx - ww, ny, z, nx + ww, ny, z); if (i) I.push(b - 2, b, b - 1, b - 1, b, b + 1); if (w > 0.008 && i > 2 && i < 9 && Math.random() < 0.35) this._br.push([nx, ny]); px = nx; } };
    const P = [], I = [], x = (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.9); this._br = []; mk(x, 3.3, -1.9, x + (Math.random() - 0.5) * 0.8, 0.35, 0.011, P, I); this._br.slice(0, 3).forEach((q) => mk(q[0], q[1], -1.9, q[0] + (Math.random() - 0.5) * 1.1, q[1] - 0.5 - Math.random() * 0.5, 0.005, P, I));
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); this.bolt.geometry.dispose(); this.bolt.geometry = g; this.bolt.frustumCulled = false; this.flash = 1; }
  // what the metal, glass and wet stone mirror: the studio at night, the sky by day
  envFor(day, cover) { const st = new T.Scene(), g = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(0x060507).lerp(new T.Color(cover > 0.6 ? 0x8d979f : 0x4e86c4), day) }, b: { value: new T.Color(0x060507).lerp(new T.Color(cover > 0.6 ? 0xa3a9ad : 0xcfe0ee), day) }, c: { value: new T.Color(0x040304).lerp(new T.Color(0x3c464c), day) } }, vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 p; uniform vec3 a,b,c; void main(){ gl_FragColor = vec4(p.y>0. ? mix(b,a,pow(p.y,.5)) : mix(b,c,smoothstep(0.,.15,-p.y)), 1.); }" })); st.add(g);
    const soft = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); }, n = 1 - day * 0.72; soft(7, 3.2, 0, 8, 1.5, 0xfff1dc, 7 * n * (1 - cover * 0.4 * day)); soft(1.3, 13, -6, -1.6, 4.2, 0xffe3bd, 7 * n); soft(0.6, 13, 7, -1.6, 2.2, 0xdfe8ff, 6 * n); soft(9, 1.1, 0, 2.6, -9, 0xffe9cf, 3.2 * n);
    const pm = new T.PMREMGenerator(this.gl), r = pm.fromScene(st, 0.025); pm.dispose(); st.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); if (this.envT) this.envT.dispose(); this.envT = r; this.scene.environment = r.texture; }
  // a little lower on a phone: the page's title and tabs are over the top of the sky
  size(w, h) {
    if (!w || !h || (w === this._w && h === this._h)) return;
    super.size(w, h);
    if (h > w * 0.95) this.cam.setViewOffset(w, h, 0, -Math.round(h * 0.068), w, h); else this.cam.clearViewOffset();
  }
  set(specs, ring) {
    const b = specs[0].bat !== false;
    if (b !== (this.hasB !== false)) { this.hasB = b; [this.rainM, this.snowM, this.dropM].forEach((m) => { const q = m.o.geometry.attributes.a; for (let i = 0; i < q.count; i++) q.setZ(i, this.top(q.getX(i), q.getY(i))); q.needsUpdate = true; }); }
    super.set(specs, ring);
  }
  // h: the hour (sunrise 5.5, sunset 19); weather: a name from WX
  live(ts, h, weather) {
    const N = this.now, W = WX[weather] || WX.sunny; if (N.h === null) { N.h = h; N.w = W.slice(); }
    let dh = h - N.h; if (dh > 12) dh -= 24; if (dh < -12) dh += 24; N.h = (N.h + dh * 0.09 + 24) % 24; N.w = N.w.map((x, i) => mix(x, W[i], 0.035));
    const [cover, thick, rain, snow, fog, wind, storm] = N.w, dt = this.last ? Math.min(0.1, ts - this.last) : 0.016; this.last = ts; this.drift += dt * (0.012 + 0.03 * wind);
    const f = (N.h - 5.5) / 13.5, el = f >= 0 && f <= 1 ? Math.sin(f * Math.PI) : -Math.sin((((N.h - 19 + 24) % 24) / 10.5) * Math.PI) * 0.6, day = st01(-0.06, 0.32, el), gold = st01(-0.2, 0.04, el) * (1 - st01(0.1, 0.5, el)) * (1 - cover * 0.75), g2 = cover;
    const C = (a) => new T.Color(a), top = C(0x03050c).lerp(C(0x3f7fc4), day).lerp(C(0x33407c), gold * 0.8), hor = C(0x0c1322).lerp(C(0xb4d3ea), day).lerp(C(0xff7a32), gold * 0.92), grey = mix(1, 0.24, thick);
    top.lerp(C(0x0a0d13).lerp(C(0x6d7b89), day).multiplyScalar(grey), g2 * 0.88); hor.lerp(C(0x10141b).lerp(C(0xa9b3bb), day).multiplyScalar(mix(1, 0.3, thick)), g2 * 0.85);
    if (fog > 0.01) { const fc = C(0x171a20).lerp(C(0xb4babf), day); top.lerp(fc, fog * 0.8); hor.lerp(fc, fog * 0.85); }
    const u = this.su; u.top.value.copy(top); u.hor.value.copy(hor); u.cover.value = cover * (1 - fog * 0.6); u.t.value = this.drift; u.asp.value = this._w / this._h;
    u.lit.value.copy(C(0x1c2230).lerp(C(0xffffff), day).lerp(C(0xffb98a), gold * 0.7)).multiplyScalar(mix(1, 0.2, thick)); u.shade.value.copy(C(0x0a0d14).lerp(C(0x9fb0c0), day).lerp(C(0x7a5a6a), gold * 0.6)).multiplyScalar(mix(1, 0.14, thick));
    // sun or moon on the arc
    const up = f > -0.02 && f < 1.02, mf = ((N.h - 19 + 24) % 24) / 10.5, S0 = this.ap(Math.PI * (0.97 - 0.94 * clamp(f, 0, 1))), M0 = this.ap(Math.PI * (0.97 - 0.94 * clamp(mf, 0, 1))), clear = (1 - st01(0.45, 1, cover)) * (1 - fog * 0.85), edge = st01(-0.02, 0.05, f) * (1 - st01(0.95, 1.02, f));
    this.orb.position.copy(S0); this.halo.position.copy(up ? S0 : M0); this.halo.position.z += 0.02; this.orb.visible = up; this.orb.material.opacity = edge * mix(0.12, 1, clear); this.orb.material.color.set(0xffffff).lerp(C(0xffa24e), gold); this.halo.material.color.set(up ? 0xffd9a0 : 0x8fa4cc).lerp(C(0xff7d2a), up ? gold : 0);
    this.halo.scale.setScalar(up ? 1.05 + gold * 0.5 + 0.03 * Math.sin(ts) : 0.7); this.halo.material.opacity = (up ? edge * 0.6 : 0.35 * (1 - day)) * mix(0.06, 1, clear); this.moon.position.copy(M0); this.moon.visible = !up; this.moon.material.opacity = clamp(Math.min(mf, 1 - mf) * 12, 0, 1) * mix(0.08, 1, clear); this.moon.rotation.y = 0.6; this.arcM.opacity = 0.22 + 0.3 * day * (1 - cover * 0.6);
    const pv = S0.clone().project(this.cam); u.sun.value.set((pv.x + 1) / 2, (pv.y + 1) / 2); u.glow.value.set(0xffe2b0).lerp(C(0xff8a3c), gold).multiplyScalar(up ? edge * mix(0.75, 1.5, gold) : 0);
    // light: the sun crosses the sky, so the shadows cross the lawn
    const direct = day * (1 - cover * 0.82) * (1 - fog * 0.6), a = Math.PI * (0.93 - 0.86 * clamp(f, 0, 1)); if (up) this.key.position.set(Math.cos(a) * 6.5, 1.4 + 6 * Math.max(0, el), 3.6); else this.key.position.set(-3.5, 7, 3.5);
    this.key.color.set(0xb9c8ea).lerp(C(0xfff4e2), day).lerp(C(0xff9a55), gold); this.key.intensity = mix(0.62, 0.3, day) * (1 - cover * 0.4 * (1 - day)) + direct * 5.2 + gold * 1.6; this.hemi.intensity = 0.12 + day * mix(1.5, 2.1, cover) * mix(1, 0.55, thick); this.hemi.color.set(0xbfd8f0).lerp(C(0xc9ced2), cover);
    this.dark = clamp(1 - day * mix(1.15, 0.5, thick) + gold * 0.25, 0, 1);
    // rain, snow, fog
    [this.rainM, this.snowM, this.dropM].forEach((m) => { m.uniforms.t.value = ts; m.uniforms.wind.value = Math.min(1.6, wind); }); const rk = st01(0.05, 0.5, rain); this.rainM.uniforms.k.value = rk * mix(0.55, 0.8, day); this.rainM.uniforms.amt.value = this.dropM.uniforms.amt.value = 0.35 + 0.65 * rain; this.rainM.o.visible = this.dropM.o.visible = rk > 0.01; this.dropM.uniforms.k.value = rk; this.snowM.uniforms.k.value = snow * 0.9; this.snowM.o.visible = snow > 0.02;
    this.stone.roughness = mix(0.42, 0.14, rk); this.stone.clearcoat = mix(0.55, 1, rk); if (this.roofM) { this.roofM.roughness = mix(0.42, 0.12, rk); this.roofM.color.set(0x4a4346).lerp(C(0xe8edf2), snow * 0.85); } if (this.grass) { this.grass.position.y = -0.055 * snow; this.grass.visible = snow < 0.9; } if (this.soil) this.soil.color.set(0x263a1f).lerp(C(0xdfe6ec), snow * 0.8);
    const cc = u.lit.value.clone().lerp(hor, 0.12); this.puffs.forEach((s, i) => { const d = s.userData, x = ((d.x + this.drift * (3 + d.v * 20)) % 6.4) - 3.2; s.position.set(x, d.y + 0.03 * Math.sin(ts * 0.3 + i), d.z); const show = st01(i / 9 * 0.8, i / 9 * 0.8 + 0.3, cover) * (1 - fog * 0.7); s.material.opacity = show * 0.92 * st01(-3.2, -2.3, x) * (1 - st01(2.3, 3.2, x)); s.material.color.copy(cc); s.visible = s.material.opacity > 0.01; });
    const fc = hor.clone().lerp(C(0xffffff), 0.15 * day); this.mists.forEach((s, i) => { const d = s.userData; s.position.set(((d.x + this.drift * 2.2 * (1 + (i % 3) * 0.3)) % 6.3) - 3.15, d.y, d.z); s.material.opacity = fog * 0.5 * (1 - Math.abs(s.position.x) / 3.2); s.material.color.copy(fc); s.visible = s.material.opacity > 0.01; });
    // lightning: one flash at a time, never closer than four seconds
    if (storm > 0.7 && !this.still && ts > this.next) { this.next = ts + 4.2 + Math.random() * 4; this.strike(); } this.flash *= Math.pow(0.012, dt * 1.6); if (this.flash < 0.004) this.flash = 0; this.boltM.opacity = Math.min(1, this.flash * 1.6); this.bolt.visible = this.flash > 0; u.fl.value = this.flash * 0.5; this.key.intensity += this.flash * 2.2;
    this.starM.uniforms.k.value = (1 - st01(-0.25, 0.02, el)) * (1 - st01(0.3, 0.9, cover)) * (1 - fog); this.starM.uniforms.t.value = ts;
    const ek = Math.round(day * 5) + "." + (cover > 0.6 ? 1 : 0); if (ek !== this.ek && (!this.et || ts - this.et > 0.35)) { this.ek = ek; this.et = ts; this.envFor(Math.round(day * 5) / 5 * mix(1, 0.7, thick), cover); }
    this.floorM.color.set(0x0c0a0d).lerp(hor, 0.34 * day);
  }
  draw(t, pos) {
    const g = this.gl, o = this.pieces[0]; if (!o) return; const sway = this.still ? 0 : 1; o.position.set(0, 0, 0); o.rotation.y = -0.26 + sway * Math.sin(t * 0.21) * 0.15; o.glow.emissiveIntensity = 1.5 * (0.25 + 0.75 * this.dark); o.run(t, { on: [1] });
    this._n = (this._n || 0) + 1; if (this._n % 2 || this._n < 4) { g.setRenderTarget(this.rt); g.render(this.skyS, this.flat); g.setRenderTarget(null); }
    g.clear(); g.render(this.showS, this.flat); if (this.starM.uniforms.k.value > 0.01) g.render(this.starS, this.flat);
    this.wx.visible = false; this.root.scale.y = -1; g.shadowMap.autoUpdate = false; g.render(this.scene, this.cam); g.clearDepth(); g.render(this.floor, this.cam); g.clearDepth(); this.root.scale.y = 1; this.wx.visible = true; g.shadowMap.autoUpdate = true; g.render(this.scene, this.cam);
  }
}
  return Sky;
}
