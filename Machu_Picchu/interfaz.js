// =====================================================================
// MÓDULO UI · HUD, Laboratorio sísmico, gráfica Canvas y catálogo
// =====================================================================
import { THREE } from '../motor/motor.js';

export const fmtHora = (h) => Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');

export function iniciarUI(app, escena, sim) {
    const { scene } = app;
    const { techos, nubes, llamas, llama, piedraGeo, uvMundo, M, solsticio, reiniciarArqueologo, setModoRitualSol } = escena;
    const { sismo, muros, activarTemblorTierra, levantarMuros } = sim;

    app.ui.hud([
        ['alt', 'Altitud', 'm s. n. m.'],
        ['hora', 'Hora', ''],
        ['mov', 'Piedras movidas', ''],
        ['cai', 'Caídos Alm / Pir / Ado', '']
    ]);

    let cv;
    function dibujarCurva() {
        if (!cv) return;
        const g = cv.getContext('2d'), W = cv.width = cv.clientWidth * 2, Hh = cv.height = 200;
        g.clearRect(0, 0, W, Hh);
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(34, 14); g.lineTo(34, Hh - 26); g.lineTo(W - 10, Hh - 26); g.stroke();
        g.font = '17px Inter'; g.fillStyle = '#b9b4aa';
        g.fillText('caídos', 40, 24); g.fillText('PGA (g)', W - 72, Hh - 6);
        g.fillStyle = '#e0a458'; g.fillText('■ Almohadillado', 120, 24);
        g.fillStyle = '#7fb2ff'; g.fillText('■ Pirca', 265, 24);
        g.fillStyle = '#ff6b6b'; g.fillText('■ Adobe', 345, 24);
        if (sismo.historialPGA.length === 0) return;

        const X = (pga) => 34 + (pga / 1.4) * (W - 50);
        const Y = (n, tot) => Hh - 26 - (n / Math.max(1, tot)) * (Hh - 48);
        [['ca', '#e0a458', muros.almohadillado.length], ['cp', '#7fb2ff', muros.pirca.length], ['cad', '#ff6b6b', muros.adobe.length]].forEach(([key, col, tot]) => {
            g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3; g.beginPath();
            sismo.historialPGA.forEach((pt, i) => {
                const px = X(pt.pga), py = Y(pt[key], tot);
                i ? g.lineTo(px, py) : g.moveTo(px, py);
            });
            g.stroke();
            sismo.historialPGA.forEach((pt) => { g.beginPath(); g.arc(X(pt.pga), Y(pt[key], tot), 5, 0, 6.28); g.fill(); });
        });
    }

    function actualizarCalcSismo() {
        const w = 2 * Math.PI * sismo.f;
        const A_cm = ((sismo.pga * 9.81) / (w * w)) * 100;
        const nota = [...document.querySelectorAll('.lab .nota')].find((el) => el.textContent.includes('Fórmula:'));
        if (nota) {
            nota.textContent = 'Fórmula: A = (PGA · g) / (2πf)² | Verificado: 0.60g, 2.2Hz → A = 3.08 cm | Actual: A = ' + A_cm.toFixed(2) + ' cm (ω = ' + w.toFixed(2) + ' rad/s)';
        }
    }

    app.ui.laboratorio([
        { tipo: 'slider', id: 'hora', etiqueta: 'Hora del sol', min: 5.5, max: 18.8, paso: 0.05, valor: 9.5, fmt: fmtHora, alCambiar: (v) => { setModoRitualSol(false); app.setHora(v); } },
        { tipo: 'fila', items: [{ tipo: 'boton', id: 'sol', etiqueta: '☀ Solsticio (Ritual)', alClic: () => solsticio() }, { tipo: 'boton', id: 'gu', etiqueta: '⌂ Vista clásica', alClic: () => app.ia.enviar('llévame a la casa del guardián') }] },
        { tipo: 'nota', texto: 'M1 · Recintos desarmables nuevos' },
        {
            tipo: 'fila', items: [
                { tipo: 'boton', id: 'm1_condor', etiqueta: '🦅 Cóndor', alClic: () => app.ia.enviar('desarma el Templo del Cóndor') },
                { tipo: 'boton', id: 'm1_inca', etiqueta: '🏛 Casa Inca', alClic: () => app.ia.enviar('desarma la Casa del Inca') },
                { tipo: 'boton', id: 'm1_sagrada', etiqueta: '🧱 P. Sagrada', alClic: () => app.ia.enviar('desarma la Plaza Sagrada') }
            ]
        },
        { tipo: 'nota', texto: 'M2 · Taller sísmico: Almohadillado vs Pirca vs Adobe' },
        { tipo: 'nota', texto: 'Fórmula: A = (PGA · g) / (2πf)² | Verificado: 0.60g, 2.2Hz → A = 3.08 cm | Actual: A = 3.08 cm (ω = 13.82 rad/s)' },
        { tipo: 'fila', items: [{ tipo: 'boton', id: 'temblarOn', etiqueta: '🌍 Temblar tierra', pri: true, alClic: () => activarTemblorTierra(true) }, { tipo: 'boton', id: 'temblarOff', etiqueta: '⏹ Parar temblor', alClic: () => activarTemblorTierra(false) }] },
        { tipo: 'slider', id: 'pga', etiqueta: 'Aceleración máxima (PGA)', min: 0.1, max: 1.4, paso: 0.05, valor: 0.6, fmt: (v) => v.toFixed(2) + ' g', alCambiar: (v) => { sismo.pga = v; actualizarCalcSismo(); } },
        { tipo: 'slider', id: 'f', etiqueta: 'Frecuencia', min: 0.8, max: 5, paso: 0.1, valor: 2.2, fmt: (v) => v.toFixed(1) + ' Hz', alCambiar: (v) => { sismo.f = v; actualizarCalcSismo(); } },
        { tipo: 'fila', items: [{ tipo: 'boton', id: 'sismo', etiqueta: '▶ Ensayo PGA', pri: true, alClic: () => { app.ia.enviar('sismo de ' + sismo.pga.toFixed(2) + ' g'); } }, { tipo: 'boton', id: 'rearmar', etiqueta: '↺ Rearmar 3 muros', alClic: () => { levantarMuros(); app.ui.toast('3 muros reconstruidos'); } }] },
        { tipo: 'grafica', id: 'curva' },
        { tipo: 'nota', texto: 'Vida Inca y M3 · Escenas históricas' },
        {
            tipo: 'fila', items: [
                { tipo: 'boton', id: 'vida_clavas', etiqueta: '🗿 C. Clavas', alClic: () => app.ia.enviar('llévame a las cabezas clavas') },
                { tipo: 'boton', id: 'vida_quipu', etiqueta: '🧶 Quipu', alClic: () => app.ia.enviar('llévame al Quipucamayoc') },
                { tipo: 'boton', id: 'vida_aqlla', etiqueta: '🏺 Chicha', alClic: () => app.ia.enviar('llévame al Aqllawasi') }
            ]
        },
        {
            tipo: 'fila', items: [
                { tipo: 'boton', id: 'vida_espanoles', etiqueta: '🛡️ Incas vs Españoles', pri: true, alClic: () => app.ia.enviar('llévame a la Conquista Española') },
                { tipo: 'boton', id: 'vida_chasqui', etiqueta: '🏃 Chasqui', alClic: () => app.ia.enviar('llévame al Chasqui') },
                { tipo: 'boton', id: 'btn_gsap', etiqueta: '🎬 Tour GSAP', pri: true, alClic: () => app.ia.enviar('tour') }
            ]
        },
        {
            tipo: 'fila', items: [
                { tipo: 'boton', id: 'vida_fuentes', etiqueta: '💧 Fuentes', alClic: () => app.ia.enviar('llévame a las fuentes de agua') },
                { tipo: 'boton', id: 'vida_cantera', etiqueta: '⛏ Cantera', alClic: () => app.ia.enviar('llévame a la cantera inca') },
                { tipo: 'boton', id: 'vida_guerra', etiqueta: '⚔ Escaramuza', alClic: () => app.ia.enviar('guerra de indios') }
            ]
        },

        { tipo: 'nota', texto: 'Élite · Modo Arqueólogo (Restauración)' },
        {
            tipo: 'fila', items: [
                { tipo: 'boton', id: 'elite_ir', etiqueta: '🏺 Arqueólogo', pri: true, alClic: () => app.ia.enviar('modo arqueólogo') },
                { tipo: 'boton', id: 'elite_auto', etiqueta: '✨ Autoconstruir', alClic: () => app.ia.enviar('reconstruye el muro automáticamente') },
                { tipo: 'boton', id: 'elite_reset', etiqueta: '↺ Derrumbar', alClic: () => reiniciarArqueologo() }
            ]
        },
        { tipo: 'toggle', id: 'techos', etiqueta: 'Techos de ichu', valor: true, alCambiar: (v) => techos.forEach((t) => t.visible = v) },
        { tipo: 'toggle', id: 'nubes', etiqueta: 'Nubes', valor: true, alCambiar: (v) => nubes.visible = v },
        { tipo: 'nota', texto: 'Modo Caminar (2): WASD y E para agarrar piedras. Modo Construir (3): clic en cualquier muro, techo o bloque para moverlo.' },
    ]);

    cv = app.ui.lab.curva;
    dibujarCurva();

    const estiloPanel = document.createElement('style');
    estiloPanel.textContent = '.lab, .panel, aside { background: rgba(16, 18, 22, 0.92) !important; backdrop-filter: blur(8px); } .lab button { white-space: nowrap; overflow: visible; }';
    document.head.appendChild(estiloPanel);

    app.op.catalogo = [
        { nombre: 'Bloque de granito', icono: '▰', crear: () => new THREE.Mesh(piedraGeo(1.0, 0.7, 0.9), M.silleria), meta: { nombre: 'Bloque de granito', tipo: 'Construido por ti', desc: 'Bloque nuevo. Muévelo con las flechas; con física activa caerá y se apoyará.' }, fisica: { masa: 1670, tam: [1, 0.7, 0.9] } },
        { nombre: 'Piedra pequeña', icono: '◆', crear: () => new THREE.Mesh(piedraGeo(0.5, 0.4, 0.45), M.silleria), meta: { nombre: 'Piedra pequeña', tipo: 'Construido por ti' }, fisica: { masa: 240, tam: [0.5, 0.4, 0.45] } },
        { nombre: 'Dintel', icono: '▬', crear: () => new THREE.Mesh(piedraGeo(1.8, 0.45, 0.9), M.silleria), meta: { nombre: 'Dintel', tipo: 'Construido por ti', desc: 'Piedra larga para cubrir un vano.' }, fisica: { masa: 1930, tam: [1.8, 0.45, 0.9] } },
        { nombre: 'Muro de pirca', icono: '▤', crear: () => new THREE.Mesh(uvMundo(new THREE.BoxGeometry(4, 2.4, 0.6)), M.granito), meta: { nombre: 'Muro de pirca', tipo: 'Construido por ti' } },
        { nombre: 'Techo de ichu', icono: '⌂', crear: () => new THREE.Mesh(uvMundo(new THREE.BoxGeometry(5, 0.3, 3)), M.ichu), meta: { nombre: 'Techo de ichu', tipo: 'Construido por ti' } },
        { nombre: 'Llama', icono: '🦙', crear: () => { const l = llama(0, 0); scene.remove(l); app.piezas.pop(); return l; }, meta: { nombre: 'Llama', tipo: 'Camélido andino' } },
    ];

    const it = app.ui.raiz.querySelector('.paleta .items');
    app.op.catalogo.forEach((c) => {
        const b = document.createElement('button');
        b.innerHTML = '' + c.icono + '' + c.nombre;
        b.onclick = () => {
            const p = app.agregar(c);
            if (c.nombre === 'Llama') llamas.push(p);
            app.ui.toast('Agregado: ' + c.nombre);
        };
        it.appendChild(b);
    });

    sim.setDibujarCurva(dibujarCurva);
}
