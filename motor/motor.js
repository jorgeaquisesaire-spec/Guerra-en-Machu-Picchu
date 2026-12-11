// =====================================================================
// MOTOR 3D · Proyecto integrador S16–S17
// Explorar (órbita) · Caminar (primera persona) · Construir (mover, rotar, agregar, borrar)
// · Simular (física) + corte, medición, explosión, deshacer, captura, guardar
// =====================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as CANNON from 'cannon-es';
import { crearUI } from './ui.js';
import { Copiloto } from './ia.js';
import { crearAudio } from './audio.js';
export { THREE, CANNON };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export async function crearMotor(op) {
  const M = { op, piezas: [], suelos: [], landmarks: {}, cadaFrame: [], modo: 'explorar', seleccion: null, fisicaOn: false, tiempo: 0 };
  // ---------- render
  const canvas = document.createElement('canvas'); canvas.id = 'c'; document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = op.exposicion ?? 0.55;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(op.fov ?? 55, innerWidth / innerHeight, 0.1, op.lejos ?? 6000);
  camera.position.set(...(op.camara?.pos ?? [30, 20, 30]));
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(...(op.camara?.target ?? [0, 0, 0])); controls.maxPolarAngle = op.maxPolar ?? Math.PI * 0.495; controls.update();
  Object.assign(M, { THREE, renderer, scene, camera, controls, canvas });
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = op.entorno ?? 0.35; }
  // ---------- cielo y luz natural
  if (op.cielo !== false) {
    const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky); M.sky = sky;
    const u = sky.material.uniforms; u.turbidity.value = op.cielo?.turbidez ?? 4; u.rayleigh.value = op.cielo?.rayleigh ?? 1.6; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.82;
  } else if (op.fondo !== undefined) scene.background = new THREE.Color(op.fondo);
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x5a5040, 0.9); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff1dc, 3.0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  const sc = sol.shadow.camera, R = op.sombra ?? 120; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 2000; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
  scene.add(sol, sol.target); Object.assign(M, { sol, hemi });
  if (op.niebla) scene.fog = new THREE.Fog(op.niebla.color, op.niebla.cerca, op.niebla.lejos);
  M.setHora = (h) => {                                         // 6 → amanecer · 12 → cenit · 18 → ocaso
    M.hora = h; const ang = (h - 6) / 12 * Math.PI, elev = Math.sin(ang) * (op.cielo?.elevMax ?? 1.25), az = ang * 0.95 - 0.2;
    const d = V(Math.cos(az) * Math.cos(Math.max(elev, -0.1)), Math.sin(elev), -0.35 + Math.sin(az) * 0.3).normalize();
    if (M.sky) M.sky.material.uniforms.sunPosition.value.copy(d);
    const c = op.sombraCentro ?? V(); sol.position.copy(c).addScaledVector(d, 600); sol.target.position.copy(c);
    const dia = THREE.MathUtils.smoothstep(Math.sin(ang), -0.08, 0.35);
    sol.intensity = 3.2 * dia; hemi.intensity = 0.25 + 0.75 * dia; sol.color.setHSL(0.09, 0.6, 0.6 + 0.3 * dia);
    renderer.toneMappingExposure = (op.exposicion ?? 0.55) * (0.45 + 0.55 * dia);
    if (scene.fog) scene.fog.color.setHSL(0.58, 0.25, 0.25 + 0.5 * dia);
  };
  M.setHora(op.hora ?? 10);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  // ---------- física (cannon-es)
  const mundo = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  mundo.broadphase = new CANNON.SAPBroadphase(mundo); mundo.allowSleep = true;
  mundo.defaultContactMaterial.friction = 0.6; mundo.defaultContactMaterial.restitution = 0.05;
  M.mundo = mundo; M.cuerpos = [];
  M.agregarCuerpo = (obj, { masa = 1, tam, forma = 'caja', radio, dormir = true, tipo } = {}) => {
    if (!tam && forma === 'caja') { const b = new THREE.Box3().setFromObject(obj), s = V(); b.getSize(s); tam = [s.x, s.y, s.z]; }
    const shape = forma === 'esfera' ? new CANNON.Sphere(radio) : new CANNON.Box(new CANNON.Vec3(tam[0] / 2, tam[1] / 2, tam[2] / 2));
    const body = new CANNON.Body({ mass: masa, shape, type: tipo ?? (masa ? CANNON.Body.DYNAMIC : CANNON.Body.STATIC), linearDamping: 0.05, angularDamping: 0.1 });
    const wp = V(), wq = new THREE.Quaternion(); obj.getWorldPosition(wp); obj.getWorldQuaternion(wq);
    body.position.set(wp.x, wp.y, wp.z); body.quaternion.set(wq.x, wq.y, wq.z, wq.w);
    if (dormir && masa) { body.sleepSpeedLimit = 0.15; body.sleepTimeLimit = 0.4; body.sleep(); }
    mundo.addBody(body); obj.userData.body = body; body.userData = { obj }; M.cuerpos.push(obj); return body;
  };
  M.quitarCuerpo = (obj) => { const b = obj.userData.body; if (b) { mundo.removeBody(b); obj.userData.body = null; M.cuerpos = M.cuerpos.filter((o) => o !== obj); } };
  const sincronizarCuerpo = (obj) => { const b = obj.userData.body; if (!b) return; const wp = V(), wq = new THREE.Quaternion(); obj.getWorldPosition(wp); obj.getWorldQuaternion(wq);
    b.position.set(wp.x, wp.y, wp.z); b.quaternion.set(wq.x, wq.y, wq.z, wq.w); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); };
  M.sincronizarCuerpo = sincronizarCuerpo;

  // ---------- piezas (todo lo que se puede tocar, mover, desarmar)
  M.pieza = (obj, meta = {}) => {
    obj.userData.pieza = { nombre: meta.nombre ?? 'Pieza', tipo: meta.tipo ?? '', desc: meta.desc ?? '', dato: meta.dato ?? '', grupo: meta.grupo ?? 'general',
      movible: meta.movible !== false, alias: (meta.alias ?? []).map(norm), home: obj.position.clone(), homeQ: obj.quaternion.clone(), explota: meta.explota ?? null, id: meta.id ?? ('p' + M.piezas.length) };
    obj.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.raiz = obj; } });
    M.piezas.push(obj); return obj;
  };
  M.landmark = (nombre, { pos, target, alias = [], desc = '' }) => { M.landmarks[norm(nombre)] = { nombre, pos: V(...pos), target: V(...target), alias: alias.map(norm), desc }; };
  M.buscar = (texto) => {                                      // pieza o lugar por nombre / alias
    const t = norm(texto); let mejor = null, ms = 0;
    const puntuar = (nom, alias) => { let s = 0; for (const a of [norm(nom), ...alias]) { if (t.includes(a)) s = Math.max(s, a.length + 10); else { const ws = a.split(' ').filter((w) => w.length > 3); const k = ws.filter((w) => t.includes(w)).length; if (k) s = Math.max(s, k * 4); } } return s; };
    for (const [k, l] of Object.entries(M.landmarks)) { const s = puntuar(l.nombre, l.alias); if (s > ms) { ms = s; mejor = { tipo: 'lugar', l }; } }
    for (const p of M.piezas) { const u = p.userData.pieza; const s = puntuar(u.nombre, u.alias) - 1; if (s > ms) { ms = s; mejor = { tipo: 'pieza', p }; } }
    return ms > 3 ? mejor : null;
  };

  // ---------- vuelo de cámara suave
  let vuelo = null;
  M.volarA = (pos, target, dur = 1.6) => { if (M.modo === 'caminar') M.setModo('explorar'); vuelo = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), k: 0, dur }; };
  M.encuadrar = (obj) => { const b = new THREE.Box3().setFromObject(obj), c = V(), s = V(); b.getCenter(c); b.getSize(s); const r = Math.max(s.x, s.y, s.z, 2);
    const dir = camera.position.clone().sub(controls.target).normalize(); M.volarA(c.clone().addScaledVector(dir, r * 1.8 + 3), c); };

  // ---------- selección
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const caja = new THREE.BoxHelper(undefined, 0xffd23f); caja.visible = false; scene.add(caja);
  M.seleccionar = (obj) => {
    M.seleccion = obj; caja.visible = !!obj; if (obj) { caja.setFromObject(obj); }
    if (M.modo === 'construir' && obj && obj.userData.pieza?.movible) tc.attach(obj); else tc.detach();
    M.ui.inspector(obj);
  };
  M.pick = (x, y, lista) => {
    ptr.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(lista ?? scene.children, true).filter((h) => h.object.visible && !h.object.userData.noPick && h.object.type !== 'LineSegments' && !isHelper(h.object));
    return hits[0] ?? null;
  };
  const isHelper = (o) => { while (o) { if (o.userData.esHelper) return true; o = o.parent; } return false; };

  // ---------- transformar (construir)
  const tc = new TransformControls(camera, canvas); tc.setSize(0.9); const tch = tc.getHelper(); tch.userData.esHelper = true; scene.add(tch);
  M.tc = tc; let antes = null;
  tc.addEventListener('dragging-changed', (e) => {
    controls.enabled = !e.value; const o = tc.object; if (!o) return;
    if (e.value) { antes = estado(o); if (o.userData.body) o.userData.body.type = CANNON.Body.KINEMATIC; }
    else { M.historia.push({ tipo: 'mover', obj: o, antes, despues: estado(o) }); o.userData.pieza.home.copy(o.position); o.userData.pieza.homeQ.copy(o.quaternion);
      if (o.userData.body) { sincronizarCuerpo(o); o.userData.body.type = CANNON.Body.DYNAMIC; o.userData.body.wakeUp(); } M.contar?.('movidas'); }
  });
  tc.addEventListener('objectChange', () => { caja.setFromObject(tc.object); M.ui.inspector(tc.object, true); if (tc.object?.userData.body) sincronizarCuerpo(tc.object); });
  M.snap = (on) => { tc.setTranslationSnap(on ? 0.25 : null); tc.setRotationSnap(on ? THREE.MathUtils.degToRad(15) : null); };

  // ---------- deshacer
  const estado = (o) => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
  const aplicar = (o, e) => { o.position.copy(e.p); o.quaternion.copy(e.q); o.scale.copy(e.s); o.visible = e.v; if (o.userData.pieza) { o.userData.pieza.home.copy(e.p); o.userData.pieza.homeQ.copy(e.q); } sincronizarCuerpo(o); if (o.userData.body) { if (e.v) mundo.addBody(o.userData.body); else mundo.removeBody(o.userData.body); } };
  M.historia = [];
  M.deshacer = () => { const h = M.historia.pop(); if (!h) return false;
    if (h.tipo === 'mover' || h.tipo === 'borrar') aplicar(h.obj, h.antes);
    if (h.tipo === 'agregar') { h.obj.visible = false; M.quitarCuerpo(h.obj); }
    if (h.tipo === 'lote') h.items.forEach(([o, e]) => aplicar(o, e));
    M.seleccionar(null); return true; };
  M.foto = (lista) => ({ tipo: 'lote', items: lista.map((o) => [o, estado(o)]) });
  M.borrar = (o = M.seleccion) => { if (!o || !o.userData.pieza?.movible) return; M.historia.push({ tipo: 'borrar', obj: o, antes: estado(o) }); o.visible = false; if (o.userData.body) mundo.removeBody(o.userData.body); M.seleccionar(null); };
  M.duplicar = (o = M.seleccion) => { if (!o) return; const c = o.clone(true); c.position.add(V(1, 0, 1)); o.parent.add(c); M.pieza(c, { ...o.userData.pieza, id: undefined, alias: [] });
    if (o.userData.body) M.agregarCuerpo(c, { masa: o.userData.body.mass, dormir: false }); M.historia.push({ tipo: 'agregar', obj: c }); M.seleccionar(c); };
  M.agregar = (item, pos) => { const o = item.crear(); o.position.copy(pos ?? controls.target.clone().add(V(0, item.alto ?? 1, 0))); (item.padre ?? scene).add(o); M.pieza(o, item.meta ?? { nombre: item.nombre });
    if (item.fisica) M.agregarCuerpo(o, { ...item.fisica, dormir: false }); M.historia.push({ tipo: 'agregar', obj: o }); M.seleccionar(o); M.contar?.('agregadas'); return o; };

  // ---------- explosión (desarmar / armar)
  M.explosion = (f, grupo) => { for (const p of M.piezas) { const u = p.userData.pieza; if (!u.explota || (grupo && u.grupo !== grupo)) continue;
    p.position.copy(u.home).addScaledVector(u.explota, f); if (p.userData.body) sincronizarCuerpo(p); } if (M.seleccion) caja.setFromObject(M.seleccion); };

  // ---------- corte
  const plano = new THREE.Plane(V(-1, 0, 0), 1e5); M.corte = { plano, eje: 'x' };
  M.setCorte = (eje, valor, on = true) => { renderer.clippingPlanes = on ? [plano] : []; const n = { x: V(-1, 0, 0), y: V(0, -1, 0), z: V(0, 0, -1) }[eje]; plano.normal.copy(n); plano.constant = valor; M.corte.eje = eje; M.corte.on = on; };

  // ---------- medir
  M.medicion = { puntos: [], objetos: [] };
  const medir = (p) => { const m = M.medicion; const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12 * (op.escalaUI ?? 1), 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f, depthTest: false })); dot.renderOrder = 9; dot.position.copy(p); dot.userData.esHelper = true; scene.add(dot); m.objetos.push(dot); m.puntos.push(p.clone());
    if (m.puntos.length === 2) { const [a, b] = m.puntos, l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: 0xffd23f, depthTest: false })); l.renderOrder = 9; l.userData.esHelper = true; scene.add(l); m.objetos.push(l);
      const d = a.distanceTo(b) * (op.escalaMetros ?? 1); M.ui.toast(`Distancia: ${d < 1 ? (d * 100).toFixed(1) + ' cm' : d.toFixed(2) + ' m'} · desnivel ${(Math.abs(b.y - a.y) * (op.escalaMetros ?? 1)).toFixed(2)} m`); m.puntos = []; } };
  M.limpiarMedidas = () => { M.medicion.objetos.forEach((o) => scene.remove(o)); M.medicion = { puntos: [], objetos: [] }; };

  // ---------- modo caminar (primera persona propia: puntero bloqueado o arrastre)
  const fp = { yaw: 0, pitch: 0, vel: V(), teclas: {}, alto: op.altoOjos ?? 1.65, cargando: null };
  M.fp = fp;
  M.alturaSuelo = (x, z, desde = 1e4) => { let y = op.alturaTerreno ? op.alturaTerreno(x, z) : (op.sueloY ?? 0); ray.set(V(x, desde, z), V(0, -1, 0)); ray.far = 1e5; const h = ray.intersectObjects(M.suelos, true).find((k) => k.object.visible); if (h && h.point.y > y) y = h.point.y; return y; };
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; fp.teclas[e.code] = true; atajo(e); });
  addEventListener('keyup', (e) => { fp.teclas[e.code] = false; });
  document.addEventListener('mousemove', (e) => { if (M.modo !== 'caminar') return; if (document.pointerLockElement === canvas || arrastrando) { fp.yaw -= e.movementX * 0.0022; fp.pitch = THREE.MathUtils.clamp(fp.pitch - e.movementY * 0.0022, -1.45, 1.45); } });
  let arrastrando = false;
  M.setModo = (m) => {
    M.modo = m; tc.detach(); controls.enabled = m !== 'caminar';
    if (m === 'caminar') { const d = V(); camera.getWorldDirection(d); fp.yaw = Math.atan2(-d.x, -d.z); fp.pitch = 0;
      const p = op.inicioCaminar ? V(...op.inicioCaminar) : camera.position.clone(); camera.position.set(p.x, op.volar ? p.y : M.alturaSuelo(p.x, p.z) + fp.alto, p.z); canvas.requestPointerLock?.()?.catch?.(() => {}); }
    else if (document.pointerLockElement) document.exitPointerLock();
    if (m === 'construir' && M.seleccion?.userData.pieza?.movible) tc.attach(M.seleccion);
    if (m === 'simular') M.setFisica(true);
    M.ui.modo(m); op.alCambiarModo?.(m);
  };
  M.setFisica = (on) => { M.fisicaOn = on; if (on) M.cuerpos.forEach((o) => { sincronizarCuerpo(o); o.userData.body?.wakeUp(); }); M.ui.fisica(on); };
  function moverCaminando(dt) {
    const k = fp.teclas, corre = k.ShiftLeft || k.ShiftRight ? 2.2 : 1, v = (op.velCaminar ?? 4.2) * corre;
    const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const fw = V(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw)), rt = V(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));
    const paso = fw.multiplyScalar(f).add(rt.multiplyScalar(s)); if (paso.lengthSq()) paso.normalize().multiplyScalar(v * dt);
    if (op.volar) {                                               // vuelo libre (sin gravedad): W/S van hacia donde miras
      const d = V(); camera.getWorldDirection(d); const lat = V(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));
      camera.position.addScaledVector(d, f * v * dt).addScaledVector(lat, s * v * dt); if (k.Space) camera.position.y += v * dt; if (k.KeyC || k.ControlLeft) camera.position.y -= v * dt;
      op.limitarVuelo?.(camera.position); camera.rotation.set(fp.pitch, fp.yaw, 0, 'YXZ'); return; }
    const nueva = camera.position.clone().add(paso), yS = M.alturaSuelo(nueva.x, nueva.z, camera.position.y + 0.6);
    const pie = camera.position.y - fp.alto;
    if (yS - pie < (op.escalon ?? 0.75)) { camera.position.x = nueva.x; camera.position.z = nueva.z; }   // no sube muros altos
    const suelo = M.alturaSuelo(camera.position.x, camera.position.z, camera.position.y + 0.6);
    fp.vel.y -= 18 * dt; if (k.Space && camera.position.y - fp.alto <= suelo + 0.05) fp.vel.y = 6.2;
    camera.position.y += fp.vel.y * dt; if (camera.position.y - fp.alto < suelo) { camera.position.y = suelo + fp.alto; fp.vel.y = 0; }
    camera.rotation.set(fp.pitch, fp.yaw, 0, 'YXZ');
    if (fp.cargando) { const d = V(); camera.getWorldDirection(d); const o = fp.cargando; o.position.copy(camera.position).addScaledVector(d, 2.2).add(V(0, -0.4, 0)); if (o.parent !== scene) o.parent.worldToLocal(o.position); sincronizarCuerpo(o); }
  }
  M.agarrar = () => { if (fp.cargando) { M.lanzar(0); return; } const h = M.pick(innerWidth / 2, innerHeight / 2); const o = h?.object.userData.raiz; if (!o || !o.userData.body || h.distance > 6) { M.ui.toast('Acércate a una piedra suelta (mira al centro) y presiona E'); return; }
    fp.cargando = o; o.userData.body.type = CANNON.Body.KINEMATIC; M.ui.toast(`Cargando: ${o.userData.pieza.nombre} · clic o Q para lanzar, E para soltar`); };
  M.lanzar = (fuerza = 14) => { const o = fp.cargando; if (!o) return; fp.cargando = null; const b = o.userData.body; sincronizarCuerpo(o); b.type = CANNON.Body.DYNAMIC; b.wakeUp();
    const d = V(); camera.getWorldDirection(d); b.velocity.set(d.x * fuerza, d.y * fuerza + fuerza * 0.2, d.z * fuerza); M.setFisica(true); M.contar?.('lanzadas'); };

  // ---------- entrada de puntero
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { document.activeElement?.blur?.(); down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (M.modo === 'caminar') { if (document.pointerLockElement !== canvas) { arrastrando = true; canvas.requestPointerLock?.()?.catch?.(() => {}); } else if (fp.cargando) M.lanzar(); } });
  addEventListener('pointerup', (e) => { arrastrando = false; if (!down) return; const mov = Math.hypot(e.clientX - down.x, e.clientY - down.y); const d0 = down; down = null;
    if (mov > 5 || e.target !== canvas || M.modo === 'caminar' || tc.dragging) return; clic(e.clientX, e.clientY, e); void d0; });
  function clic(x, y, e) {
    const h = M.pick(x, y); if (M.herramienta === 'medir') { if (h) medir(h.point); return; }
    if (op.alClic?.(h, e)) return;
    const o = h?.object.userData.raiz ?? null;
    if (M.modo === 'simular' && o?.userData.body && M.fisicaOn) { const b = o.userData.body; b.wakeUp(); const d = h.point.clone().sub(camera.position).normalize().multiplyScalar(op.empuje ?? 6 * b.mass);
      b.applyImpulse(new CANNON.Vec3(d.x, d.y, d.z), new CANNON.Vec3(h.point.x, h.point.y, h.point.z)); M.contar?.('empujadas'); }
    M.seleccionar(o);
  }
  canvas.addEventListener('dblclick', (e) => { const h = M.pick(e.clientX, e.clientY); if (h && M.modo !== 'caminar') M.volarA(camera.position.clone().lerp(h.point, 0.6), h.point, 0.9); });
  function atajo(e) {
    const c = e.code;
    if (c === 'Digit1') M.setModo('explorar'); if (c === 'Digit2') M.setModo('caminar'); if (c === 'Digit3') M.setModo('construir'); if (c === 'Digit4') M.setModo('simular');
    if (c === 'KeyE' && M.modo === 'caminar') { if (fp.cargando) { const o = fp.cargando; fp.cargando = null; o.userData.body.type = CANNON.Body.DYNAMIC; o.userData.body.wakeUp(); M.setFisica(true); } else M.agarrar(); }
    if (c === 'KeyQ' && M.modo === 'caminar') M.lanzar();
    if (c === 'KeyG') { tc.setMode('translate'); M.ui.toast('Mover (G)'); } if (c === 'KeyR' && !e.ctrlKey) { tc.setMode('rotate'); M.ui.toast('Rotar (R)'); }
    if ((c === 'Delete' || c === 'Backspace') && M.modo === 'construir') M.borrar();
    if (c === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); M.deshacer() ? M.ui.toast('Deshecho') : M.ui.toast('Nada que deshacer'); }
    if (c === 'KeyD' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); M.duplicar(); }
    if (c === 'KeyF' && M.seleccion) M.encuadrar(M.seleccion);
    if (c === 'Escape') { M.seleccionar(null); if (M.herramienta) M.ui.herramienta(null); }
    if (c === 'KeyH') M.ui.ayuda();
    op.alTecla?.(e);
  }
  M.captura = () => { renderer.render(scene, camera); const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = `${op.id ?? 'escena'}_${Date.now()}.png`; a.click(); };
  M.guardar = () => { try { localStorage.setItem('s16_' + op.id, JSON.stringify(M.piezas.filter((p) => p.userData.pieza.movible).map((p) => [p.userData.pieza.id, p.position.toArray(), p.quaternion.toArray(), p.visible]))); M.ui.toast('Diseño guardado en este navegador'); } catch { M.ui.toast('No se pudo guardar (almacenamiento bloqueado)'); } };
  M.cargar = () => { try { const d = JSON.parse(localStorage.getItem('s16_' + op.id) || 'null'); if (!d) return M.ui.toast('No hay diseño guardado'); const mapa = new Map(M.piezas.map((p) => [p.userData.pieza.id, p]));
    d.forEach(([id, p, q, v]) => { const o = mapa.get(id); if (!o) return; o.position.fromArray(p); o.quaternion.fromArray(q); o.visible = v; o.userData.pieza.home.copy(o.position); sincronizarCuerpo(o); }); M.ui.toast('Diseño cargado'); } catch { M.ui.toast('No se pudo cargar'); } };

  // ---------- contadores para la IA y el HUD
  M.conteo = {}; M.contar = (k, n = 1) => { M.conteo[k] = (M.conteo[k] ?? 0) + n; };

  // ---------- UI + copiloto
  M.audio = crearAudio(op);
  M.ui = crearUI(M, op);
  M.ia = new Copiloto(M, op);

  // ---------- bucle
  const reloj = new THREE.Clock(); let acum = 0, fpsT = 0, fpsN = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, reloj.getDelta()); M.tiempo += dt;
    if (vuelo) { vuelo.k = Math.min(1, vuelo.k + dt / vuelo.dur); const s = vuelo.k * vuelo.k * (3 - 2 * vuelo.k); camera.position.lerpVectors(vuelo.p0, vuelo.p1, s); controls.target.lerpVectors(vuelo.t0, vuelo.t1, s); if (vuelo.k >= 1) vuelo = null; }
    if (M.modo === 'caminar') moverCaminando(dt); else controls.update();
    if (M.fisicaOn) { acum += dt; mundo.step(1 / 60, dt, 4);
      for (const o of M.cuerpos) { const b = o.userData.body; if (!b || b.type === CANNON.Body.STATIC) continue;
        const sigue = o.userData.cinematicoSync;
        if (b.type === CANNON.Body.KINEMATIC && !sigue) continue;
        if (b.sleepState === CANNON.Body.SLEEPING && !sigue) continue;
        const wp = V(b.position.x, b.position.y, b.position.z), wq = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
        if (o.parent && o.parent !== scene) { o.parent.worldToLocal(wp); const pq = new THREE.Quaternion(); o.parent.getWorldQuaternion(pq); wq.premultiply(pq.invert()); }
        o.position.copy(wp); o.quaternion.copy(wq); }
      if (M.seleccion) caja.setFromObject(M.seleccion); }
    for (const f of M.cadaFrame) f(dt, M.tiempo);
    M.ui.frame(dt);
    renderer.render(scene, camera);
    fpsN++; fpsT += dt; if (fpsT > 0.5) { M.fps = fpsN / fpsT; fpsN = 0; fpsT = 0; M.ui.fps(M.fps); }
  });
  return M;
}
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d)[.,](\d)/g, '$1§$2').replace(/[¿?¡!.,;:()«»"]/g, ' ').replace(/§/g, '.').replace(/\s+/g, ' ').trim();

// ---------- utilidades de materiales naturales (texturas procedurales en canvas)
export function texturaPiedra({ base = '#a9a398', juntas = '#4a463f', poligonal = true, n = 26, tam = 512, seed = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = tam; const g = c.getContext('2d');
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = base; g.fillRect(0, 0, tam, tam);
  for (let i = 0; i < 9000; i++) { const v = 150 + rnd() * 70 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.08 + rnd() * 0.1})`; g.fillRect(rnd() * tam, rnd() * tam, 1 + rnd() * 3, 1 + rnd() * 3); }
  g.strokeStyle = juntas; g.lineWidth = 3; g.lineJoin = 'round';
  if (poligonal) {                                               // celdas tipo Voronoi aproximadas (sillería poligonal)
    const pts = Array.from({ length: n }, () => [rnd() * tam, rnd() * tam]); const img = g.getImageData(0, 0, tam, tam); const d = img.data;
    const cerca = (x, y) => { let a = 1e9, b = 1e9; for (const [px, py] of pts) for (const ox of [-tam, 0, tam]) for (const oy of [-tam, 0, tam]) { const dd = (x - px - ox) ** 2 + (y - py - oy) ** 2; if (dd < a) { b = a; a = dd; } else if (dd < b) b = dd; } return Math.sqrt(b) - Math.sqrt(a); };
    for (let y = 0; y < tam; y += 1) for (let x = 0; x < tam; x += 1) { const e = cerca(x, y); if (e < 3.2) { const i = (y * tam + x) * 4, k = e < 1.6 ? 0.35 : 0.7; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } }
    g.putImageData(img, 0, 0);
  } else { const fil = 8, h = tam / fil; for (let r = 0; r < fil; r++) { g.beginPath(); g.moveTo(0, r * h); g.lineTo(tam, r * h); g.stroke(); for (let k = 0; k < 5; k++) { const x = ((k + (r % 2) * 0.5) / 5) * tam; g.beginPath(); g.moveTo(x, r * h); g.lineTo(x, (r + 1) * h); g.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function texturaRuido({ base = '#6f8f4a', var: va = 30, tam = 256, seed = 3, rayas = false } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = tam; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, tam, tam);
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < tam * tam / 3; i++) { const k = (rnd() - 0.5) * va; g.fillStyle = `rgba(${k > 0 ? 255 : 0},${k > 0 ? 255 : 0},${k > 0 ? 220 : 0},${Math.abs(k) / 255})`; if (rayas) g.fillRect(rnd() * tam, rnd() * tam, 1, 3 + rnd() * 8); else g.fillRect(rnd() * tam, rnd() * tam, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
