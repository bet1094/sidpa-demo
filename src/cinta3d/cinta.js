// Cinta transportadora 3D de SIDPA. Ver src/cinta3d/__init__.py.
// Escena: circuito tipo estadio con 8 estaciones, obleas reales de SECOM en orden temporal y
// un chip central (logotipo SIDPA) que da acceso a Método.

const COL = {
  ink: 0x0E2238, navy: 0x1F4068, deep: 0x16263A, soft: 0x8DA2BE,
  orange: 0xE8590C, orangeMid: 0xF59F4A, orangePale: 0xFBD5A8, green: 0x2B8A5E,
  wafer: 0xc9d3df, metal: 0xd5dce5, dark: 0x2b3b50,
};
const NIVEL_COL = { 1: COL.orange, 2: COL.orangeMid, 3: COL.orangePale, 4: COL.green };

export default function (component) {
  const { data, parentElement, setTriggerValue } = component;
  if (parentElement.__c3d) return parentElement.__c3d.cleanup;

  const root = parentElement.querySelector('.c3d');
  const stage = root.querySelector('.c3d-stage');
  const labelsEl = root.querySelector('.c3d-labels');
  const loading = root.querySelector('.c3d-loading');
  const card = root.querySelector('.c3d-card');
  const nav = root.querySelector('.c3d-nav');
  const hudUnit = root.querySelector('.c3d-unit');
  const hudDate = root.querySelector('.c3d-date');
  if (data.alto) root.style.height = data.alto + 'px';

  const state = { disposed: false, raf: 0, cleanups: [] };
  const cleanup = () => {
    state.disposed = true;
    cancelAnimationFrame(state.raf);
    state.cleanups.forEach((f) => { try { f(); } catch (e) { /* nada */ } });
    delete parentElement.__c3d;
  };
  parentElement.__c3d = { cleanup };

  import(/* @vite-ignore */ data.three)
    .then((THREE) => { if (!state.disposed) init(THREE); })
    .catch((err) => {
      loading.classList.add('err');
      loading.textContent = 'No se pudo cargar el motor 3D (Three.js). Comprueba la conexión. ' + err;
    });

  function init(THREE) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const est = data.estaciones;
    const centro = data.centro;
    const U = data.unidades;
    const nU = U.id.length;

    // ------------------------------------------------------------------ renderer y escena
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    stage.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(COL.deep, 30, 64);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x0d1828, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(9, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 1, far: 60 });
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x8db4ff, 0.7);
    rim.position.set(-12, 8, -14);
    scene.add(rim);

    const disposables = [];
    const keep = (o) => { disposables.push(o); return o; };
    const std = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, ...extra }));
    const canvasTex = (w, h, draw) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = keep(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };

    // Suelo
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(140, 140)), std(0x13233a, { roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(80, 80, 0x2c4a6c, 0x1f3654);
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    grid.position.y = 0.002;
    keep(grid.geometry); keep(grid.material);
    scene.add(grid);

    // ------------------------------------------------------------------ trazado (estadio)
    const L = 14, R = 5.2, W = 1.3, BELT_Y = 0.9;
    const ARC = Math.PI * R, P = 2 * L + 2 * ARC;
    function pathAt(s) {
      s = ((s % P) + P) % P;
      if (s < L) return new THREE.Vector3(-L / 2 + s, 0, R);
      if (s < L + ARC) { const th = Math.PI / 2 - (s - L) / R; return new THREE.Vector3(L / 2 + R * Math.cos(th), 0, R * Math.sin(th)); }
      if (s < 2 * L + ARC) return new THREE.Vector3(L / 2 - (s - L - ARC), 0, -R);
      const th = -Math.PI / 2 - (s - 2 * L - ARC) / R;
      return new THREE.Vector3(-L / 2 + R * Math.cos(th), 0, R * Math.sin(th));
    }
    function tangentAt(s) { return pathAt(s + 0.01).sub(pathAt(s - 0.01)).normalize(); }
    function normalAt(s) { const t = tangentAt(s); return new THREE.Vector3(-t.z, 0, t.x); } // hacia fuera

    // Tira a lo largo del circuito: f(s) -> [A, B]
    function strip(f, steps = 420) {
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= steps; i++) {
        const s = (i / steps) * P;
        const [a, b] = f(s);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        uv.push(s, 0, s, 1);
        if (i < steps) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = keep(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    const off = (s, d, y) => { const p = pathAt(s), n = normalAt(s); return new THREE.Vector3(p.x + n.x * d, y, p.z + n.z * d); };

    // Banda con textura de listones que avanza
    const beltTex = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#1a2534'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#243246'; g.fillRect(0, 0, w * 0.5, h);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(w * 0.5 - 2, 0, 2, h);
    });
    beltTex.wrapS = THREE.RepeatWrapping;
    beltTex.repeat.set(1 / 0.5, 1);
    const belt = new THREE.Mesh(strip((s) => [off(s, W / 2, BELT_Y), off(s, -W / 2, BELT_Y)]),
      std(0xffffff, { map: beltTex, roughness: 0.85, side: THREE.DoubleSide }));
    belt.receiveShadow = true;
    scene.add(belt);

    const railMat = std(COL.metal, { metalness: 0.65, roughness: 0.32, side: THREE.DoubleSide });
    for (const d of [W / 2 + 0.06, -W / 2 - 0.06]) {
      const wall = new THREE.Mesh(strip((s) => [off(s, d, 0.66), off(s, d, BELT_Y + 0.1)]), railMat);
      wall.castShadow = true; wall.receiveShadow = true;
      scene.add(wall);
      const lip = new THREE.Mesh(strip((s) => [off(s, d, BELT_Y + 0.1), off(s, d - Math.sign(d) * 0.12, BELT_Y + 0.1)]), railMat);
      scene.add(lip);
    }
    const skirt = new THREE.Mesh(strip((s) => [off(s, W / 2, 0.66), off(s, -W / 2, 0.66)]),
      std(0x223246, { roughness: 0.6, side: THREE.DoubleSide }));
    skirt.castShadow = true;
    scene.add(skirt);

    // Patas
    const nLegs = Math.floor(P / 1.9);
    const legs = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.05, 0.05, 0.66, 10)),
      std(0x8a98aa, { metalness: 0.6, roughness: 0.4 }), nLegs * 2);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < nLegs; i++) {
      const s = (i / nLegs) * P;
      [W / 2, -W / 2].forEach((d, j) => { const p = off(s, d, 0.33); m4.makeTranslation(p.x, p.y, p.z); legs.setMatrixAt(i * 2 + j, m4); });
    }
    legs.castShadow = true;
    scene.add(legs);

    // ------------------------------------------------------------------ chip central (Método)
    const logoTex = canvasTex(1024, 600, (g, w, h) => {
      g.fillStyle = '#0E2238'; g.fillRect(0, 0, w, h);
      const pad = 70, top = 80, bh = h - 2 * top - 40;
      const cols = ['#E8590C', '#F59F4A', '#FBD5A8', '#2B8A5E'];
      const ws = [0.15, 0.15, 0.15, 0.55];
      let x = pad;
      const span = w - 2 * pad;
      cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(x, top, span * ws[i] - (i < 3 ? 6 : 0), bh); x += span * ws[i]; });
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 5; i++) g.fillRect(pad + 40 + i * ((span - 80) / 4) - 7, top + bh + 18, 14, 26);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    });
    const chipSide = std(COL.ink, { roughness: 0.45, metalness: 0.3 });
    const chipTop = std(0xffffff, { map: logoTex, roughness: 0.55, metalness: 0.1, emissive: 0xffffff, emissiveMap: logoTex, emissiveIntensity: 0.18 });
    const chip = new THREE.Mesh(keep(new THREE.BoxGeometry(6.4, 0.42, 3.75)), [chipSide, chipSide, chipTop, chipSide, chipSide, chipSide]);
    chip.position.set(0, 0.5, 0);
    chip.castShadow = true; chip.receiveShadow = true;
    scene.add(chip);
    const plinth = new THREE.Mesh(keep(new THREE.BoxGeometry(7.4, 0.3, 4.6)), std(0x1b2d45, { roughness: 0.8 }));
    plinth.position.y = 0.15; plinth.receiveShadow = true; plinth.castShadow = true;
    scene.add(plinth);
    const pinGeo = keep(new THREE.BoxGeometry(0.16, 0.08, 0.42));
    const pinMat = std(0xc7d0db, { metalness: 0.85, roughness: 0.25 });
    for (let i = 0; i < 10; i++) {
      const x = -2.7 + i * 0.6;
      for (const z of [-2.08, 2.08]) { const p = new THREE.Mesh(pinGeo, pinMat); p.position.set(x, 0.34, z); scene.add(p); }
    }
    for (let i = 0; i < 5; i++) {
      const z = -1.4 + i * 0.7;
      for (const x of [-3.42, 3.42]) { const p = new THREE.Mesh(pinGeo, pinMat); p.rotation.y = Math.PI / 2; p.position.set(x, 0.34, z); scene.add(p); }
    }

    // ------------------------------------------------------------------ estaciones
    const sStations = [
      L * 0.18, L * 0.5, L * 0.82, L + ARC / 2,
      L + ARC + L * 0.18, L + ARC + L * 0.5, L + ARC + L * 0.82, 2 * L + ARC + ARC / 2,
    ];
    const metal = std(COL.metal, { metalness: 0.6, roughness: 0.35 });
    const darkM = std(COL.dark, { metalness: 0.3, roughness: 0.55 });
    const box = (w, h, d, m) => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m); o.castShadow = true; o.receiveShadow = true; return o; };
    const glowMat = (c, op) => keep(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));

    function screenTex(e) {
      return canvasTex(512, 300, (g, w, h) => {
        g.fillStyle = '#0d1a2b'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#8DA2BE'; g.font = '600 120px Manrope, Segoe UI, sans-serif';
        g.fillText(String(e.n).padStart(2, '0'), 34, 140);
        g.fillStyle = '#ffffff'; g.font = '600 40px Manrope, Segoe UI, sans-serif';
        g.fillText(e.pantalla || e.nombre, 36, 214);
        g.fillStyle = 'rgba(141,162,190,.5)'; g.fillRect(36, 244, w - 72, 4);
        g.fillStyle = '#ffffff'; g.fillRect(36, 244, (w - 72) * (e.n / 8), 4);
      });
    }

    const stations = [];
    const hitTargets = [];
    const animated = [];
    est.forEach((e, i) => {
      const s = sStations[i];
      const p = pathAt(s), t = tangentAt(s);
      const grp = new THREE.Group();
      grp.position.copy(p);
      grp.rotation.y = -Math.atan2(t.z, t.x);
      scene.add(grp);

      // pórtico
      for (const z of [-1.0, 1.0]) { const pil = box(0.22, 2.1, 0.22, metal); pil.position.set(0, 1.05, z); grp.add(pil); }
      const beam = box(0.42, 0.28, 2.3, metal); beam.position.set(0, 2.15, 0); grp.add(beam);
      const head = box(0.72, 0.34, 0.8, darkM); head.position.set(0, 1.85, 0); grp.add(head);
      // consola exterior con pantalla
      const cons = box(1.5, 1.15, 0.78, darkM); cons.position.set(0, 0.575, 1.95); grp.add(cons);
      const tex = screenTex(e);
      const scr = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.25, 0.73)),
        keep(new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4 })));
      scr.position.set(0, 0.62, 2.345);
      grp.add(scr);
      // luz de estado
      const lampMat = keep(new THREE.MeshStandardMaterial({ color: 0x9fc0ff, emissive: 0x9fc0ff, emissiveIntensity: 0.4 }));
      const lamp = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 16, 12)), lampMat);
      lamp.position.set(0, 2.38, 0);
      grp.add(lamp);

      // variantes por tipo
      if (e.tipo === 'vision') {
        const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), std(0x0b1522, { metalness: 0.2, roughness: 0.15 }));
        dome.rotation.x = Math.PI; dome.position.set(0, 1.68, 0); grp.add(dome);
      } else if (e.tipo === 'calidad') {
        const fun = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.62, 0.12, 0.6, 32, 1, true)),
          std(0xe9eef4, { metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }));
        fun.position.set(0, 1.38, 0); fun.castShadow = true; grp.add(fun);
        const spout = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16)), metal);
        spout.position.set(0, 0.98, 0); grp.add(spout);
        const flow = new THREE.Group(); flow.position.y = 1.72; grp.add(flow);
        for (let k = 0; k < 10; k++) {
          const d = new THREE.Mesh(keep(new THREE.SphereGeometry(0.035, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0x9fc0ff })));
          d.userData.ph = k / 10; flow.add(d);
        }
        animated.push((dt, tt) => flow.children.forEach((d) => {
          const f = (d.userData.ph + (reduced ? 0 : tt * 0.35)) % 1;
          const a = d.userData.ph * 17;
          const rad = 0.5 * (1 - f) + 0.05;
          d.position.set(Math.cos(a) * rad, -f * 0.62, Math.sin(a) * rad);
        }));
      } else if (e.tipo === 'exploracion') {
        const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(1.22, 0.07, 14, 64)), std(0xe9eef4, { metalness: 0.7, roughness: 0.25 }));
        ring.rotation.y = Math.PI / 2; ring.position.y = 0.95; ring.castShadow = true; grp.add(ring);
        const orb = new THREE.Group(); orb.position.y = 0.95; orb.rotation.y = Math.PI / 2; grp.add(orb);
        const dotCols = [0x8DA2BE, 0xffffff, 0x5c7fa8];
        for (let k = 0; k < 9; k++) {
          const d = new THREE.Mesh(keep(new THREE.SphereGeometry(0.06, 10, 8)), keep(new THREE.MeshBasicMaterial({ color: dotCols[k % 3] })));
          const a = (k / 9) * Math.PI * 2; d.position.set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0); orb.add(d);
        }
        animated.push((dt) => { if (!reduced) orb.rotation.z += dt * 0.6; });
      } else if (e.tipo === 'deteccion') {
        if (e.n === 4) {
          for (let k = 0; k < 4; k++) {
            const mod = box(0.36, 0.3, 0.36, std(k === 0 ? 0xffffff : 0x9fb3cc, { roughness: 0.4, metalness: 0.2 }));
            mod.position.set(0, 2.48, -0.75 + k * 0.5); grp.add(mod);
          }
        } else {
          const net = new THREE.Group(); net.position.set(0, 2.75, 0); grp.add(net);
          const nodes = [[0, 0.5, 0], [0, 0.15, -0.45], [0, 0.15, 0.45], [0, -0.2, -0.75], [0, -0.2, -0.25], [0, -0.2, 0.25], [0, -0.2, 0.75]];
          const nm = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fc0ff, emissiveIntensity: 0.8 }));
          nodes.forEach((q) => { const s3 = new THREE.Mesh(keep(new THREE.SphereGeometry(0.08, 14, 10)), nm); s3.position.set(...q); net.add(s3); });
          const lp = [];
          [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => lp.push(...nodes[a], ...nodes[b]));
          const lg = keep(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
          net.add(new THREE.LineSegments(lg, keep(new THREE.LineBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.8 }))));
          animated.push((dt) => { if (!reduced) net.rotation.y += dt * 0.4; });
        }
        const beamCone = new THREE.Mesh(keep(new THREE.ConeGeometry(0.62, 0.85, 32, 1, true)), glowMat(0x9fc0ff, 0.16));
        beamCone.position.set(0, 1.25, 0); grp.add(beamCone);
        const line = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.03, W)), glowMat(0xffffff, 0.6));
        line.rotation.x = -Math.PI / 2; line.position.set(0, BELT_Y + 0.02, 0); grp.add(line);
        animated.push((dt, tt) => { if (!reduced) line.position.x = Math.sin(tt * 2.4 + i) * 0.3; });
      } else if (e.tipo === 'explicabilidad') {
        (e.barras || []).forEach((v, k) => {
          const h = 0.15 + 0.75 * v;
          const b = box(0.26, h, 0.26, std(k === 0 ? 0xffffff : COL.soft, { roughness: 0.5 }));
          b.position.set(0, 2.29 + h / 2, -0.72 + k * 0.36); grp.add(b);
        });
      } else if (e.tipo === 'priorizacion') {
        const lv = [COL.green, COL.orangePale, COL.orangeMid, COL.orange];
        let y0 = 0;
        lv.forEach((c, k) => {
          const rb = 0.95 - k * 0.22, rt = rb - 0.2, h = 0.3;
          const fr = new THREE.Mesh(keep(new THREE.CylinderGeometry(rt, rb, h, 4, 1)),
            keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.45 })));
          fr.rotation.y = Math.PI / 4; fr.position.set(0, y0 + h / 2, -2.15); fr.castShadow = true; grp.add(fr);
          y0 += h + 0.04;
        });
        [COL.orange, COL.orangeMid, COL.orangePale, COL.green].forEach((c, k) => {
          const l = new THREE.Mesh(keep(new THREE.BoxGeometry(0.1, 0.12, 0.34)), keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55 })));
          l.position.set(0.22, 2.15, -0.66 + k * 0.44); grp.add(l);
        });
      } else if (e.tipo === 'simulador') {
        const curva = e.curva || [];
        const gt = canvasTex(512, 320, (g, w, h) => {
          g.fillStyle = 'rgba(13,26,43,.92)'; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(141,162,190,.35)'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8);
          const X = (x) => 40 + x * (w - 80), Y = (y) => h - 40 - y * (h - 90);
          g.setLineDash([8, 8]); g.strokeStyle = '#A3ADB9'; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(1)); g.stroke();
          g.setLineDash([]); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath();
          curva.forEach(([x, y], k) => (k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke();
          g.fillStyle = '#cfd9e6'; g.font = '600 26px Manrope, Segoe UI, sans-serif'; g.fillText('Curva de ganancia', 40, 40);
        });
        const panel = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.5, 0.94)),
          keep(new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0.95, side: THREE.DoubleSide })));
        panel.position.set(0, 1.85, 1.95); grp.add(panel);
        animated.push((dt, tt) => { if (!reduced) panel.position.y = 1.85 + Math.sin(tt * 1.2) * 0.05; });
      }

      const hit = new THREE.Mesh(keep(new THREE.BoxGeometry(2.0, 2.8, 4.8)), keep(new THREE.MeshBasicMaterial({ visible: false })));
      hit.position.set(0, 1.3, 0.9); hit.userData.idx = e.n; grp.add(hit); hitTargets.push(hit);

      const n = normalAt(s);
      stations.push({ e, s, grp, lampMat, anchor: new THREE.Vector3(p.x, 2.95, p.z), pos: p.clone(), normal: n, pulse: 0 });
    });
    const chipHit = new THREE.Mesh(keep(new THREE.BoxGeometry(7.4, 1.2, 4.6)), keep(new THREE.MeshBasicMaterial({ visible: false })));
    chipHit.position.y = 0.5; chipHit.userData.idx = 0; scene.add(chipHit); hitTargets.push(chipHit);
    const centerInfo = { e: centro, anchor: new THREE.Vector3(0, 1.15, 0), pos: new THREE.Vector3(0, 0.5, 0), normal: new THREE.Vector3(0, 0, 1) };

    // ------------------------------------------------------------------ obleas reales
    const waferTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(14,34,56,.28)'; g.lineWidth = 2;
      for (let k = 16; k < w; k += 22) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
    });
    const NW = 38;
    const waferGeo = keep(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 40));
    const wSide = std(0xffffff, { metalness: 0.7, roughness: 0.3 });
    const wTop = std(0xffffff, { map: waferTex, metalness: 0.35, roughness: 0.28 });
    const wafers = new THREE.InstancedMesh(waferGeo, [wSide, wTop, wSide], NW);
    wafers.castShadow = true;
    scene.add(wafers);
    const S_PRIOR = sStations[6];
    const neutral = new THREE.Color(COL.wafer);
    const tmpC = new THREE.Color();
    const W_ = [];
    let cursor = 0;
    for (let i = 0; i < NW; i++) {
      const s = P - (i + 0.5) * (P / NW);            // la i-ésima más adelantada lleva la unidad más antigua
      W_.push({ s, u: 0, colored: false });
    }
    // asignación inicial en orden temporal: la más adelantada en el circuito es la más antigua
    for (let i = 0; i < NW; i++) { W_[i].u = i % nU; }
    cursor = NW % nU;
    function paint(i) {
      const w = W_[i];
      if (w.s >= S_PRIOR) { w.colored = true; tmpC.set(NIVEL_COL[U.nivel[w.u]] || COL.wafer); }
      else { w.colored = false; tmpC.copy(neutral); }
      wafers.setColorAt(i, tmpC);
    }
    W_.forEach((_, i) => paint(i));
    function setHud(u) { hudUnit.textContent = 'Unidad ' + U.id[u]; hudDate.textContent = U.fecha[u] || ''; }
    setHud(W_[NW - 1].u);
    const dummy = new THREE.Object3D();
    const SPEED = 1.15;

    // ------------------------------------------------------------------ etiquetas HTML y navegación
    const labelFor = (info, isCenter) => {
      const el = document.createElement('div');
      el.className = 'c3d-lab' + (isCenter ? ' center' : '');
      el.innerHTML = isCenter
        ? `<span class="n">SIDPA</span><span class="t">${info.e.nombre}</span>`
        : `<span class="n">${info.e.n}</span><span class="t">${info.e.nombre}</span>` +
          (info.e.nuevo ? '<span class="new">Nuevo</span>' : '') +
          (info.e.corto ? `<span class="m">${info.e.corto}</span>` : '');
      if (!isCenter) el.innerHTML = `<span class="n">${info.e.n}</span><span class="tx"><span class="t">${info.e.nombre}` +
        (info.e.nuevo ? ' <span class="new">Nuevo</span>' : '') + `</span>` +
        (info.e.corto ? `<span class="m">${info.e.corto}</span>` : '') + `</span>`;
      el.addEventListener('click', () => select(isCenter ? 0 : info.e.n));
      el.addEventListener('pointerenter', () => setHover(isCenter ? 0 : info.e.n));
      el.addEventListener('pointerleave', () => setHover(null));
      labelsEl.appendChild(el);
      info.label = el;
    };
    stations.forEach((st) => labelFor(st, false));
    labelFor(centerInfo, true);
    const all = (n) => (n === 0 ? centerInfo : stations[n - 1]);

    const navBtns = [];
    [...stations.map((s) => s.e), centro].forEach((e) => {
      const b = document.createElement('button');
      b.type = 'button';
      const n = e.n ?? 0;
      b.innerHTML = n === 0 ? `<span class="t">${e.nombre}</span><span aria-hidden="true" class="num"></span>`
                            : `${n}<span class="t">&nbsp;${e.nombre}</span>`;
      if (n === 0) b.textContent = e.nombre;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', n === 0 ? `${e.nombre} (centro)` : `Estación ${n}: ${e.nombre}`);
      b.addEventListener('click', () => select(n));
      nav.appendChild(b);
      navBtns.push([n, b]);
    });

    // ------------------------------------------------------------------ cámara
    const cam = { az: 0, el: 0.66, r: 24, tx: 0, ty: 0.4, tz: 0.2 };
    const goal = { ...cam };
    let baseR = 24;
    let selected = null, hover = null, lastUser = -1e9;

    const narrow = () => root.clientWidth < 720;
    function fitRadius() {
      const w = root.clientWidth, h = root.clientHeight;
      const aspect = w / Math.max(h, 1);
      const vfov = (camera.fov * Math.PI) / 180;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
      const halfW = L / 2 + R + 4.2;
      baseR = Math.max(22, (halfW / Math.tan(hfov / 2)) * 1.02);
      if (selected === null) goal.r = baseR;
    }

    function resize() {
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fitRadius();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(root);
    state.cleanups.push(() => ro.disconnect());
    resize();
    cam.r = goal.r;

    function select(n) {
      if (n === null) {
        selected = null;
        Object.assign(goal, { az: 0, el: 0.66, r: baseR, tx: 0, ty: 0.4, tz: 0.2 });
        card.hidden = true;
      } else {
        selected = n;
        const info = all(n);
        const nrm = info.normal;
        let az = Math.atan2(nrm.x, nrm.z);
        // mantener la vuelta más corta
        while (az - cam.az > Math.PI) az -= Math.PI * 2;
        while (az - cam.az < -Math.PI) az += Math.PI * 2;
        Object.assign(goal, n === 0
          ? { az: 0, el: 0.95, r: 13.5, tx: 0, ty: 0.6, tz: 0 }
          : { az, el: 0.5, r: 12, ty: 1.2,
              // desplaza el encuadre hacia la derecha de pantalla para que la ficha no tape la estación
              tx: info.pos.x - nrm.x * 0.4 + nrm.z * (narrow() ? 0 : 1.9),
              tz: info.pos.z - nrm.z * 0.4 - nrm.x * (narrow() ? 0 : 1.9) });
        fillCard(info.e, n);
        card.hidden = false;
      }
      lastUser = performance.now();
      stations.forEach((st) => st.label.classList.toggle('dim', selected !== null && selected !== st.e.n));
      centerInfo.label.classList.toggle('dim', selected !== null && selected !== 0);
      [...stations, centerInfo].forEach((x, k) => x.label.classList.toggle('on', (k === 8 ? 0 : k + 1) === selected));
      navBtns.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === selected)));
      if (reduced) Object.assign(cam, goal);
    }

    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function fillCard(e, n) {
      card.querySelector('.c3d-card-num').textContent = n === 0 ? 'Centro de la línea' : `Estación ${n} de 8`;
      card.querySelector('.c3d-card-title').textContent = e.titulo || e.nombre;
      card.querySelector('.c3d-card-stamps').innerHTML = (e.sellos || [])
        .map((s) => `<span class="c3d-stamp ${esc(s.tipo)}" title="${esc(s.ayuda || '')}">${esc(s.texto)}</span>`).join('');
      card.querySelector('.c3d-card-metric').textContent = e.metrica || '';
      card.querySelector('.c3d-card-sub').textContent = e.sub || '';
      card.querySelector('.c3d-card-desc').textContent = e.desc || '';
      card.querySelector('.c3d-open').firstChild.textContent = (e.boton || 'Abrir estación') + ' ';
    }
    card.querySelector('.c3d-open').addEventListener('click', () => { if (selected !== null) setTriggerValue('abrir', selected); });
    card.querySelector('.c3d-close').addEventListener('click', () => select(null));

    function setHover(n) {
      hover = n;
      stations.forEach((st) => st.label.classList.toggle('on', st.e.n === n || st.e.n === selected));
      centerInfo.label.classList.toggle('on', n === 0 || selected === 0);
      canvas.classList.toggle('hot', n !== null);
    }

    // ------------------------------------------------------------------ entrada
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    function pick(ev) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(hitTargets, false)[0];
      return hit ? hit.object.userData.idx : null;
    }
    let drag = null;
    const onDown = (ev) => {
      drag = { x: ev.clientX, y: ev.clientY, az: goal.az, el: goal.el, moved: false, id: ev.pointerId };
    };
    const onMove = (ev) => {
      if (drag && ev.pointerId === drag.id) {
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; canvas.setPointerCapture(ev.pointerId); canvas.classList.add('drag'); }
        if (drag.moved) {
          goal.az = drag.az - dx * 0.006;
          goal.el = Math.min(1.25, Math.max(0.22, drag.el + dy * 0.004));
          if (selected === null) { goal.az = Math.max(-1.1, Math.min(1.1, goal.az)); }
          lastUser = performance.now();
          if (reduced) Object.assign(cam, goal);
        }
        return;
      }
      const n = pick(ev);
      if (n !== hover) setHover(n);
    };
    const onUp = (ev) => {
      if (!drag) return;
      const wasDrag = drag.moved;
      canvas.classList.remove('drag');
      drag = null;
      if (!wasDrag) { const n = pick(ev); if (n !== null) select(n); }
    };
    const onLeave = () => { if (!drag) setHover(null); };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    root.tabIndex = 0;
    const onKey = (ev) => {
      if (ev.key === 'Escape') { select(null); return; }
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        const order = [1, 2, 3, 4, 5, 6, 7, 8, 0];
        const cur = selected === null ? -1 : order.indexOf(selected);
        const nx = ev.key === 'ArrowRight' ? (cur + 1) % order.length : (cur <= 0 ? order.length - 1 : cur - 1);
        select(order[nx]);
        ev.preventDefault();
      }
    };
    root.addEventListener('keydown', onKey);
    state.cleanups.push(() => {
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave); root.removeEventListener('keydown', onKey);
    });

    // Pausa fuera de pantalla
    let visible = true;
    const io = new IntersectionObserver((ents) => { visible = ents[0].isIntersecting; });
    io.observe(root);
    state.cleanups.push(() => io.disconnect());

    // ------------------------------------------------------------------ bucle
    const v3 = new THREE.Vector3();
    let last = performance.now(), tt = 0;
    function frame(now) {
      state.raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; tt += dt;

      // cinta
      const adv = reduced ? 0 : SPEED * dt;
      beltTex.offset.x -= adv / 0.5;
      for (let i = 0; i < NW; i++) {
        const w = W_[i];
        const prev = w.s;
        w.s += adv;
        if (w.s >= P) {
          w.s -= P; w.u = cursor; cursor = (cursor + 1) % nU;
          paint(i); setHud(w.u);
          wafers.instanceColor.needsUpdate = true;
        } else if (prev < S_PRIOR && w.s >= S_PRIOR) {
          paint(i); wafers.instanceColor.needsUpdate = true;
        }
        const p = pathAt(w.s);
        dummy.position.set(p.x, BELT_Y + 0.035, p.z);
        dummy.rotation.set(0, w.s * 0.3, 0);
        dummy.updateMatrix();
        wafers.setMatrixAt(i, dummy.matrix);
      }
      wafers.instanceMatrix.needsUpdate = true;

      // pulsos de estación cuando pasa una oblea
      stations.forEach((st) => {
        let near = 0;
        for (let i = 0; i < NW; i++) { const d = Math.abs(W_[i].s - st.s); if (d < 0.45) { near = 1; break; } }
        st.pulse += ((near ? 1 : 0) - st.pulse) * Math.min(1, dt * 8);
        const sel = selected === st.e.n || hover === st.e.n;
        st.lampMat.emissiveIntensity = 0.35 + st.pulse * 1.6 + (sel ? 0.8 : 0);
      });
      animated.forEach((f) => f(dt, tt));

      // cámara
      if (!reduced && selected === null && now - lastUser > 7000 && !drag) {
        goal.az = Math.sin(tt * 0.08) * 0.22;
      }
      const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      for (const key of ['az', 'el', 'r', 'tx', 'ty', 'tz']) cam[key] += (goal[key] - cam[key]) * k;
      camera.position.set(
        cam.tx + cam.r * Math.cos(cam.el) * Math.sin(cam.az),
        cam.ty + cam.r * Math.sin(cam.el),
        cam.tz + cam.r * Math.cos(cam.el) * Math.cos(cam.az));
      camera.lookAt(cam.tx, cam.ty, cam.tz);

      renderer.render(scene, camera);

      // etiquetas
      const w = root.clientWidth, h = root.clientHeight;
      [...stations, centerInfo].forEach((st) => {
        v3.copy(st.anchor).project(camera);
        const out = v3.z > 1 || v3.z < -1;
        st.label.style.visibility = out ? 'hidden' : 'visible';
        st.label.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
        st.label.style.zIndex = String(Math.round((1 - v3.z) * 10000));
      });
    }
    state.raf = requestAnimationFrame(frame);
    requestAnimationFrame(() => loading.classList.add('off'));

    state.cleanups.push(() => {
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      canvas.remove();
      labelsEl.innerHTML = '';
      nav.innerHTML = '';
    });
  }

  return cleanup;
}
