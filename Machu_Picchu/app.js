// =====================================================================
// RETO 14 · MACHU PICCHU · Orquestador modular ES (escena / sim / IA / UI)
// 1 unidad = 1 m · y = 0 ≈ 2 430 m s. n. m. · reconstrucción esquemática (no topográfica)
// =====================================================================
import { crearMotor, V } from '../motor/motor.js';
import { H, construirEscena } from './escena.js';
import { iniciarSimulacion } from './simulacion.js';
import { iniciarUI } from './interfaz.js';
import { conocimiento, registrarIA } from './copiloto.js';

const app = await crearMotor({
    id: 'Machu_Picchu', titulo: 'Machu Picchu', sub: 'Reto 14 · Google Arts & Culture · ingeniería inca', acento: '#c9792b',
    kicker: 'RETO 14 · INCAS · INGENIERÍA SÍSMICA', tituloIntro: 'Machu Picchu', subIntro: 'camina, desarma y sacude la ciudadela', coord: '13,16° S · 72,55° O · 2 430 M S. N. M.',
    camara: { pos: new Array(235, 120, 260), target: new Array(0, -5, 10) }, hora: 9.5, exposicion: 0.5, sombra: 190, sombraCentro: V(0, 0, 20), lejos: 9000,
    niebla: { color: 0xb9c6cf, cerca: 900, lejos: 5200 }, inicioCaminar: new Array(6, 0, 30), alturaTerreno: (x, z) => H(x, z), escalon: 0.9, velCaminar: 4.5,
    tituloLab: 'Laboratorio de Machu Picchu', rangoCorte: 160, ejemploIA: 'llévame al Intihuatana',
    sugerencias: [
        'llévame al Chasqui',
        'llévame a la Conquista Española',
        'tour llévame a las cabezas clavas',
        'guerra de indios',
        'llévame al Templo del Cóndor',
        'desarma el Templo del Cóndor',
        'llévame a la Casa del Inca',
        'desarma la Casa del Inca',
        'llévame a la Plaza Sagrada',
        'desarma la Plaza Sagrada',
        'sismo de 0.7 g',
        'tiembla la tierra',
        'detén el temblor',
        'llévame a las fuentes de agua',
        'llévame a la cantera inca',
        'llévame a la Roca Sagrada',
        'solsticio de junio',
        'llévame por el Camino Inca',
        'construye un andén',
        '¿cuántas piedras moví?',
        'modo arqueólogo'
    ],
    saludoIA: 'Bienvenido a Machu Picchu. Explora los recintos desarmables, prueba los 3 muros sísmicos, visita las fuentes litúrgicas, la cantera de yanaconas, la ofrenda en la Roca Sagrada o la escaramuza en la plaza.',
    audio: { viento: 420, volViento: 0.4 },
    conocimiento,
    catalogo: [],
});

const escena = await construirEscena(app);
const sim = iniciarSimulacion(app, escena);
iniciarUI(app, escena, sim);
registrarIA(app, escena, sim);

app.ui.cargando(1);
window.app = app;
window.__listo = true;
