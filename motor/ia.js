// =====================================================================
// COPILOTO IA · funciona 100 % en el navegador
//  · Lenguaje: intérprete de órdenes en español (intenciones + entidades + números)
//    y búsqueda semántica ligera (TF-IDF) sobre la base de conocimiento del proyecto
//  · Voz: Web Speech API (reconocimiento es-PE + síntesis de voz)
//  · Cámara: MediaPipe Hand Landmarker (pellizco = agarrar/seleccionar, mano abierta = girar)
// =====================================================================
import { norm } from './motor.js';
const STOP = new Set('el la los las un una unos unas de del al a y o que en por para con como es son se me te lo le les mi tu su sus este esta eso esa hay muy mas pero cual cuales quien donde cuando porque why what'.split(' '));
const tokens = (s) => norm(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(es|s)$/, ''));

export class Copiloto {
  constructor(M, op) {
    this.M = M; this.op = op; this.tools = []; this.voz = false; this.kb = (op.conocimiento ?? []).map((d) => ({ ...d, tok: tokens(d.t + ' ' + (d.k ?? '')) }));
    const df = {}; this.kb.forEach((d) => new Set(d.tok).forEach((w) => df[w] = (df[w] ?? 0) + 1)); this.idf = (w) => Math.log(1 + this.kb.length / (df[w] ?? 0.5));
    this.dom(); this.base();
  }
  // ---------------- interfaz
  dom() {
    const d = document.createElement('div'); d.className = 'copiloto';
    d.innerHTML = `<div class="cab"><span>✦ COPILOTO IA · en tu navegador</span><span class="est">listo</span><button class="min" title="Minimizar">–</button></div>
      <div class="log"></div>
      <div class="entrada"><input placeholder="Escribe o habla: «${this.op.ejemploIA ?? 'llévame a…'}»"><button class="mic" title="Hablar (Web Speech API)">🎙</button><button class="mano" title="Control con la mano (cámara)">✋</button><button class="vz" title="Respuestas en voz alta">🔈</button><button class="env">Enviar</button></div>
      <div class="chips"></div>`;
    this.M.ui.raiz.appendChild(d); this.el = d; this.log = d.querySelector('.log'); this.inp = d.querySelector('input'); this.est = d.querySelector('.est');
    d.querySelector('.env').onclick = () => this.enviar(this.inp.value);
    this.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { this.enviar(this.inp.value); this.inp.blur(); } e.stopPropagation(); });
    d.querySelector('.mic').onclick = () => this.escuchar();
    d.querySelector('.mano').onclick = () => this.mano();
    d.querySelector('.vz').onclick = (e) => { this.voz = !this.voz; e.target.classList.toggle('on', this.voz); this.decir(this.voz ? 'Voz activada' : ''); };
    d.querySelector('.min').onclick = () => d.classList.toggle('mini');
    (this.op.sugerencias ?? ['ayuda']).forEach((s) => { const c = document.createElement('span'); c.textContent = s; c.onclick = () => this.enviar(s); d.querySelector('.chips').appendChild(c); });
    this.msg('ia', this.op.saludoIA ?? 'Hola. Puedo mover la cámara, desarmar, simular y responder preguntas. Escribe «ayuda».');
  }
  msg(quien, texto, traza) {
    const p = document.createElement('div'); p.className = 'm ' + quien;
    if (traza?.length) p.innerHTML = `<div class="traza">${traza.map((t) => `<div>✓ ${t}</div>`).join('')}</div>`;
    const t = document.createElement('div'); t.className = 't'; t.innerHTML = texto; p.appendChild(t);
    this.log.appendChild(p); this.log.scrollTop = this.log.scrollHeight;
    if (quien === 'ia') this.decir(t.textContent);
  }
  decir(t) { if (!this.voz || !t || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith('es')); if (v) u.voice = v; u.rate = 1.05; speechSynthesis.speak(u); }

  // ---------------- registro de herramientas
  herramienta(t) { this.tools.push({ peso: 1, ...t, claves: t.claves.map(norm) }); }
  numero(txt, def = null) { const m = norm(txt).replace(/(\d) coma (\d)/g, '$1.$2').replace(/(^| )(punto|cero) (\d)/g, ' 0.$3').match(/-?\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : def; }
  base() {
    const M = this.M, T = (t) => this.herramienta(t);
    T({ id: 'ayuda', claves: ['ayuda', 'que puedes hacer', 'comandos', 'ordenes'], run: () => ({ texto: 'Puedo: ' + this.tools.filter((t) => t.ayuda).map((t) => `<b>${t.ayuda}</b>`).join(' · ') + '. También respondo preguntas sobre el tema.' }) });
    T({ id: 'modo', claves: ['modo caminar', 'caminar', 'camina', 'primera persona', 'modo explorar', 'explorar', 'vista orbital', 'modo construir', 'construir', 'editar', 'modo simular', 'simular', 'simulacion'], ayuda: 'cambiar de modo (caminar, construir…)',
      run: (x) => { const m = /camin|primera/.test(x) ? 'caminar' : /constru|editar/.test(x) ? 'construir' : /simul/.test(x) ? 'simular' : 'explorar'; M.setModo(m); return { texto: `Modo ${m}.`, traza: [`motor.setModo('${m}')`] }; } });
    T({ id: 'ir', claves: ['llevame', 'llevarme', 'ir a', 've a', 'vamos', 'muestrame', 'mostrar', 'ensename', 'donde esta', 'acercate', 'enfoca', 'mira', 'selecciona'], ayuda: 'llevarte a un lugar o pieza',
      run: (x) => { const r = M.buscar(x); if (!r) return null;
        if (r.tipo === 'lugar') { M.volarA(r.l.pos, r.l.target); return { texto: `Te llevo a <b>${r.l.nombre}</b>. ${r.l.desc}`, traza: [`camara.volarA('${r.l.nombre}')`] }; }
        M.seleccionar(r.p); M.encuadrar(r.p); const u = r.p.userData.pieza; return { texto: `<b>${u.nombre}</b>. ${u.desc}`, traza: [`seleccionar('${u.nombre}')`, 'camara.encuadrar()'] }; } });
    T({ id: 'ocultar', claves: ['oculta', 'esconde', 'quita', 'retira'], peso: 0.9, run: (x) => { const r = M.buscar(x); if (r?.tipo !== 'pieza') return null; M.historia.push(M.foto([r.p])); r.p.visible = false; return { texto: `Oculté ${r.p.userData.pieza.nombre}.`, traza: [`ocultar('${r.p.userData.pieza.nombre}')`] }; } });
    T({ id: 'todo', claves: ['muestra todo', 'mostrar todo', 'ver todo', 'restaura', 'vista completa'], run: () => { M.ui.mostrarTodo(); return { texto: 'Todo visible otra vez.', traza: ['ui.mostrarTodo()'] }; } });
    T({ id: 'desarmar', claves: ['desarma', 'desarmar', 'despiece', 'explota', 'separa', 'descompon', 'desmonta', 'deconstruye'], ayuda: 'desarmar o armar', run: (x) => {
      const g = this.grupo(x); M.explosionF = 1; animar((k) => M.explosion(k, g)); return { texto: `Desarmé ${g ? '«' + g + '»' : 'el conjunto'}: cada pieza queda separada. Tócala para ver qué es.`, traza: [`motor.explosion(1${g ? `, '${g}'` : ''})`] }; } });
    T({ id: 'armar', claves: ['arma', 'armar', 'ensambla', 'ensamblar', 'reconstruye', 'junta', 'une las piezas', 'monta'], run: (x) => { const g = this.grupo(x); M.explosionF = 0; animar((k) => M.explosion(1 - k, g)); return { texto: 'Ensamblado.', traza: [`motor.explosion(0${g ? `, '${g}'` : ''})`] }; } });
    T({ id: 'deshacer', claves: ['deshacer', 'deshaz', 'regresa', 'revierte'], run: () => ({ texto: M.deshacer() ? 'Deshice el último cambio.' : 'No hay cambios que deshacer.', traza: ['motor.deshacer()'] }) });
    T({ id: 'captura', claves: ['captura', 'foto', 'screenshot', 'imagen de la escena'], run: () => { M.captura(); return { texto: 'Descargué una captura PNG.', traza: ['motor.captura()'] }; } });
    T({ id: 'hora', claves: ['hora', 'amanecer', 'atardecer', 'mediodia', 'noche', 'sol a las', 'ocaso'], ayuda: 'cambiar la hora del sol', run: (x) => { let h = this.numero(x, null); if (/amanec/.test(x)) h = 6.3; if (/atardec|ocaso/.test(x)) h = 17.6; if (/mediodia/.test(x)) h = 12; if (/noche/.test(x)) h = 19.5; if (h === null) return null; if (/tarde|pm/.test(x) && h < 12) h += 12; M.setHora(h); M.ui.lab.hora?.(h); return { texto: `Sol a las ${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}.`, traza: [`motor.setHora(${h.toFixed(1)})`] }; } });
    T({ id: 'fisica', claves: ['fisica', 'gravedad'], run: (x) => { const on = !/(apaga|desactiva|sin)/.test(x); M.setFisica(on); return { texto: `Física ${on ? 'activada' : 'pausada'}.`, traza: [`motor.setFisica(${on})`] }; } });
    T({ id: 'corte', claves: ['corte', 'corta', 'seccion', 'rebana'], ayuda: 'cortar el modelo con un plano', run: (x) => { if (/quita|sin|apaga/.test(x)) { M.setCorte('x', 0, false); return { texto: 'Corte desactivado.', traza: ['motor.setCorte(off)'] }; }
      const eje = /vertical|lateral| x/.test(x) ? 'x' : /horizontal|altura| y/.test(x) ? 'y' : 'z'; const v = this.numero(x, 0); M.setCorte(eje, v, true); return { texto: `Corte en ${eje} = ${v}. Di «quita el corte» para volver.`, traza: [`motor.setCorte('${eje}', ${v})`] }; } });
    T({ id: 'medir', claves: ['medir', 'mide', 'distancia'], run: () => { M.ui.herramienta('medir'); return { texto: 'Haz clic en dos puntos y te digo la distancia.', traza: ["ui.herramienta('medir')"] }; } });
  }
  grupo(x) { const gs = [...new Set(this.M.piezas.map((p) => p.userData.pieza.grupo))]; return gs.find((g) => x.includes(norm(g))) ?? (this.op.grupoPorPalabra?.(x)); }

  // ---------------- interpretar y ejecutar
  async enviar(texto) {
    texto = (texto ?? '').trim(); if (!texto) return; this.inp.value = ''; this.msg('yo', texto);
    this.est.textContent = 'pensando…';
    const partes = norm(texto).split(/ y luego | luego | despues | y despues |; /).filter(Boolean);
    const traza = [], textos = [];
    for (const parte of partes) {
      const r = await this.ejecutar(parte, texto); if (r) { traza.push(...(r.traza ?? [])); textos.push(r.texto); }
    }
    this.est.textContent = 'listo';
    if (!textos.length) { const k = this.responder(texto); this.msg('ia', k.texto, k.traza); return; }
    this.msg('ia', textos.join(' '), traza);
  }
  async ejecutar(x, original) {
    const pregunta = /^(que|como|por que|porque|cuando|quien|cuanto|cual|donde esta construid|explica|explicame|define|para que)/.test(x) && !/^(que pasa si|como seria si)/.test(x);
    const cands = this.tools.map((t) => { let s = 0; for (const c of t.claves) if (new RegExp(`(^| )${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(x)) s += c.split(' ').length; return [s * t.peso, t]; }).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
    if (pregunta && !cands.find(([, t]) => t.siemprePregunta)) { const k = this.responder(original); return k; }
    for (const [, t] of cands) { try { const r = await t.run(x, original); if (r) return r; } catch (e) { console.error(e); return { texto: 'Algo falló al ejecutar esa orden: ' + e.message }; } }
    return null;
  }
  responder(q) {
    const tq = tokens(q); if (!this.kb.length || !tq.length) return { texto: this.noSe(), traza: ['conocimiento.buscar() → sin resultado'] };
    const puntaje = this.kb.map((d) => { let s = 0; for (const w of new Set(tq)) if (d.tok.includes(w)) s += this.idf(w); return [s / Math.sqrt(d.tok.length + 4), d]; }).sort((a, b) => b[0] - a[0]);
    const [s, d] = puntaje[0];
    if (s < 0.35) { const r = this.M.buscar(q); if (r) { const u = r.tipo === 'pieza' ? r.p.userData.pieza : r.l; if (r.tipo === 'pieza') this.M.seleccionar(r.p); return { texto: `<b>${u.nombre}</b>: ${u.desc || 'sin descripción.'} ${u.dato ? '· ' + u.dato : ''}`, traza: [`escena.buscar('${u.nombre}')`] }; }
      return { texto: this.noSe(), traza: [`conocimiento.buscar() → similitud ${s.toFixed(2)} (baja)`] }; }
    const extra = puntaje[1] && puntaje[1][0] > s * 0.75 ? ' ' + puntaje[1][1].t : '';
    if (d.accion) d.accion(this.M);
    return { texto: d.t + extra + `<span class="fuente">fuente: ${d.f ?? 'base del curso'} · similitud ${s.toFixed(2)}</span>`, traza: [`conocimiento.buscar('${tq.slice(0, 3).join(' ')}') → ${d.id ?? 'dato'}`] };
  }
  noSe() { return `No lo sé con certeza y prefiero no inventar. Prueba con: ${(this.op.sugerencias ?? []).slice(0, 3).map((s) => `«${s}»`).join(', ')}.`; }

  // ---------------- voz
  escuchar() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const b = this.el.querySelector('.mic');
    if (!SR) { this.msg('ia', 'Tu navegador no tiene reconocimiento de voz. Usa Chrome o Edge (en localhost o https).'); return; }
    if (this.rec) { this.rec.stop(); return; }
    const r = new SR(); r.lang = 'es-PE'; r.interimResults = true; r.maxAlternatives = 1; this.rec = r; b.classList.add('on'); this.est.textContent = 'escuchando…';
    r.onresult = (e) => { const res = e.results[e.results.length - 1]; this.inp.value = res[0].transcript; if (res.isFinal) this.enviar(res[0].transcript); };
    r.onerror = (e) => { this.msg('ia', e.error === 'not-allowed' ? 'No tengo permiso para el micrófono: actívalo en el candado de la barra de direcciones.' : 'No te escuché bien (' + e.error + '). Intenta de nuevo.'); };
    r.onend = () => { this.rec = null; b.classList.remove('on'); this.est.textContent = 'listo'; };
    r.start();
  }

  // ---------------- mano por cámara (MediaPipe)
  async mano() {
    const b = this.el.querySelector('.mano'), M = this.M;
    if (this.hand) { this.hand.stop(); this.hand = null; b.classList.remove('on'); return; }
    b.classList.add('on'); this.est.textContent = 'cargando visión…';
    try {
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const { FilesetResolver, HandLandmarker } = await import(`${V}/vision_bundle.mjs`);
      const fs = await FilesetResolver.forVisionTasks(`${V}/wasm`);
      const hl = await HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 });
      const video = document.createElement('video'); video.autoplay = true; video.playsInline = true; video.muted = true;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } }); video.srcObject = stream; await video.play();
      const caja = document.createElement('div'); caja.className = 'camara'; const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; caja.append(video, cv);
      const lab = document.createElement('span'); caja.appendChild(lab); document.body.appendChild(caja);
      const cursor = document.createElement('div'); cursor.className = 'cursorMano'; document.body.appendChild(cursor);
      const g = cv.getContext('2d'); let vivo = true, previo = null, pellizco = false, arrastre = null;
      const plano = new M.THREE.Plane(new M.THREE.Vector3(0, 1, 0), 0), ray = new M.THREE.Raycaster(), p2 = new M.THREE.Vector2(), hit = new M.THREE.Vector3();
      this.est.textContent = 'mano activa';
      this.msg('ia', 'Control con la mano activo: <b>pellizca</b> (pulgar + índice) para seleccionar y arrastrar; con la <b>mano abierta</b> gira la vista; <b>puño</b> = pausa.');
      const loop = () => {
        if (!vivo) return; const r = hl.detectForVideo(video, performance.now()); g.clearRect(0, 0, 320, 240);
        const lm = r.landmarks?.[0];
        if (lm) {
          g.fillStyle = '#ffd23f'; lm.forEach((p) => g.fillRect((1 - p.x) * 320 - 2, p.y * 240 - 2, 4, 4));
          const ix = (1 - lm[8].x) * innerWidth, iy = lm[8].y * innerHeight; cursor.style.transform = `translate(${ix}px, ${iy}px)`; cursor.hidden = false;
          const d = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
          const ext = [8, 12, 16, 20].filter((k) => lm[k].y < lm[k - 2].y).length;
          const gesto = d < 0.055 ? 'pellizco' : ext >= 4 ? 'abierta' : ext === 0 ? 'puño' : 'apunta'; lab.textContent = gesto; cursor.dataset.g = gesto;
          if (gesto === 'pellizco' && !pellizco) {                         // inicio de pellizco = clic
            const h = M.pick(ix, iy); const o = h?.object.userData.raiz; if (o) { M.seleccionar(o); if (o.userData.pieza?.movible) { arrastre = o; plano.constant = -o.getWorldPosition(hit).y; if (o.userData.body) o.userData.body.type = 4; } } }
          if (gesto === 'pellizco' && arrastre) { p2.set(ix / innerWidth * 2 - 1, -iy / innerHeight * 2 + 1); ray.setFromCamera(p2, M.camera); if (ray.ray.intersectPlane(plano, hit)) { const pl = arrastre.parent.worldToLocal(hit.clone()); arrastre.position.x = pl.x; arrastre.position.z = pl.z; M.sincronizarCuerpo(arrastre); arrastre.userData.pieza.home.copy(arrastre.position); } }
          if (gesto !== 'pellizco' && arrastre) { if (arrastre.userData.body) { arrastre.userData.body.type = 1; arrastre.userData.body.wakeUp(); } M.contar('movidas'); arrastre = null; }
          if (gesto === 'abierta' && previo && M.modo !== 'caminar') { const dx = ix - previo[0], dy = iy - previo[1]; const off = M.camera.position.clone().sub(M.controls.target); const sph = new M.THREE.Spherical().setFromVector3(off);
            sph.theta -= dx * 0.006; sph.phi = Math.min(Math.max(0.15, sph.phi - dy * 0.004), M.controls.maxPolarAngle); off.setFromSpherical(sph); M.camera.position.copy(M.controls.target).add(off); }
          if (gesto === 'abierta' && M.modo === 'caminar' && previo) { M.fp.yaw -= (ix - previo[0]) * 0.004; }
          pellizco = gesto === 'pellizco'; previo = [ix, iy];
        } else { cursor.hidden = true; previo = null; }
        requestAnimationFrame(loop);
      };
      loop();
      this.hand = { stop: () => { vivo = false; stream.getTracks().forEach((t) => t.stop()); caja.remove(); cursor.remove(); this.est.textContent = 'listo'; } };
    } catch (e) {
      b.classList.remove('on'); this.est.textContent = 'listo';
      this.msg('ia', 'No pude iniciar la cámara o el modelo de manos (' + (e.message ?? e) + '). Revisa el permiso de cámara y la conexión a internet (el modelo se descarga de Google la primera vez).');
    }
  }
}
function animar(f, dur = 900) { const t0 = performance.now(); const paso = () => { const k = Math.min(1, (performance.now() - t0) / dur); f(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(paso); }; paso(); }
