import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';

// Torta 3D që e "bën" vetë vizitori: çdo klik shton një hap (brumë, pjekje, krem, kek, çokollatë, qershi, shkëndija).
// Tërhiqeni me mi/gisht për ta rrotulluar. Nëse shfletuesi nuk ka WebGL, shfaqet foto e tortës.

const STEPS = [
  { label: 'Shto brumë', note: 'Po hedhim brumin në tavë…' },
  { label: 'Piqe kekun', note: 'Furra po punon, keku po ngrihet…' },
  { label: 'Shto krem', note: 'Një shtresë krem i lehtë…' },
  { label: 'Shto kekun e dytë', note: 'Kek i butë mbi krem…' },
  { label: 'Hidh çokollatën', note: 'Glazurë çokollate që rrjedh…' },
  { label: 'Shto qershi dhe krem', note: 'Qershi të freskëta sipër…' },
  { label: 'Shto shkëndija dhe qiri', note: 'Gati! Gëzuar!' },
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const easeOutBack = (t) => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const easeOutBounce = (t) => {
  const n1 = 7.5625; const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) { const u = t - 1.5 / d1; return n1 * u * u + 0.75; }
  if (t < 2.5 / d1) { const u = t - 2.25 / d1; return n1 * u * u + 0.9375; }
  const u = t - 2.625 / d1; return n1 * u * u + 0.984375;
};
const rand = (a, b) => a + Math.random() * (b - a);

// Layer sizes (units): plate top, sponge, cream, glaze
const PLATE_TOP = 0.32, SP_H = 1.15, CREAM_H = 0.38, GLAZE_H = 0.16, R = 3.0;
const Y_SP1 = PLATE_TOP;
const Y_CREAM = Y_SP1 + SP_H;
const Y_SP2 = Y_CREAM + CREAM_H;
const Y_GLAZE = Y_SP2 + SP_H;
const Y_TOP = Y_GLAZE + GLAZE_H;

function createCake(container, reduce, onTap) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const dom = renderer.domElement;
  container.appendChild(dom);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 6.4, 15.2);
  camera.lookAt(0, 2.1, 0);

  scene.add(new THREE.HemisphereLight(0xfff1e4, 0x8a5a44, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 8, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8fb3, 1.2); rim.position.set(-5, 3, -4); scene.add(rim);
  const candleLight = new THREE.PointLight(0xffb066, 0, 9); candleLight.position.set(0, Y_TOP + 1.9, 0); scene.add(candleLight);

  const cake = new THREE.Group();
  scene.add(cake);

  // ---------- helpers ----------
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  const cyl = (r, h, material, seg = 72) => {
    const g = new THREE.CylinderGeometry(r, r, h, seg); g.translate(0, h / 2, 0);
    return new THREE.Mesh(g, material);
  };

  // soft shadow under the plate
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  const sx = sh.getContext('2d'); const gr = sx.createRadialGradient(64, 64, 6, 64, 64, 64);
  gr.addColorStop(0, 'rgba(58,29,26,0.38)'); gr.addColorStop(1, 'rgba(58,29,26,0)');
  sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);

  // plate
  const plate = cyl(4.35, 0.22, mat('#fbefe3', { roughness: 0.35 })); cake.add(plate);
  const lip = cyl(4.0, 0.1, mat('#ffffff', { roughness: 0.3 })); lip.position.y = 0.22; cake.add(lip);

  // baking tin
  const tinMat = mat('#cfc8c0', { roughness: 0.4, metalness: 0.45, side: THREE.DoubleSide, transparent: true });
  const tin = cyl(R + 0.12, SP_H + 0.45, tinMat); tin.geometry.dispose();
  tin.geometry = (() => { const g = new THREE.CylinderGeometry(R + 0.12, R + 0.12, SP_H + 0.45, 72, 1, true); g.translate(0, (SP_H + 0.45) / 2, 0); return g; })();
  tin.position.y = PLATE_TOP - 0.02; cake.add(tin);

  // sponge 1 (batter first, then baked)
  const BATTER = new THREE.Color('#f3d58f'), CRUST = new THREE.Color('#c98a43'), CRUMB = new THREE.Color('#e8b567');
  const b1 = { side: mat('#f3d58f', { roughness: 0.35 }), top: mat('#f3d58f', { roughness: 0.3 }), bot: mat('#f3d58f') };
  const sponge1 = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(R, R, SP_H, 72); g.translate(0, SP_H / 2, 0); return g; })(), [b1.side, b1.top, b1.bot]);
  sponge1.position.y = Y_SP1; cake.add(sponge1);

  const cream = cyl(R + 0.06, CREAM_H, mat('#fff7ee', { roughness: 0.5 })); cream.position.y = Y_CREAM; cake.add(cream);

  const sponge2 = new THREE.Mesh(sponge1.geometry, [mat('#c98a43'), mat('#e8b567'), mat('#c98a43')]);
  sponge2.position.y = Y_SP2; cake.add(sponge2);

  const chocoMat = mat('#4b2417', { roughness: 0.18, metalness: 0.15 });
  const glaze = cyl(R + 0.12, GLAZE_H, chocoMat); glaze.position.y = Y_GLAZE; cake.add(glaze);
  const drips = [];
  const DRIPS = 16;
  for (let i = 0; i < DRIPS; i += 1) {
    const a = (i / DRIPS) * Math.PI * 2 + rand(-0.08, 0.08);
    const len = rand(0.35, 1.25);
    const g = new THREE.CapsuleGeometry(0.17, len, 6, 14); g.translate(0, -(len / 2 + 0.17), 0);
    const d = new THREE.Mesh(g, chocoMat);
    d.position.set(Math.cos(a) * (R + 0.04), Y_GLAZE + GLAZE_H * 0.7, Math.sin(a) * (R + 0.04));
    cake.add(d); drips.push(d);
  }

  // cream dollops + cherries
  const dollops = [], cherries = [];
  const dolGeo = new THREE.SphereGeometry(0.42, 24, 16);
  const dolMat = mat('#fffaf4', { roughness: 0.45 });
  const cherGeo = new THREE.SphereGeometry(0.3, 24, 16);
  const cherMat = mat('#c4112f', { roughness: 0.12 });
  const stemMat = mat('#4a6b2a');
  const DOL = 10;
  for (let i = 0; i < DOL; i += 1) {
    const a = (i / DOL) * Math.PI * 2;
    const d = new THREE.Mesh(dolGeo, dolMat); d.scale.set(1, 0.82, 1);
    d.position.set(Math.cos(a) * 2.45, Y_TOP + 0.3, Math.sin(a) * 2.45);
    cake.add(d); dollops.push(d);
    if (i % 2 === 0) {
      const c = new THREE.Group();
      const ball = new THREE.Mesh(cherGeo, cherMat);
      const stem = cyl(0.025, 0.5, stemMat, 8); stem.position.set(0.04, 0.22, 0); stem.rotation.z = -0.35;
      c.add(ball, stem);
      c.position.set(Math.cos(a) * 2.45, Y_TOP + 0.74, Math.sin(a) * 2.45);
      cake.add(c); cherries.push(c);
    }
  }

  // sprinkles
  const sprinkles = [];
  const sprGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6);
  const palette = ['#ff4f87', '#ffd166', '#7bd389', '#ffffff', '#62b6ff'].map((c) => mat(c, { roughness: 0.5 }));
  for (let i = 0; i < 70; i += 1) {
    const s = new THREE.Mesh(sprGeo, palette[i % palette.length]);
    const rr = Math.sqrt(Math.random()) * 2.5; const a = Math.random() * Math.PI * 2;
    s.userData = { x: Math.cos(a) * rr, z: Math.sin(a) * rr, rx: rand(0, 6.28), rz: rand(0, 6.28), delay: rand(0, 0.8) };
    s.rotation.set(Math.PI / 2 + rand(-0.2, 0.2), rand(0, 6.28), rand(-0.2, 0.2));
    cake.add(s); sprinkles.push(s);
  }

  // candle + flame
  const candle = cyl(0.13, 1.3, mat('#ff8fb3', { roughness: 0.4 })); candle.position.set(0, Y_TOP, 0); cake.add(candle);
  const flameGeo = new THREE.ConeGeometry(0.13, 0.42, 16); flameGeo.translate(0, 0.21, 0);
  const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xffb12b })); flame.position.set(0, Y_TOP + 1.34, 0); cake.add(flame);

  // pour stream, droplets, steam
  const streamMat = new THREE.MeshStandardMaterial({ color: '#f3d58f', roughness: 0.2 });
  const streamGeo = new THREE.CylinderGeometry(1, 1, 1, 20); streamGeo.translate(0, 0.5, 0);
  const stream = new THREE.Mesh(streamGeo, streamMat); cake.add(stream);
  const steamGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const steam = Array.from({ length: 9 }, () => {
    const m = new THREE.Mesh(steamGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    cake.add(m); return m;
  });

  // ---------- state helpers ----------
  const tweens = [];
  const tween = (dur, fn, o = {}) => {
    const { delay = 0, ease = easeOutCubic, start, done } = o;
    if (reduce) { start && start(); fn(1); done && done(); return; }
    tweens.push({ t0: performance.now() + delay * 1000, dur: dur * 1000, fn, ease, start, done, started: false });
  };

  function resetState() {
    sponge1.visible = false; sponge1.scale.set(1, 0.001, 1);
    [b1.side, b1.top, b1.bot].forEach((m) => m.color.copy(BATTER));
    tin.visible = true; tin.position.y = PLATE_TOP - 0.02; tinMat.opacity = 1;
    cream.visible = false; sponge2.visible = false; glaze.visible = false;
    drips.forEach((d) => { d.visible = false; d.scale.y = 0.001; });
    dollops.forEach((d) => { d.visible = false; });
    cherries.forEach((c) => { c.visible = false; });
    sprinkles.forEach((s) => { s.visible = false; });
    candle.visible = false; flame.visible = false; candleLight.intensity = 0;
    stream.visible = false; steam.forEach((m) => { m.visible = false; });
  }
  resetState();

  const drop = (obj, restY, fromY, dur, delay, ease, finish) => tween(dur, (e) => { obj.position.y = restY + (fromY - restY) * (1 - e); },
    { delay, ease, start: () => { obj.visible = true; obj.position.y = fromY; }, done: finish });

  // ---------- the seven steps ----------
  const run = [
    // 1. pour batter into the tin
    (finish) => {
      const TOPY = 8;
      tween(0.25, (e) => {
        stream.scale.set(0.2 * e, TOPY - Y_SP1, 0.2 * e); stream.position.y = Y_SP1;
      }, { start: () => { stream.visible = true; sponge1.visible = true; } });
      tween(1.1, (e) => {
        const surface = Y_SP1 + SP_H * Math.max(e, 0.001);
        sponge1.scale.y = Math.max(e, 0.001);
        stream.position.y = surface; stream.scale.y = TOPY - surface;
      }, { delay: 0.25, ease: easeInOut });
      tween(0.25, (e) => { stream.scale.x = stream.scale.z = 0.2 * (1 - e); },
        { delay: 1.35, done: () => { stream.visible = false; finish(); } });
    },
    // 2. bake: colour changes, puffs, tin lifts away, steam
    (finish) => {
      tween(0.9, (e) => {
        [b1.side].forEach((m) => m.color.copy(BATTER).lerp(CRUST, e));
        [b1.top].forEach((m) => m.color.copy(BATTER).lerp(CRUMB, e));
        b1.bot.color.copy(BATTER).lerp(CRUST, e);
        sponge1.scale.y = 1 + 0.1 * Math.sin(Math.PI * e);
      }, { ease: easeInOut });
      steam.forEach((m, i) => {
        const x = rand(-1.6, 1.6); const z = rand(-1.6, 1.6);
        tween(1.1, (e) => { m.position.set(x, Y_CREAM + 0.2 + e * 2.6, z); m.material.opacity = 0.5 * Math.sin(Math.PI * e); m.scale.setScalar(0.6 + e * 1.4); },
          { delay: i * 0.07, ease: (t) => t, start: () => { m.visible = true; }, done: () => { m.visible = false; } });
      });
      tween(0.7, (e) => { tin.position.y = PLATE_TOP - 0.02 + e * 5; tinMat.opacity = 1 - e; },
        { delay: 0.9, ease: easeInOut, done: () => { tin.visible = false; finish(); } });
    },
    // 3. cream layer
    (finish) => drop(cream, Y_CREAM, Y_CREAM + 4.5, 0.9, 0, easeOutBounce, finish),
    // 4. second sponge
    (finish) => drop(sponge2, Y_SP2, Y_SP2 + 5.5, 1.0, 0, easeOutBounce, finish),
    // 5. chocolate glaze spreads and drips
    (finish) => {
      tween(0.7, (e) => { glaze.scale.set(Math.max(e, 0.001), 1, Math.max(e, 0.001)); },
        { start: () => { glaze.visible = true; glaze.scale.set(0.001, 1, 0.001); } });
      drips.forEach((d, i) => {
        tween(1.0, (e) => { d.scale.y = Math.max(e, 0.001); },
          { delay: 0.45 + i * 0.04, ease: easeOutCubic, start: () => { d.visible = true; }, done: i === drips.length - 1 ? finish : undefined });
      });
    },
    // 6. cream dollops, then cherries
    (finish) => {
      dollops.forEach((d, i) => drop(d, Y_TOP + 0.3, Y_TOP + 4, 0.6, i * 0.08, easeOutBounce));
      cherries.forEach((c, i) => drop(c, Y_TOP + 0.74, Y_TOP + 4.4, 0.6, 0.55 + i * 0.1, easeOutBounce, i === cherries.length - 1 ? finish : undefined));
    },
    // 7. sprinkles, candle, flame
    (finish) => {
      sprinkles.forEach((s) => {
        const { x, z, delay } = s.userData;
        tween(0.7, (e) => { s.position.set(x, Y_TOP + 0.05 + (1 - e) * 7, z); },
          { delay, ease: easeOutBounce, start: () => { s.visible = true; } });
      });
      tween(0.5, (e) => { candle.scale.y = Math.max(e, 0.001); },
        { delay: 0.7, ease: easeOutBack, start: () => { candle.visible = true; candle.scale.y = 0.001; } });
      tween(0.4, (e) => { flame.scale.setScalar(Math.max(e, 0.001)); candleLight.intensity = 7 * e; },
        { delay: 1.15, ease: easeOutBack, start: () => { flame.visible = true; }, done: finish });
    },
  ];

  // ---------- interaction ----------
  let dragging = false; let lastX = 0; let moved = 0;
  const down = (e) => { dragging = true; lastX = e.clientX; moved = 0; try { dom.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const move = (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); cake.rotation.y += dx * 0.012; };
  const up = () => { if (!dragging) return; dragging = false; if (moved < 6) onTap(); };
  dom.addEventListener('pointerdown', down); dom.addEventListener('pointermove', move);
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', () => { dragging = false; });

  // ---------- size + loop ----------
  function resize() {
    const w = Math.max(200, container.clientWidth); const h = Math.max(200, container.clientHeight);
    renderer.setSize(w, h, false);
    dom.style.width = '100%'; dom.style.height = '100%';
    camera.aspect = w / h; camera.position.z = camera.aspect < 0.95 ? 15.2 / camera.aspect * 0.95 : 15.2;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro && ro.observe(container);

  let visible = true; let raf = 0; let last = performance.now(); let alive = true;
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.05 }) : null;
  io && io.observe(container);

  function frame(t) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (!visible) { last = t; return; }
    const dt = Math.min((t - last) / 1000, 0.05); last = t;
    for (let i = tweens.length - 1; i >= 0; i -= 1) {
      const tw = tweens[i];
      if (t < tw.t0) continue; // eslint-disable-line no-continue
      if (!tw.started) { tw.started = true; tw.start && tw.start(); }
      const p = clamp01((t - tw.t0) / tw.dur);
      tw.fn(tw.ease(p));
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }
    if (!dragging && !reduce) cake.rotation.y += dt * 0.35;
    if (flame.visible) {
      const f = 0.92 + Math.sin(t / 90) * 0.06 + Math.sin(t / 37) * 0.03;
      flame.scale.set(f, 1 + (f - 0.92) * 1.5, f); candleLight.intensity = 6.5 + Math.sin(t / 110);
    }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  if (reduce) renderer.render(scene, camera);

  return {
    run(i, finish) {
      const fn = run[i]; if (!fn) { finish(); return; }
      fn(finish);
      if (reduce) renderer.render(scene, camera);
    },
    reset(finish) {
      tween(0.3, (e) => { cake.scale.setScalar(1 - e * 0.95); }, {
        ease: easeInOut,
        done: () => {
          tweens.length = 0; resetState();
          tween(0.45, (e) => { cake.scale.setScalar(0.05 + 0.95 * e); }, { ease: easeOutBack, done: () => { cake.scale.setScalar(1); finish(); } });
        },
      });
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); io && io.disconnect();
      dom.removeEventListener('pointerdown', down); dom.removeEventListener('pointermove', move); dom.removeEventListener('pointerup', up);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map && m.map.dispose(); m.dispose(); });
      });
      renderer.dispose(); renderer.forceContextLoss();
      if (dom.parentNode) dom.parentNode.removeChild(dom);
    },
  };
}

export default function CakeBuilder() {
  const box = useRef(null);
  const api = useRef(null);
  const stepRef = useRef(0);
  const busyRef = useRef(false);
  const nextRef = useRef(() => {});
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [fallback, setFallback] = useState(false);

  const next = useCallback(() => {
    if (busyRef.current || !api.current || stepRef.current >= STEPS.length) return;
    busyRef.current = true; setBusy(true);
    const i = stepRef.current;
    api.current.run(i, () => { stepRef.current = i + 1; setStep(i + 1); busyRef.current = false; setBusy(false); });
  }, []);
  nextRef.current = next;

  const again = useCallback(() => {
    if (busyRef.current || !api.current) return;
    busyRef.current = true; setBusy(true);
    api.current.reset(() => { stepRef.current = 0; setStep(0); busyRef.current = false; setBusy(false); });
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = createCake(box.current, reduce, () => nextRef.current());
    if (!scene) { setFallback(true); return undefined; }
    api.current = scene; stepRef.current = 0; busyRef.current = false; setStep(0); setBusy(false);
    return () => { scene.dispose(); api.current = null; };
  }, []);

  const done = step >= STEPS.length;
  return (
    <div className="builder">
      <div className="builder-stage" ref={box} role="img" aria-label="Tortë 3D që e bëni vetë me klikime">
        {fallback && <img src="/images/Torte.png" alt="Tortë me glazurë çokollate nga Pasticeri Troka" onError={(e) => { e.currentTarget.src = '/images/torte.png'; }} />}
      </div>
      <p className="builder-note" aria-live="polite">
        {fallback ? 'Torta jonë me glazurë çokollate.'
          : busy ? STEPS[Math.min(step, STEPS.length - 1)].note
            : done ? 'Gëzuar! Torta është gati. Na thoni çfarë keni në mendje dhe e bëjmë bashkë.'
              : step === 0 ? 'Bëje vetë tortën: shtyp butonin ose klikoje tortën.' : `Hapi ${step + 1} nga ${STEPS.length}`}
      </p>
      {!fallback && (
        <div className="builder-dots" aria-hidden="true">
          {STEPS.map((s, i) => <span key={s.label} className={'bdot' + (i < step ? ' on' : '')} />)}
        </div>
      )}
      <div className="builder-actions">
        {fallback || done ? (
          <>
            <Link to="/menuja" className="btn btn-hero">Porosit një tortë si kjo</Link>
            {!fallback && <button className="btn ghost btn-hero" onClick={again} disabled={busy}>Bëje përsëri</button>}
          </>
        ) : (
          <button className="btn btn-hero" onClick={next} disabled={busy}>{STEPS[step].label}</button>
        )}
      </div>
    </div>
  );
}
