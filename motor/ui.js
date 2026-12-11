// Interfaz del motor: barra de modos, herramientas, inspector, laboratorio, paleta, HUD, ayuda, intro
export function crearUI(M, op) {
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  document.documentElement.style.setProperty('--acento', op.acento ?? '#3d8bfd');
  const raiz = $('<div class="ui"></div>'); document.body.appendChild(raiz);
  const UI = {};
  // ---------- barra superior
  const top = $(`<header class="barra"><div class="marca"><b>${op.titulo}</b><span>${op.sub ?? ''}</span></div>
    <nav class="modos">${[['explorar', 'Explorar', 1], ['caminar', op.nombreCaminar ?? 'Caminar', 2], ['construir', 'Construir', 3], ['simular', 'Simular', 4]].map(([k, t, n]) => `<button data-m="${k}"><kbd>${n}</kbd>${t}</button>`).join('')}</nav>
    <div class="der"><span class="fps">-- FPS</span><button data-a="sonido" title="Sonido ambiente">♪</button><button data-a="ayuda" title="Atajos (H)">?</button><span class="vrslot"></span></div></header>`);
  raiz.appendChild(top);
  top.querySelectorAll('.modos button').forEach((b) => b.onclick = () => M.setModo(b.dataset.m));
  top.querySelector('[data-a=ayuda]').onclick = () => UI.ayuda();
  top.querySelector('[data-a=sonido]').onclick = (e) => { const on = M.audio?.alternar(); e.target.classList.toggle('on', !!on); };
  UI.modo = (m) => { top.querySelectorAll('.modos button').forEach((b) => b.classList.toggle('on', b.dataset.m === m)); document.body.dataset.modo = m; paleta.hidden = m !== 'construir' || !op.catalogo?.length; mira.hidden = m !== 'caminar'; };
  UI.fps = (f) => { top.querySelector('.fps').textContent = f.toFixed(0) + ' FPS'; };
  if (navigator.xr) import('three/addons/webxr/VRButton.js').then(({ VRButton }) => navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (!ok) return; M.renderer.xr.enabled = true; const b = VRButton.createButton(M.renderer); b.removeAttribute('style'); b.className = 'vrbtn'; top.querySelector('.vrslot').appendChild(b); })).catch(() => {});

  // ---------- herramientas
  const herr = $(`<aside class="herr">
    <button data-h="medir" title="Medir distancias: clic en dos puntos">📏<span>Medir</span></button>
    <button data-h="corte" title="Plano de corte">✂<span>Corte</span></button>
    <button data-h="explota" title="Desarmar / armar">⇲<span>Desarmar</span></button>
    <button data-h="fisica" title="Física on/off">◍<span>Física</span></button>
    <button data-h="snap" title="Ajuste a rejilla 0,25 m / 15°">#<span>Rejilla</span></button>
    <button data-h="deshacer" title="Deshacer (Ctrl+Z)">↶<span>Deshacer</span></button>
    <button data-h="foto" title="Captura PNG">◉<span>Captura</span></button>
    <button data-h="guardar" title="Guardar diseño">⤓<span>Guardar</span></button>
    <button data-h="cargar" title="Cargar diseño">⤒<span>Cargar</span></button></aside>`);
  raiz.appendChild(herr);
  const sub = $(`<div class="subpanel" hidden></div>`); raiz.appendChild(sub);
  let snap = false;
  herr.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const h = b.dataset.h;
    if (h === 'medir') UI.herramienta(M.herramienta === 'medir' ? null : 'medir');
    if (h === 'corte') UI.subpanel('corte');
    if (h === 'explota') UI.subpanel('explota');
    if (h === 'fisica') M.setFisica(!M.fisicaOn);
    if (h === 'snap') { snap = !snap; M.snap(snap); b.classList.toggle('on', snap); UI.toast(snap ? 'Rejilla activada: 0,25 m · 15°' : 'Rejilla desactivada'); }
    if (h === 'deshacer') M.deshacer() ? UI.toast('Deshecho') : UI.toast('Nada que deshacer');
    if (h === 'foto') M.captura(); if (h === 'guardar') M.guardar(); if (h === 'cargar') M.cargar(); };
  UI.herramienta = (h) => { M.herramienta = h; herr.querySelector('[data-h=medir]').classList.toggle('on', h === 'medir'); if (h === 'medir') UI.toast('Medir: haz clic en dos puntos de la escena'); else M.limpiarMedidas(); };
  UI.fisica = (on) => herr.querySelector('[data-h=fisica]').classList.toggle('on', on);
  let subActual = null;
  UI.subpanel = (tipo) => {
    if (subActual === tipo) { sub.hidden = true; subActual = null; return; } subActual = tipo; sub.hidden = false;
    if (tipo === 'corte') { const L = op.rangoCorte ?? 60;
      sub.innerHTML = `<h4>Plano de corte</h4><div class="seg">${['x', 'y', 'z'].map((e) => `<button data-e="${e}" class="${M.corte.eje === e ? 'on' : ''}">${e.toUpperCase()}</button>`).join('')}</div>
        <input type="range" min="${-L}" max="${L}" step="0.1" value="${L}"><label class="chk"><input type="checkbox" ${M.corte.on ? 'checked' : ''}> activo</label>`;
      const r = sub.querySelector('input[type=range]'), ck = sub.querySelector('.chk input'); let eje = M.corte.eje;
      const ap = () => M.setCorte(eje, +r.value, ck.checked);
      sub.querySelectorAll('.seg button').forEach((b) => b.onclick = () => { eje = b.dataset.e; sub.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)); ck.checked = true; ap(); });
      r.oninput = () => { ck.checked = true; ap(); }; ck.onchange = ap; }
    if (tipo === 'explota') {
      const grupos = [...new Set(M.piezas.filter((p) => p.userData.pieza.explota).map((p) => p.userData.pieza.grupo))];
      sub.innerHTML = `<h4>Desarmar / armar</h4><select>${['', ...grupos].map((g) => `<option value="${g}">${g || 'Todo'}</option>`).join('')}</select><input type="range" min="0" max="1" step="0.01" value="${M.explosionF ?? 0}"><small>Arrastra para separar las piezas</small>`;
      const s = sub.querySelector('select'), r = sub.querySelector('input'); r.oninput = () => { M.explosionF = +r.value; M.explosion(+r.value, s.value || undefined); }; }
  };

  // ---------- inspector
  const insp = $(`<aside class="insp" hidden></aside>`); raiz.appendChild(insp);
  UI.inspector = (o, soloNums) => {
    if (!o) { insp.hidden = true; return; } const u = o.userData.pieza ?? { nombre: 'Elemento', desc: '' }; insp.hidden = false;
    const nums = `<div class="nums mono">x ${o.position.x.toFixed(2)} · y ${o.position.y.toFixed(2)} · z ${o.position.z.toFixed(2)}<br>giro ${(o.rotation.y * 57.3).toFixed(0)}°${o.userData.body ? ` · masa ${o.userData.body.mass.toFixed(0)} kg` : ''}</div>`;
    if (soloNums) { const n = insp.querySelector('.nums'); if (n) n.outerHTML = nums; return; }
    insp.innerHTML = `<div class="k">${u.tipo || 'PIEZA'}</div><h3>${u.nombre}</h3>${u.desc ? `<p>${u.desc}</p>` : ''}${u.dato ? `<div class="dato">${u.dato}</div>` : ''}${nums}
      <div class="acc"><button data-i="ver">Encuadrar</button><button data-i="aislar">Aislar</button><button data-i="ocultar">Ocultar</button>
      ${u.movible ? '<button data-i="mover">Mover</button><button data-i="dup">Duplicar</button><button data-i="borrar">Borrar</button>' : ''}<button data-i="ia" class="pri">✦ Pregúntale</button></div>`;
    insp.querySelector('.acc').onclick = (e) => { const a = e.target.dataset.i; if (!a) return;
      if (a === 'ver') M.encuadrar(o); if (a === 'ocultar') { M.historia.push(M.foto([o])); o.visible = false; M.seleccionar(null); UI.toast('Oculto · «muestra todo» para recuperarlo'); }
      if (a === 'aislar') UI.aislar(o); if (a === 'mover') { M.setModo('construir'); M.seleccionar(o); }
      if (a === 'dup') M.duplicar(o); if (a === 'borrar') M.borrar(o); if (a === 'ia') M.ia.enviar(`¿Qué es ${u.nombre}?`); };
  };
  let aislado = null;
  UI.aislar = (o) => { if (aislado) { aislado.forEach((x) => x.visible = true); aislado = null; UI.toast('Vista completa'); return; }
    aislado = M.piezas.filter((p) => p !== o && p.visible && !o.getObjectById?.(p.id)); aislado.forEach((p) => p.visible = false); op.alAislar?.(true); M.encuadrar(o); UI.toast('Aislado · vuelve a pulsar «Aislar» para ver todo'); };
  UI.mostrarTodo = () => { M.piezas.forEach((p) => { if (!p.userData.pieza.borrada) p.visible = true; }); aislado = null; };

  // ---------- laboratorio del proyecto (sliders, botones, selects)
  const lab = $(`<aside class="lab"><h4>${op.tituloLab ?? 'Laboratorio'}</h4><div class="cuerpo"></div></aside>`); raiz.appendChild(lab);
  const labC = lab.querySelector('.cuerpo');
  UI.lab = {};
  UI.control = (c) => {
    let el;
    if (c.tipo === 'slider') { el = $(`<div class="ctl"><label>${c.etiqueta}<output></output></label><input type="range" min="${c.min}" max="${c.max}" step="${c.paso ?? 0.01}" value="${c.valor}"></div>`);
      const i = el.querySelector('input'), o = el.querySelector('output'), f = c.fmt ?? ((v) => v); const upd = () => { o.textContent = f(+i.value); c.alCambiar?.(+i.value); };
      i.oninput = upd; o.textContent = f(+c.valor); UI.lab[c.id] = (v) => { i.value = v; upd(); }; }
    if (c.tipo === 'boton') { el = $(`<button class="btn ${c.pri ? 'pri' : ''}">${c.etiqueta}</button>`); el.onclick = c.alClic; UI.lab[c.id] = c.alClic; }
    if (c.tipo === 'toggle') { el = $(`<label class="chk"><input type="checkbox" ${c.valor ? 'checked' : ''}> ${c.etiqueta}</label>`); const i = el.querySelector('input'); i.onchange = () => c.alCambiar(i.checked); UI.lab[c.id] = (v) => { i.checked = v; c.alCambiar(v); }; }
    if (c.tipo === 'select') { el = $(`<div class="ctl"><label>${c.etiqueta}</label><select>${c.opciones.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`); const s = el.querySelector('select'); s.onchange = () => c.alCambiar(s.value); UI.lab[c.id] = (v) => { s.value = v; c.alCambiar(v); }; }
    if (c.tipo === 'fila') { el = $(`<div class="fila"></div>`); c.items.forEach((x) => el.appendChild(UI.control(x))); return el; }
    if (c.tipo === 'grafica') { el = $(`<canvas class="graf" height="180"></canvas>`); UI.lab[c.id] = el; }
    if (c.tipo === 'nota') el = $(`<small class="nota">${c.texto}</small>`);
    return el;
  };
  UI.laboratorio = (controles) => { controles.forEach((c) => labC.appendChild(UI.control(c))); };

  // ---------- paleta de construcción
  const paleta = $(`<div class="paleta" hidden><h4>Construir · arrastra con las flechas · G mover · R rotar · Supr borrar</h4><div class="items"></div></div>`); raiz.appendChild(paleta);
  if (op.catalogo) op.catalogo.forEach((it) => { const b = $(`<button><i>${it.icono ?? '▣'}</i>${it.nombre}</button>`); b.onclick = () => { M.agregar(it); UI.toast(`Agregado: ${it.nombre} · muévelo con las flechas del gizmo`); }; paleta.querySelector('.items').appendChild(b); });

  // ---------- HUD
  const hud = $(`<div class="hud"></div>`); raiz.appendChild(hud); const hudEl = {};
  UI.hud = (items) => items.forEach(([k, t, u]) => { const d = $(`<div><small>${t}</small><span>—<i>${u ?? ''}</i></span></div>`); hud.appendChild(d); hudEl[k] = d.querySelector('span'); hudEl[k].u = u ?? ''; });
  UI.set = (k, v) => { const e = hudEl[k]; if (e) e.innerHTML = `${v}<i>${e.u}</i>`; };

  // ---------- mira (caminar)
  const mira = $(`<div class="mira" hidden><i></i><div>${op.ayudaCaminar ?? 'WASD caminar · Shift correr · Espacio saltar · <b>E</b> agarrar · <b>clic/Q</b> lanzar · Esc soltar el ratón'}</div></div>`); raiz.appendChild(mira);
  // ---------- toast
  const toast = $(`<div class="toast"></div>`); raiz.appendChild(toast); let tt;
  UI.toast = (t) => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2600); };
  // ---------- ayuda
  const ayuda = $(`<div class="modal" hidden><div class="caja"><h3>Cómo usar</h3><div class="cols">
    <div><b>Modos</b><p>1 Explorar · 2 Caminar · 3 Construir · 4 Simular</p><b>Explorar</b><p>Arrastrar: girar · Rueda: zoom · Clic derecho: desplazar · Clic: seleccionar · Doble clic: acercarse · F: encuadrar</p><b>Caminar</b><p>WASD · Shift correr · Espacio saltar · E agarrar/soltar · Q o clic: lanzar</p></div>
    <div><b>Construir</b><p>Clic en una pieza → flechas para mover (G) o anillos para rotar (R) · Supr borrar · Ctrl+D duplicar · Ctrl+Z deshacer · paleta abajo para agregar</p><b>Simular</b><p>Activa la física: clic en una pieza para empujarla · usa el laboratorio de la derecha</p><b>Copiloto</b><p>Escribe o pulsa 🎙 y habla. ✋ activa el control con la mano por cámara. Di «ayuda» para ver sus órdenes.</p></div></div><button class="btn pri">Entendido</button></div></div>`);
  raiz.appendChild(ayuda); ayuda.querySelector('button').onclick = () => ayuda.hidden = true; UI.ayuda = () => ayuda.hidden = !ayuda.hidden;

  // ---------- intro
  const intro = $(`<div class="intro"><div class="c"><div class="k">${op.kicker ?? ''}</div><h1>${op.tituloIntro ?? op.titulo}</h1><div class="s">${op.subIntro ?? ''}</div><div class="coord">${op.coord ?? ''}</div>
    <div class="carga"><span>Preparando escena…</span><div class="b"><i></i></div></div>
    <div class="ir" hidden><button class="btn pri" data-m="explorar">Explorar</button><button class="btn" data-m="caminar">Caminar dentro</button><button class="btn" data-m="construir">Construir</button></div>
    <div class="nota">♪ Mejor con sonido · 🎙 micrófono y ✋ cámara opcionales para hablar y gesticular con la IA</div></div></div>`);
  raiz.appendChild(intro);
  UI.cargando = (p, t) => { intro.querySelector('.b i').style.width = (p * 100).toFixed(0) + '%'; if (t) intro.querySelector('.carga span').textContent = t; if (p >= 1) { intro.querySelector('.carga').hidden = true; intro.querySelector('.ir').hidden = false; } };
  intro.querySelectorAll('.ir button').forEach((b) => b.onclick = () => { intro.classList.add('fuera'); setTimeout(() => intro.remove(), 700); M.audio?.iniciar(); M.setModo(b.dataset.m); op.alEntrar?.(b.dataset.m); });
  UI.quitarIntro = () => intro.remove();
  if (location.search.includes('directo')) intro.remove();

  UI.frame = () => {};
  UI.raiz = raiz;
  return UI;
}
