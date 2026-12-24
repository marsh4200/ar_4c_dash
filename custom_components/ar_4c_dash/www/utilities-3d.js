// AR 4C Dash: the Utilities pieces (Sculpture and Gallery). Dark stone, champagne metal, glass,
// water and light; each one does what the real thing does, and only while it is on.
// Loaded by ar-4c-dash.js the first time the page is opened, together with three.js.
//
//   const u = new Utilities3D(THREE);           u.el is the canvas
//   u.set([{ kind, n, low }], ring)             the pieces, in the order of the page's sections
//   u.val[i] = { on: [0|1, …], temp: [°C|null, …], level: 0..1, set: [°C|null, …], say: ["52°", …] }
//   u.draw(seconds, pos)                        pos: the section in front (between two while swiping)
//   u.pick(x, y)                                -> { i, j }: the piece and its part under a tap
//
// kinds: pool (parts: pump, light) · irrigation (first zone, the others) · geyser (one per geyser)
//        borehole (pump; level) · plain (anything else)
const H = Math.PI / 2;
const near = (i, p, n) => { const d = i - p; return d - Math.round(d / n) * n; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default class Utilities3D {
  constructor(T) {
    this.T = T;
    this.still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
    const g = (this.gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }));
    this.el = g.domElement;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    g.setPixelRatio(this.dpr);
    g.toneMapping = T.ACESFilmicToneMapping;
    g.toneMappingExposure = 1.05;
    g.autoClear = false;
    g.shadowMap.enabled = true;
    g.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(24, 1, 0.1, 90);
    this.ray = new T.Raycaster();
    this.root = new T.Group();
    this.scene.add(this.root);
    this.pieces = [];
    this.val = [];
    this.ring = false;
    this._studio();
    this._floor();
    this._materials();
  }

  // soft boxes that the metal, glass and water reflect, and one warm light for the shadows
  _studio() {
    const T = this.T, st = new T.Scene();
    st.background = new T.Color(0x060507);
    const soft = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      st.add(m);
    };
    soft(7, 3.2, 0, 8, 1.5, 0xfff1dc, 7);
    soft(1.3, 13, -6, -1.6, 4.2, 0xffe3bd, 7);
    soft(0.6, 13, 7, -1.6, 2.2, 0xdfe8ff, 6);
    soft(9, 1.1, 0, 2.6, -9, 0xffe9cf, 3.2);
    soft(3, 0.5, 2, 1, 9, 0xfff1dc, 1.6);
    const pm = new T.PMREMGenerator(this.gl);
    this.scene.environment = pm.fromScene(st, 0.025).texture;
    pm.dispose();
    const k = new T.DirectionalLight(0xffe6c4, 1.5);
    k.position.set(-3.5, 7, 3.5);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    Object.assign(k.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 18 });
    k.shadow.bias = -0.0005;
    k.shadow.normalBias = 0.02;
    k.shadow.radius = 6;
    this.scene.add(k);
  }

  // the polished floor: a dark sheen over the pieces drawn upside down
  _floor() {
    const T = this.T, c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d"), q = x.createRadialGradient(128, 128, 20, 128, 128, 128);
    q.addColorStop(0, "rgba(12,10,13,.8)");
    q.addColorStop(0.55, "rgba(12,10,13,.86)");
    q.addColorStop(1, "rgba(12,10,13,0)");
    x.fillStyle = q;
    x.fillRect(0, 0, 256, 256);
    const tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    const fl = new T.Mesh(new T.PlaneGeometry(17, 17), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
    fl.rotation.x = -H;
    fl.position.y = -0.001;
    this.floor = new T.Scene();
    this.floor.add(fl);
  }

  _materials() {
    const T = this.T;
    const std = (this.std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c }, o)));
    const phy = (this.phy = (c, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c }, o)));
    this.stone = phy(0x1a171b, { roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 });
    this.gold = std(0xdcb87c, { metalness: 1, roughness: 0.24 });
    this.graph = std(0x38333a, { metalness: 0.9, roughness: 0.36 });
    this.glass = phy(0x000000, { roughness: 0.02, ior: 1.7, transparent: true, blending: T.AdditiveBlending, envMapIntensity: 1.5, depthWrite: false });
    this.touch = new T.MeshBasicMaterial({ visible: false }); // a finger-sized area round a thin part
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"), q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, "#fff");
    q.addColorStop(0.35, "rgba(255,255,255,.69)");
    q.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = q;
    x.fillRect(0, 0, 64, 64);
    this.dot = new T.CanvasTexture(c);
  }

  // ---- building blocks ----
  add(p, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
    const o = new this.T.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = shadow;
    p.add(o);
    return o;
  }
  turn(p, pts, mat, x, y, z, shadow) { return this.add(p, new this.T.LatheGeometry(pts.map((a) => new this.T.Vector2(a[0], a[1])), 96), mat, x, y, z, shadow); }
  arc(cx, cy, r, a0, a1, n = 8) { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); }
  tube(p, pts, r, mat, tension = 0.5) { return this.add(p, new this.T.TubeGeometry(new this.T.CatmullRomCurve3(pts.map((a) => new this.T.Vector3(a[0], a[1], a[2])), false, "catmullrom", tension), 70, r, 12), mat); }
  hoop(p, r, w, mat, y, x = 0, z = 0) { const o = this.add(p, new this.T.TorusGeometry(r, w, 12, 120), mat, x, y, z); o.rotation.x = H; return o; }
  mist(p, n, size, col) {
    const T = this.T, geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
    const o = new T.Points(geo, new T.PointsMaterial({ color: col, size, map: this.dot, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    o.frustumCulled = false;
    p.add(o);
    return o;
  }
  part(j) { const g = new this.T.Group(); g.userData.j = j; return g; }
  // still or moving water: rings from two points, with true normals so it reflects properly
  water(p, R, y, col, amp) {
    const geo = new this.T.RingGeometry(0.001, R, 96, 36);
    geo.rotateX(-H);
    const mat = this.phy(col, { roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.3, emissive: 0x0a6c8f, emissiveIntensity: 0 });
    const w = this.add(p, geo, mat, 0, y, 0, false), q = geo.attributes.position, nn = geo.attributes.normal, n = q.count;
    // what doesn't change from frame to frame is worked out once
    const src = [[0, 0, 1], [R * 0.45, -R * 0.3, 0.55]].map(([sx, sz, s]) => {
      const f = new Float32Array(n), e = new Float32Array(n), ux = new Float32Array(n), uz = new Float32Array(n);
      for (let i = 0; i < n; i++) { const dx = q.getX(i) - sx, dz = q.getZ(i) - sz, r = Math.hypot(dx, dz) + 0.02; f[i] = r * 15; e[i] = Math.exp(-r * 1.3) * s; ux[i] = dx / r; uz[i] = dz / r; }
      return { f, e, ux, uz };
    });
    let flat = -1;
    w.move = (t, A) => {
      const a = A * amp;
      if (A < 0.06 && flat === A) return; // lying still
      flat = A;
      for (let i = 0; i < n; i++) {
        let h = 0, gx = 0, gz = 0;
        for (let k = 0; k < 2; k++) { const s = src[k], f = s.f[i] - t * 3, d = Math.cos(f) * 15 * s.e[i]; h += Math.sin(f) * s.e[i]; gx += d * s.ux[i]; gz += d * s.uz[i]; }
        gx *= a; gz *= a;
        const L = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
        q.setY(i, h * a);
        nn.setXYZ(i, -gx * L, L, -gz * L);
      }
      q.needsUpdate = nn.needsUpdate = true;
    };
    return w;
  }

  // ---- the pieces: each returns run(t, v): v.on eased 0..1, v.temp, v.level ----
  // small glass mosaic, dark teal with fine joints
  tiles(rx, ry) {
    const T = this.T;
    if (!this.mosaic) {
      const c = (this.mosaic = document.createElement("canvas"));
      c.width = c.height = 128;
      const x = c.getContext("2d");
      x.fillStyle = "#0b2a33";
      x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 16; i++) { const k = Math.abs(Math.sin((i % 4) * 12.9 + (i >> 2) * 78.2)); x.fillStyle = "rgb(" + [24 + k * 22, 104 + k * 40, 124 + k * 44].map(Math.round).join(",") + ")"; x.fillRect((i % 4) * 32 + 1.5, (i >> 2) * 32 + 1.5, 29, 29); }
    }
    const t = new T.CanvasTexture(this.mosaic);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return this.std(0xffffff, { map: t, roughness: 0.3, emissive: 0x2fb4dc, emissiveMap: t, emissiveIntensity: 0.14 });
  }
  // a pool's surface: small crossing ripples
  ripples(p, w, d, y, amp) {
    const geo = new this.T.PlaneGeometry(w, d, 72, 36);
    geo.rotateX(-H);
    const o = this.add(p, geo, this.phy(0x0d5a74, { roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.14, envMapIntensity: 0.3, transparent: true, opacity: 0.55, emissive: 0x1597c4, emissiveIntensity: 0.1 }), 0, y, 0, false);
    const q = geo.attributes.position, nn = geo.attributes.normal, n = q.count;
    const wv = [[9, 17, 1.7, 1], [-7, 23, 2.1, 0.7], [15, -19, 2.6, 0.5], [21, 31, 1.9, 0.3]].map(([kx, kz, s, m]) => {
      const f = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = q.getX(i), z = q.getZ(i); f[i] = x * kx + z * kz + Math.sin(x * 2.3 - z * 1.9) * 1.1; }
      return { f, kx, kz, s, m };
    });
    let flat = -1;
    o.move = (t, A) => {
      const a = A * amp;
      if (A < 0.13 && flat === A) return; // lying still
      flat = A;
      for (let i = 0; i < n; i++) {
        let h = 0, gx = 0, gz = 0;
        for (let k = 0; k < 4; k++) { const v = wv[k], f = v.f[i] + t * v.s, c = Math.cos(f) * v.m; h += Math.sin(f) * v.m; gx += c * v.kx; gz += c * v.kz; }
        gx *= a; gz *= a;
        const L = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
        q.setY(i, h * a);
        nn.setXYZ(i, -gx * L, L, -gz * L);
      }
      q.needsUpdate = nn.needsUpdate = true;
    };
    return o;
  }
  // a swimming pool in stone, its long side in glass: the water, the steps and the mosaic can be seen
  pool(p) {
    const T = this.T, w = 2.42, d = 1.2, y0 = 0.36, y = 1.12, W = 2.84, zb = -0.81, zf = d / 2, wy = y - 0.075;
    const slab = (pts, lo, hi, b) => {
      const s = new T.Shape();
      pts.forEach((a, i) => (i ? s.lineTo(a[0], a[1]) : s.moveTo(a[0], a[1])));
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: hi - lo - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4 });
      g.rotateX(H); // the shape's y is the piece's z
      this.add(p, g, this.stone, 0, hi - b, 0).userData.j = 0;
    };
    const x = W / 2, c = 0.04, back = [[-x, zb + c], [-x + c, zb], [x - c, zb], [x, zb + c]];
    slab([[-x, zf]].concat(back, [[x, zf], [w / 2, zf], [w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, zf]]), 0.28, y, 0.014);
    slab([[-x, zf + 0.04]].concat(back, [[x, zf + 0.04]]), 0.281, y0, 0.01);
    // inside: floor, back, ends and three steps
    const k = 2.2, ph = y - y0, F = this.tiles(w * k, d * k), L = this.tiles(w * k, ph * k), S = this.tiles(d * k, ph * k), Q = this.tiles(0.5, 2.4), all = [F, L, S, Q];
    const face = (a, b, m, px, py, pz) => { const o = this.add(p, new T.PlaneGeometry(a, b), m, px, py, pz); o.userData.j = 1; return o; };
    face(w, d, F, 0, y0 + 0.002, 0).rotation.x = -H;
    face(w, ph, L, 0, y0 + ph / 2, -d / 2 + 0.001);
    for (const s of [-1, 1]) face(d, ph, S, s * (w / 2 - 0.001), y0 + ph / 2, 0).rotation.y = -s * H;
    for (let i = 0; i < 3; i++) { const h = ph * (0.74 - i * 0.24); this.add(p, new T.BoxGeometry(0.2, h, d - 0.01), Q, -w / 2 + 0.2 * (i + 0.5), y0 + h / 2, 0).userData.j = 1; }
    // the fine gold line round the water
    const bar = (a, h, b, px, py, pz) => this.add(p, new T.BoxGeometry(a, h, b), this.gold, px, py, pz);
    bar(w + 0.03, 0.018, 0.022, 0, y + 0.002, -d / 2 - 0.008);
    for (const s of [-1, 1]) bar(0.022, 0.018, d + 0.03, s * (w / 2 + 0.008), y + 0.002, 0);
    bar(w + 0.03, 0.016, 0.034, 0, y + 0.012, zf + 0.008);
    // the water, and the glass in front of it
    const body = this.phy(0x0a5672, { roughness: 0.05, transparent: true, opacity: 0.34, emissive: 0x118ab6, emissiveIntensity: 0.2, depthWrite: false, envMapIntensity: 0.2 });
    const f = this.add(p, new T.PlaneGeometry(w, wy - y0), body, 0, (wy + y0) / 2, zf - 0.012, false), g = this.add(p, new T.BoxGeometry(w + 0.02, ph + 0.02, 0.022), this.glass, 0, y0 + ph / 2, zf + 0.008, false);
    f.renderOrder = 3;
    g.renderOrder = 6;
    const a = this.ripples(p, w, d - 0.02, wy, 0.0016);
    a.renderOrder = 4;
    f.userData.j = g.userData.j = a.userData.j = 1;
    // the ladder
    const lx = w / 2 + 0.02, lz = -0.12;
    for (const s of [-1, 1]) this.tube(p, [[-0.05, -0.36], [-0.05, 0.1], [-0.03, 0.34], [0.08, 0.45], [0.21, 0.36], [0.25, 0.16], [0.25, 0]].map((q) => [lx + q[0], y + q[1], lz + 0.15 * s]), 0.017, this.gold);
    for (const h of [-0.26, -0.1]) bar(0.05, 0.014, 0.3, lx - 0.05, y + h, lz);
    const pl = new T.PointLight(0x4fd0ff, 0, 4.5, 1.4);
    pl.position.set(0, 0.75, 1.9);
    p.add(pl);
    return (t, v) => {
      const l = v.on[1];
      a.move(t, 0.12 + v.on[0]);
      all.forEach((m) => (m.emissiveIntensity = 0.14 + 1.15 * l));
      a.material.emissiveIntensity = 0.1 + 0.5 * l;
      body.emissiveIntensity = 0.2 + 0.55 * l;
      pl.intensity = 0.7 * l;
    };
  }

  irrigation(p, spec) {
    const T = this.T;
    this.turn(p, [[0, 0.285], [1.5, 0.285], [1.5, 0.3], [0, 0.3]], this.std(0x0d0f0c, { roughness: 0.95 }));
    const bl = new T.ConeGeometry(0.013, 1, 5, 5);
    bl.translate(0, 0.5, 0);
    const bp = bl.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setX(i, bp.getX(i) + bp.getY(i) ** 2 * 0.22);
    bl.computeVertexNormals();
    const n = 900, im = new T.InstancedMesh(bl, this.std(0xffffff, { roughness: 0.55, metalness: 0.15 }), n), o = new T.Object3D(), c1 = new T.Color(0x2c4029), c2 = new T.Color(0x6e7a45);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, r = 0.5 + Math.sqrt(i / n) * 0.96;
      o.position.set(Math.cos(a) * r, 0.29, Math.sin(a) * r);
      o.rotation.set(0, a * 7, 0);
      o.scale.set(1, 0.2 + 0.17 * Math.abs(Math.sin(i * 12.99)), 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, new T.Color().lerpColors(c1, c2, Math.abs(Math.sin(i * 78.2))));
    }
    im.castShadow = im.receiveShadow = true;
    p.add(im);
    const s = this.part(0);
    this.turn(s, [[0, 0.29], [0.2, 0.29], [0.2, 0.32], [0.05, 0.36], [0.026, 0.5], [0.022, 1.5], [0.05, 1.56], [0.05, 1.62], [0, 1.64]], this.gold);
    this.add(s, new T.CylinderGeometry(0.4, 0.4, 1.5, 12), this.touch, 0, 1, 0, false);
    p.add(s);
    const at = [];
    if (spec.low) {
      const low = this.part(1);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.0944 + 0.5, x = Math.cos(a) * 1.05, z = Math.sin(a) * 1.05;
        at.push([x, z]);
        this.turn(low, [[0, 0.29], [0.07, 0.29], [0.02, 0.33], [0.014, 0.78], [0.035, 0.82], [0, 0.85]], this.gold, x, 0, z);
        this.add(low, new T.CylinderGeometry(0.22, 0.22, 0.7, 8), this.touch, x, 0.6, z, false);
      }
      p.add(low);
    }
    const A = 30, B = 40, m1 = this.mist(p, A * B, 0.05, 0xcfe9f5), m2 = spec.low ? this.mist(p, 3 * 10 * 20, 0.036, 0xcfe9f5) : null;
    const fly = (m, on, heads, k, spin, t) => {
      m.visible = on > 0.02;
      m.material.opacity = on * 0.62;
      if (!m.visible) return;
      const r = m.geometry.attributes.position;
      let i = 0;
      for (const [x, y, z, cnt, per, R, up, dn] of heads)
        for (let q = 0; q < cnt; q++) {
          const an = (q / cnt) * 6.28318 + spin * t, ca = Math.cos(an), sa = Math.sin(an), wide = q % 2 ? 1 : 0.72, high = q % 2 ? 1 : 1.25;
          for (let e = 0; e < per; e++) { const f = (e / per + t * k) % 1, rr = R * f * wide; r.setXYZ(i++, x + ca * rr, y + up * 4 * f * (1 - f) * high - dn * f * f, z + sa * rr); }
        }
      r.needsUpdate = true;
    };
    const h1 = [[0, 1.62, 0, A, B, 1.38, 0.3, 1.28]], h2 = at.map(([x, z]) => [x, 0.84, z, 10, 20, 0.32, 0.11, 0.42]);
    return (t, v) => { fly(m1, v.on[0], h1, 0.088, 0.05, t); if (m2) fly(m2, v.on[1], h2, 0.2, 0.1, t); };
  }

  // satin columns; the line of light on each is its temperature
  // a geyser with a thermostat (spec.th[j]) has its water temperature on its front, and a gold mark on the light at the set temperature
  geyser(p, spec) {
    const T = this.T, cols = [], n = clamp(spec.n || 1, 1, 3), th = spec.th || []; // th[j]: 1 water temperature, 2 with a set temperature too
    const col = (j, x, z, R, h) => {
      const q = this.part(j), t = !!th[j];
      this.turn(q, [[0, 0], [R * 0.92, 0], [R * 0.92, 0.05], [R, 0.05], ...this.arc(R - R * 0.55, h - R * 0.55, R * 0.55, 0, H, 16), [0, h]], this.graph);
      for (const y of [0.07, h - R * 0.62]) this.hoop(q, R + 0.004, 0.014, this.gold, y);
      this.turn(q, [[0, h - 0.01], [0.07, h - 0.01], [0.07, h + 0.1], [0.045, h + 0.13], [0, h + 0.13]], this.gold);
      const full = h - R * 0.62 - 0.42, lh = t ? full - R * 0.78 : full;
      this.add(q, new T.BoxGeometry(t ? 0.06 : 0.05, lh, 0.012), this.std(0x0a090a, { roughness: 0.4 }), 0, 0.24 + lh / 2, R + 0.001, false);
      const mat = new T.MeshBasicMaterial({ color: 0xffa050, toneMapped: !t }), bar = this.add(q, new T.BoxGeometry(t ? 0.04 : 0.028, 1, 0.016), mat, 0, 0.24, R + 0.004, false);
      bar.geometry.translate(0, 0.5, 0);
      let mark = null, show = null;
      if (t) {
        mark = new T.Group();
        { const tri = new T.Shape(); tri.moveTo(0.034, 0); tri.lineTo(0.105, 0.04); tri.lineTo(0.105, -0.04); tri.closePath(); const m = this.add(mark, new T.ExtrudeGeometry(tri, { depth: 0.014, bevelEnabled: false }), new T.MeshBasicMaterial({ color: 0xf3d39a, toneMapped: false }), 0, 0, -0.004, false); m.rotation.y = 0.06; }
        mark.position.set(0, 0.24, R + 0.004); q.add(mark);
        const c = document.createElement("canvas"); c.width = 512; c.height = 256;
        const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
        const a = 1.42, dh = (a * R) / 2;
        this.add(q, new T.CylinderGeometry(R + 0.006, R + 0.006, dh, 40, 1, true, -a / 2, a), new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false }), 0, 0.24 + lh + R * 0.42, 0, false).renderOrder = 6;
        let was = null;
        show = (v) => { const s = v == null ? "" : v; if (s === was) return; was = s; const g = c.getContext("2d"); g.clearRect(0, 0, 512, 256); g.font = "300 214px Inter,Roboto,-apple-system,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff3e2"; g.shadowColor = "rgba(255,170,90,.75)"; g.shadowBlur = 20; g.fillText(s, 272, 138); tx.needsUpdate = true; };
      }
      q.position.set(x, 0.28, z); q.rotation.y = x < 0 ? 0.12 : -0.1; p.add(q);
      const pl = new T.PointLight(0xff8a3c, 0, 3.2, 1.7); pl.position.set(x, 0.9, z + R + 0.45); p.add(pl);
      const cool = new T.Color(0x7a6248), warm = new T.Color(2.6, 1.05, 0.38), cold = new T.Color(0x4fb0ee), mid = new T.Color(0xffc27c), hot = new T.Color(0xff8420); let len = 0.4, mk = null;
      cols.push((tm, v) => {
        const on = v.on[j], tp = v.temp[j], k = (x) => clamp((x - 20) / 55, 0.03, 1), to = tp == null ? 0.18 + 0.62 * on : t ? k(tp) : clamp((tp - 20) / 50, 0.05, 1);
        len += (to - len) * 0.06; bar.scale.y = lh * len;
        if (t) { if (tp != null) (tp < 45 ? mat.color.lerpColors(cold, mid, clamp((tp - 30) / 15, 0, 1)) : mat.color.lerpColors(mid, hot, clamp((tp - 45) / 12, 0, 1))).multiplyScalar(0.72 + on * (0.24 + 0.04 * Math.sin(tm * 1.6))); const w = (v.set || [])[j]; mark.visible = w != null; if (w != null) { const s = lh * k(w); mk = mk === null ? s : mk + (s - mk) * 0.18; mark.position.y = 0.24 + mk; } show(tp == null ? null : (v.say || [])[j]); }
        else mat.color.lerpColors(cool, warm, on * (0.88 + 0.12 * Math.sin(tm * 1.6)));
        pl.intensity = 3.2 * on;
      });
    };
    if (n === 1) col(0, 0, 0, 0.66, 2.3); else if (n === 2) { col(0, -0.42, -0.12, 0.62, 2.3); col(1, 0.86, 0.5, 0.36, 1.32); } else { col(0, -0.56, 0.1, 0.62, 2.3); col(1, 0.74, -0.5, 0.42, 1.75); col(2, 0.86, 0.72, 0.34, 1.2); }
    return (t, v) => cols.forEach((f) => f(t, v));
  }

  // a glass cylinder; the water in it is the tank's level
  borehole(p) {
    const T = this.T, q = this.part(0), top = 2.5;
    this.turn(q, [[0, 0.28], [1.02, 0.28], [1.02, 0.4], [0.98, 0.44], [0, 0.44]], this.graph);
    this.hoop(q, 1, 0.014, this.gold, 0.44);
    this.turn(q, [[0, top], [0.98, top], [1.02, top + 0.03], [1.02, top + 0.12], [0.96, top + 0.16], [0, top + 0.16]], this.graph);
    this.hoop(q, 1, 0.014, this.gold, top + 0.005);
    this.add(q, new T.CylinderGeometry(0.95, 0.95, top - 0.44, 96, 1, true), this.glass, 0, (top + 0.44) / 2, 0, false).renderOrder = 5;
    const body = this.phy(0x06303f, { roughness: 0.06, transparent: true, opacity: 0.7, emissive: 0x07455c, emissiveIntensity: 0.35, depthWrite: false });
    const vol = this.add(q, new T.CylinderGeometry(0.92, 0.92, 1, 96, 1, true), body, 0, 0.44, 0, false);
    vol.geometry.translate(0, 0.5, 0);
    vol.renderOrder = 2;
    const w = this.water(q, 0.92, 1, 0x0a3a4a, 0.005);
    w.renderOrder = 3;
    this.tube(q, [[1.42, 0.28, 0], [1.42, 1.2, 0], [1.42, 2.3, 0], [1.38, 2.78, 0], [1.1, 2.98, 0], [0.6, 2.99, 0], [0.3, 2.94, 0], [0.22, 2.75, 0], [0.22, 2.62, 0]], 0.034, this.gold, 0.35);
    const jet = this.add(q, new T.CylinderGeometry(0.016, 0.022, 1, 10, 1, true), this.phy(0xcdeefb, { roughness: 0.05, transparent: true, opacity: 0, emissive: 0x5fc4ea, emissiveIntensity: 0.5 }), 0.22, 2.62, 0, false);
    jet.geometry.translate(0, -0.5, 0);
    const bub = this.mist(q, 70, 0.05, 0xa8e4fa);
    p.add(q);
    let lv = null;
    return (t, v) => {
      const to = clamp(v.level == null ? 0.62 : v.level, 0.04, 1), on = v.on[0];
      lv = lv === null ? to : lv + (to - lv) * 0.04;
      const h = (top - 0.54) * lv, y = 0.44 + h;
      vol.scale.y = h;
      w.position.y = y;
      w.move(t, 0.04 + on);
      jet.material.opacity = 0.75 * on;
      jet.scale.y = Math.max(0.01, 2.62 - y);
      body.emissiveIntensity = 0.18 + 0.5 * on;
      bub.visible = on > 0.02;
      if (!bub.visible) return;
      bub.material.opacity = 0.7 * on;
      const r = bub.geometry.attributes.position;
      for (let i = 0; i < r.count; i++) { const f = (t * 0.22 + i * 0.618) % 1, an = i * 2.4 + t * 0.5, rr = 0.05 + 0.3 * Math.sqrt(f) * (((i * 7) % 10) / 10); r.setXYZ(i, 0.22 + Math.cos(an) * rr, y - (1 - f) * Math.min(h, 0.95), Math.sin(an) * rr); }
      r.needsUpdate = true;
    };
  }

  // anything else: a polished ring round a glass globe that glows while something runs
  plain(p) {
    const T = this.T, q = this.part(0), g = new T.Group();
    this.turn(q, [[0, 0.28], [0.5, 0.28], [0.5, 0.33], [0.12, 0.4], [0.05, 0.52], [0.05, 0.56], [0, 0.56]], this.gold);
    this.add(g, new T.TorusGeometry(0.86, 0.045, 24, 140), this.gold);
    const r2 = this.add(g, new T.TorusGeometry(0.7, 0.012, 12, 120), this.gold);
    const mat = this.phy(0x1b1512, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0xffa85a, emissiveIntensity: 0 });
    this.add(g, new T.SphereGeometry(0.44, 64, 48), mat);
    g.position.y = 1.46;
    q.add(g);
    p.add(q);
    const pl = new T.PointLight(0xffb468, 0, 4, 1.7);
    pl.position.set(0, 1.46, 0.9);
    p.add(pl);
    let a = 0, last = null;
    return (t, v) => {
      const dt = last === null ? 0 : Math.min(0.1, t - last);
      last = t;
      a += dt * (0.05 + 0.45 * v.on[0]);
      g.rotation.y = 0.35 + 0.25 * Math.sin(a * 0.7);
      r2.rotation.x = H * 0.55 + a;
      mat.emissiveIntensity = v.on[0] * (0.5 + 0.06 * Math.sin(t * 1.7));
      pl.intensity = 2.6 * v.on[0];
    };
  }

  // ---- the page ----
  set(specs, ring) {
    const id = JSON.stringify(specs);
    if (this.ring !== !!ring) { this.ring = !!ring; this._w = 0; }
    if (id === this.id) return;
    this.id = id;
    const keep = new Set([this.stone, this.gold, this.graph, this.glass, this.touch]);
    this.pieces.forEach((o) => { this.root.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !keep.has(x.material)) { if (x.material.map && x.material.map !== this.dot) x.material.map.dispose(); x.material.dispose(); } }); });
    this.pieces = specs.map((s) => {
      const o = new this.T.Group();
      this.root.add(o);
      // every piece stands on the same plinth; its fine ring lights up while something runs
      this.turn(o, [[0, 0], [1.93, 0], ...this.arc(1.93, 0.05, 0.05, -H, 0), ...this.arc(1.9, 0.2, 0.08, 0, H), [0, 0.28]], this.stone);
      o.glow = this.std(0x6a563a, { metalness: 0.9, roughness: 0.3, emissive: 0xffc777, emissiveIntensity: 0 });
      this.hoop(o, 1.76, 0.011, o.glow, 0.284);
      o.run = (this[s.kind] || this.plain).call(this, o, s);
      o.v = null;
      return o;
    });
    this._w = 0;
  }
  size(w, h) {
    if (!w || !h || (w === this._w && h === this._h)) return;
    this._w = w; this._h = h;
    this.gl.setSize(w, h, false);
    const c = this.cam, R = this.ring && this.pieces.length > 1, t = Math.tan((c.fov * Math.PI) / 360), el = R ? 0.36 : 0.34;
    c.aspect = w / h;
    const d = Math.max((R ? 3.55 : 2.4) / (t * c.aspect), (R ? 2.7 : 2.3) / t);
    c.position.set(0, 1.1 + d * Math.sin(el), d * Math.cos(el) + (R ? 1 : 0));
    c.lookAt(0, R ? 0.6 : 1.12, 0);
    c.updateProjectionMatrix();
  }
  // a slow phone: fewer pixels, then no soft shadows. false when there is nothing left to give up
  lighter() {
    if (this.dpr > 1) { this.dpr = 1; this.gl.setPixelRatio(1); this._w = 0; return true; }
    if (this.gl.shadowMap.enabled) { this.gl.shadowMap.enabled = false; this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); return true; }
    return false;
  }
  draw(t, pos) {
    const n = this.pieces.length, R = this.ring && n > 1, T = this.still ? 1 : t, k = this.still ? 1 : 0.05;
    this.pieces.forEach((o, i) => {
      const want = this.val[i] || { on: [] }, a0 = want.on || [];
      if (!o.v) o.v = { on: [0, 1, 2].map((j) => a0[j] || 0) };
      o.v.on = o.v.on.map((x, j) => { const y = x + ((a0[j] || 0) - x) * k; return Math.abs(y - (a0[j] || 0)) < 0.002 ? a0[j] || 0 : y; });
      o.v.temp = want.temp || [];
      o.v.level = want.level;
      o.v.set = want.set;
      o.v.say = want.say;
      const d = near(i, pos, n), a = Math.abs(d), sway = this.still ? 0 : 1;
      if (R) {
        const an = (d / n) * 2 * Math.PI, rr = 2.5;
        o.position.set(Math.sin(an) * rr, 0, Math.cos(an) * rr - 1.6);
        o.scale.setScalar(0.72 * (0.86 + 0.14 * Math.cos(an)));
        o.rotation.y = sway * Math.sin(t * 0.22) * 0.1 - 0.25;
      } else {
        o.visible = a < 1.2;
        o.position.set(d * 5.6, 0, -a * 2.6);
        o.scale.setScalar(1);
        o.rotation.y = -0.3 + d * 0.9 + sway * Math.sin(t * 0.25) * 0.16;
      }
      if (!o.visible) return;
      o.glow.emissiveIntensity = 2.1 * Math.min(1, o.v.on.reduce((s, x) => s + x, 0));
      o.run(T, o.v);
    });
    const g = this.gl;
    g.clear();
    this.root.scale.y = -1;
    g.shadowMap.autoUpdate = false;
    g.render(this.scene, this.cam);
    g.clearDepth();
    g.render(this.floor, this.cam);
    g.clearDepth();
    this.root.scale.y = 1;
    g.shadowMap.autoUpdate = true;
    g.render(this.scene, this.cam);
  }
  // x, y: -1..1 across the canvas
  pick(x, y) {
    this.root.updateMatrixWorld(true);
    this.ray.setFromCamera(new this.T.Vector2(x, y), this.cam);
    const h = this.ray.intersectObjects(this.pieces.filter((o) => o.visible), true).filter((q) => !q.object.isPoints)[0];
    if (!h) return null;
    let o = h.object, j;
    while (o && this.pieces.indexOf(o) < 0) { if (j === undefined) j = o.userData.j; o = o.parent; }
    return { i: this.pieces.indexOf(o), j: j || 0 };
  }
  free() { this.set([], false); this.gl.dispose(); if (this.gl.forceContextLoss) this.gl.forceContextLoss(); }
}
