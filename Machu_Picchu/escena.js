// =====================================================================
// MÓDULO ESCENA · Relieve, templos, fuentes, personajes 3D y Modo Arqueólogo
// =====================================================================
import { THREE, CANNON, V, texturaPiedra, texturaRuido } from '../motor/motor.js';

// ---------- relieve: cresta, valle del Urubamba, Huayna Picchu y montaña Machu Picchu
let semilla = 7;
export const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const sv = (t) => t * t * (3 - 2 * t);
const ruido = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = sv(x - i), fy = sv(y - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y) => {
    let v = 0, a = 1, f = 1;
    for (let o = 0; o < 5; o++) { v += a * (ruido(x * f, y * f) - 0.5); a *= 0.5; f *= 2.03; }
    return v;
};
const cresta = (z) => 18 * Math.sin(z / 260);

function alturaBase(x, z) {
    const d = Math.abs(x - cresta(z));
    let y = 0;
    const lado = Math.max(0, d - 86);
    y -= Math.min(440, 10 + lado * 0.9 + lado * lado * 0.0009);
    y += 290 * Math.exp(-((Math.hypot(x - 15, z + 430) / 120) ** 1.7));
    y += 640 * Math.exp(-((Math.hypot(x - 70, z - 760) / 300) ** 1.5));
    y -= 38 * Math.exp(-(((z + 230) / 70) ** 2)) * Math.exp(-((d / 60) ** 2));
    const r = Math.hypot(x, z * 0.8);
    y += Math.max(0, r - 1000) * 0.9;
    y += fbm(x / 140, z / 140) * (d > 86 ? Math.min(55, (d - 86) * 0.4) : 3);
    if (d < 86 && Math.abs(z) < 170) y = Math.min(y, -12 - 0.02 * d);
    return y;
}
export const H = (x, z) => alturaBase(x, z);

function pausa() { return new Promise((r) => setTimeout(r, 30)); }

export async function construirEscena(app) {
    const { scene } = app;
    app.ui.cargando(0.1, 'Modelando el relieve…');
    await pausa();

    // ---------- materiales naturales
    const texGranito = texturaPiedra({ base: '#b6b0a4', juntas: '#57524a', n: 30, seed: 3 }); texGranito.repeat.set(0.25, 0.25);
    const texSilleria = texturaPiedra({ base: '#bdb7aa', juntas: '#5e584e', poligonal: false }); texSilleria.repeat.set(0.3, 0.3);
    const texPasto = texturaRuido({ base: '#6b8a3f', var: 40, seed: 5 }); texPasto.repeat.set(0.15, 0.15);
    const texIchu = texturaRuido({ base: '#b08a4b', var: 70, seed: 9, rayas: true }); texIchu.repeat.set(0.5, 0.5);

    const M = {
        granito: new THREE.MeshStandardMaterial({ map: texGranito, color: 0xffffff, roughness: 0.92 }),
        silleria: new THREE.MeshStandardMaterial({ map: texSilleria, color: 0xffffff, roughness: 0.88 }),
        pasto: new THREE.MeshStandardMaterial({ map: texPasto, color: 0xffffff, roughness: 1 }),
        ichu: new THREE.MeshStandardMaterial({ map: texIchu, color: 0xffffff, roughness: 1 }),
        madera: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 }),
        roca: new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.95, flatShading: true }),
        agua: new THREE.MeshStandardMaterial({ color: 0x3da5d9, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
    };

    function uvMundo(geo, esc = 1) {
        const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
        for (let i = 0; i < p.count; i++) {
            const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
            const u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i);
            uv.setXY(i, u * esc, v * esc);
        }
        return geo;
    }

    const caja = (w, h, d, mat, x, y, z, padre = scene) => {
        const m = new THREE.Mesh(uvMundo(new THREE.BoxGeometry(w, h, d)), mat);
        m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m);
        return m;
    };

    // ---------- terreno con colores por pendiente y altura
    {
        const N = 300, L = 3200, g = new THREE.PlaneGeometry(L, L, N, N); g.rotateX(-Math.PI / 2);
        const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
        for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)) - 0.4);
        g.computeVertexNormals(); const n = g.attributes.normal;
        const selva = new THREE.Color(0x2f4a24), pradera = new THREE.Color(0x5d7a38), roca = new THREE.Color(0x7a746a), nieve = new THREE.Color(0xa9a59c);
        for (let i = 0; i < p.count; i++) {
            const y = p.getY(i), pend = 1 - n.getY(i), k = fbm(p.getX(i) / 60, p.getZ(i) / 60);
            c.copy(y > -20 && Math.abs(p.getX(i)) < 140 ? pradera : selva).lerp(roca, THREE.MathUtils.smoothstep(pend, 0.35, 0.6));
            if (y > 420) c.lerp(nieve, 0.5);
            c.offsetHSL(k * 0.04, -0.05, k * 0.14); col.set([c.r, c.g, c.b], 3 * i);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); t.receiveShadow = true; t.userData.noPick = false; scene.add(t); app.terreno = t;
        const rio = new THREE.Mesh(new THREE.PlaneGeometry(L, L), new THREE.MeshStandardMaterial({ color: 0x4d6f63, roughness: 0.25, metalness: 0.1 })); rio.rotation.x = -Math.PI / 2; rio.position.y = -418; scene.add(rio);
    }
       

    // ---------- bosque de nubes en las laderas
    {
        const n = 5200, geo = new THREE.ConeGeometry(1, 1, 6); geo.translate(0, 0.5, 0);
        const bosque = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), n);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
        for (let i = 0; i < n * 3 && k < n; i++) {
            const x = (rnd() - 0.5) * 2600, z = (rnd() - 0.5) * 2600, d = Math.abs(x - cresta(z));
            if (d < 100 && Math.abs(z) < 200) continue;
            const y = H(x, z);
            if (y < -415 || y > 380) continue;
            const s = 6 + rnd() * 9;
            m4.compose(V(x, y - 1, z), q, V(s * 0.6, s * (1.2 + rnd() * 0.8), s * 0.6));
            bosque.setMatrixAt(k, m4);
            bosque.setColorAt(k, c.setHSL(0.25 + rnd() * 0.08, 0.35 + rnd() * 0.2, 0.13 + rnd() * 0.1));
            k++;
        }
        bosque.count = k; bosque.receiveShadow = true; bosque.userData.noPick = true; scene.add(bosque);
    }
    app.ui.cargando(0.3, 'Levantando andenes…');
    await pausa();

    // ---------- plataformas y andenes
    const plataformas = new THREE.Group(); scene.add(plataformas);
    function plataforma(x, z, w, d, y, prof = 6, nombre = 'Plataforma') {
        const g = new THREE.BoxGeometry(w, prof, d); uvMundo(g, 1);
        const m = new THREE.Mesh(g, [M.granito, M.granito, M.pasto, M.granito, M.granito, M.granito]);
        m.position.set(x, y - prof / 2, z); m.castShadow = m.receiveShadow = true; plataformas.add(m); app.suelos.push(m);
        const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, prof / 2, d / 2)) });
        b.position.set(x, y - prof / 2, z); app.mundo.addBody(b);
        return m;
    }
    plataforma(0, 0, 64, 92, -7, 8);
    plataforma(-62, -30, 60, 60, 2, 16);
    plataforma(-62, 40, 60, 80, 0, 14);
    plataforma(58, -40, 52, 70, 1, 14);
    plataforma(58, 33, 52, 76, 3, 16);
    plataforma(0, 78, 150, 40, 6, 20);
    plataforma(0, -76, 92, 60, -2, 12);
    for (let k = 0; k < 4; k++) plataforma(-66, -62, 22 - k * 5, 22 - k * 5, 6 + k * 4.2, 6);

    const andenes = new THREE.Group(); scene.add(andenes);
    for (const s of [-1, 1]) {
        for (let k = 0; k < 16; k++) {
            const x = s * (86 + k * 4.6), y = -2 - k * 3.4, L = 260 - k * 6;
            const g = new THREE.BoxGeometry(4.6, 40, L); uvMundo(g, 1);
            const m = new THREE.Mesh(g, [M.granito, M.granito, M.pasto, M.granito, M.granito, M.granito]);
            m.position.set(x + s * 2.3, y - 20, 20); m.receiveShadow = true; m.castShadow = k < 3; andenes.add(m); app.suelos.push(m);
        }
    }
    for (let k = 0; k < 6; k++) {
        const z = 100 + k * 4.4, y = 7 - k * 3.0;
        const g = new THREE.BoxGeometry(170 + k * 10, 40, 4.4); uvMundo(g, 1);
        const m = new THREE.Mesh(g, [M.granito, M.granito, M.pasto, M.granito, M.granito, M.granito]);
        m.position.set(0, y - 20, z); m.receiveShadow = true; andenes.add(m); app.suelos.push(m);
    }
    app.landmark('Andenes', { pos: new Array(210, 40, 120), target: new Array(110, -30, 40), alias: ['terrazas', 'sector agricola', 'agricola'], desc: 'Terrazas de cultivo con muros de contención y drenaje interno.' });
    app.ui.cargando(0.45, 'Tallando granito…');
    await pausa();

    // ---------- piedra tallada
    function piedraGeo(w, h, d, jit = 0.12) {
        const sh = new THREE.Shape(), q = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [x + (rnd() - 0.5) * jit * w, y + (rnd() - 0.5) * jit * h]);
        sh.moveTo(...q[0]); q.slice(1).forEach((p) => sh.lineTo(...p));
        const g = new THREE.ExtrudeGeometry(sh, { depth: d * 0.86, bevelEnabled: true, bevelThickness: d * 0.07, bevelSize: Math.min(w, h) * 0.07, bevelSegments: 2, curveSegments: 1 });
        g.translate(0, 0, -d * 0.43); g.computeVertexNormals(); uvMundo(g, 0.8);
        return g;
    }

    function piedra(w, h, d, x, y, z, padre, meta = {}, fisica = false, masa) {
        const m = new THREE.Mesh(piedraGeo(w, h, d), M.silleria);
        m.position.set(x, y, z); padre.add(m); m.castShadow = m.receiveShadow = true;
        app.pieza(m, { nombre: 'Bloque de granito', tipo: 'Sillería inca', desc: 'Bloque tallado de ' + w.toFixed(2) + ' × ' + h.toFixed(2) + ' × ' + d.toFixed(2) + ' m, sin mortero.', dato: 'masa ≈ ' + (w * h * d * 2650).toFixed(0) + ' kg · granito 2 650 kg/m³', ...meta });
        if (fisica) app.agregarCuerpo(m, { masa: masa ?? w * h * d * 2650, tam: [w, h, d] });
        return m;
    }
    // ---------- casas desarmables
    const techos = [];
    function casa(x, y, z, w, d, rot = 0, n) {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; scene.add(g);
        const grupo = 'casa ' + n, hm = 2.6, t = 0.6;
        const muro = (nombre, ww, hh, px, pz, ry, puerta = false) => {
            const sh = new THREE.Shape(); sh.moveTo(-ww / 2, 0); sh.lineTo(ww / 2, 0); sh.lineTo(ww / 2, hh); sh.lineTo(-ww / 2, hh); sh.lineTo(-ww / 2, 0);
            if (puerta) { const h = new THREE.Path(); h.moveTo(-0.5, 0.01); h.lineTo(0.5, 0.01); h.lineTo(0.36, 1.85); h.lineTo(-0.36, 1.85); h.lineTo(-0.5, 0.01); sh.holes.push(h); }
            const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); geo.translate(0, 0, -t / 2); uvMundo(geo, 0.8);
            const m = new THREE.Mesh(geo, M.granito); m.position.set(px, 0, pz); m.rotation.y = ry; g.add(m);
            const dir = V(px, 0, pz).normalize();
            app.pieza(m, { nombre, tipo: 'Muro de pirca', grupo, desc: puerta ? 'Muro con puerta trapezoidal: más angosta arriba que abajo.' : 'Muro de piedra asentada con barro (pirca), levemente inclinado hacia adentro.', dato: ww.toFixed(1) + ' m × ' + hh.toFixed(1) + ' m · espesor ' + t + ' m', explota: dir.multiplyScalar(3.5).add(V(0, 0.4, 0)) });
            app.suelos.push(m); return m;
        };
        muro('Muro frontal', w, hm, 0, d / 2, 0, true);
        muro('Muro posterior', w, hm, 0, -d / 2, 0);
        for (const s of [-1, 1]) {
            const sh = new THREE.Shape(); sh.moveTo(-d / 2 - t / 2, 0); sh.lineTo(d / 2 + t / 2, 0); sh.lineTo(d / 2 + t / 2, hm); sh.lineTo(0, hm + d * 0.55); sh.lineTo(-d / 2 - t / 2, hm); sh.lineTo(-d / 2 - t / 2, 0);
            const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); geo.translate(0, 0, -t / 2); uvMundo(geo, 0.8);
            const m = new THREE.Mesh(geo, M.granito); m.position.set(s * w / 2, 0, 0); m.rotation.y = Math.PI / 2; g.add(m);
            app.pieza(m, { nombre: 'Hastial', tipo: 'Muro de cumbrera', grupo, desc: 'Muro lateral en punta que sostiene la cumbrera del techo.', explota: V(s * 4, 0.5, 0) });
            app.suelos.push(m);
        }
        const ang = Math.atan2(d * 0.55, d / 2), lar = Math.hypot(d / 2, d * 0.55) + 0.5;
        for (const s of [-1, 1]) {
            const geo = new THREE.BoxGeometry(w + 1.2, 0.35, lar); uvMundo(geo, 1);
            const m = new THREE.Mesh(geo, M.ichu); m.position.set(0, hm + d * 0.275 + 0.15, s * d / 4); m.rotation.x = s * ang; g.add(m);
            app.pieza(m, { nombre: 'Techo de ichu', tipo: 'Cubierta', grupo, desc: 'Paja andina (ichu) sobre estructura de madera.', explota: V(0, 5, s * 2.5) });
            techos.push(m);
        }
        const viga = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, w + 1.4, 8), M.madera);
        viga.rotation.z = Math.PI / 2; viga.position.y = hm + d * 0.55 + 0.05; g.add(viga);
        app.pieza(viga, { nombre: 'Cumbrera de madera', tipo: 'Estructura', grupo, desc: 'Viga superior donde se apoyan los palos del techo.', explota: V(0, 7, 0) });
        techos.push(viga);
        return g;
    }
    let nc = 1;
    const filas = [[-78, 0, 40, 3, 0], [-48, 0, 54, 3, 0], [44, 1, -60, 3, Math.PI / 2], [72, 1, -60, 3, Math.PI / 2], [44, 3, 14, 2, 0], [74, 3, 54, 2, 0], [-76, 2, -12, 2, Math.PI / 2], [0, 6, 76, 5, 0]];
    for (const [x0, y, z0, n, rot] of filas) {
        for (let k = 0; k < n; k++) {
            const dx = rot ? 0 : k * 12 - (n - 1) * 6, dz = rot ? k * 12 : 0;
            casa(x0 + dx, y, z0 + dz, 7 + rnd() * 2, 4.6 + rnd(), rot, nc++);
        }
    }
    app.landmark('Casa del Guardián', { pos: new Array(30, 28, 120), target: new Array(0, 8, 76), alias: ['guardian', 'mirador', 'vista panoramica'], desc: 'Desde aquí se tiene la vista clásica de la ciudadela con Huayna Picchu al fondo.' });
    app.ui.cargando(0.6, 'Construyendo templos…');
    await pausa();
    // ---------- Intihuatana
    const inti = new THREE.Group(); inti.position.set(-66, 18.6, -62); scene.add(inti);
    {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.6, 7), M.roca); base.position.y = 0.8; inti.add(base);
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.7), M.roca); p.position.y = 2.5; p.rotation.y = 0.6; inti.add(p);
        app.pieza(inti, { nombre: 'Intihuatana', tipo: 'Roca tallada', desc: 'Roca tallada en la cima del sector Hanan, asociada a observaciones del Sol.', dato: 'cota ≈ 2 450 m · granito tallado in situ', movible: false, alias: ['inti huatana', 'reloj solar'] });
    }
    app.landmark('Intihuatana', { pos: new Array(-40, 34, -34), target: new Array(-66, 20, -62), alias: ['inti huatana', 'reloj solar'], desc: 'La roca tallada en la cima del sector sagrado.' });
    // ---------- Templo de las Tres Ventanas
    const tres = new THREE.Group(); tres.position.set(-40, 2, -30); tres.rotation.y = Math.PI / 2; scene.add(tres);
    const piedrasTemplo = [];
    {
        const L = 11, alturaFilas = [0.95, 0.85, 0.8, 0.75, 0.7, 0.65]; let y = 0;
        const vanos = [[-3.3, 1.3], [0, 1.3], [3.3, 1.3]];
        alturaFilas.forEach((h, f) => {
            let x = -L / 2; const enVano = f >= 1 && f <= 3;
            while (x < L / 2 - 0.2) {
                let w = 0.7 + rnd() * 0.9; if (x + w > L / 2) w = L / 2 - x;
                const cx = x + w / 2; const vano = (enVano && vanos.find(([vx, vw]) => Math.abs(cx - vx) < (vw - (f - 1) * 0.12) / 2 + w / 2 - 0.15)) || (f === 4 && vanos.find(([vx]) => Math.abs(cx - vx) < 1.0 + w / 2));
                if (!vano) { const p = piedra(w * 0.98, h * 0.97, 1.05, cx, y + h / 2, 0, tres, { grupo: 'Templo de las Tres Ventanas', nombre: 'Bloque del Templo de las Tres Ventanas', explota: V((cx / L) * 2, f * 0.6 + 0.5, 3 + rnd() * 2) }, true); piedrasTemplo.push(p); }
                x += w;
            }
            y += h;
        });
        vanos.forEach(([vx]) => { const p = piedra(1.98, 0.68, 1.05, vx, 3.35 + 0.35, 0.0, tres, { grupo: 'Templo de las Tres Ventanas', nombre: 'Dintel', desc: 'Bloque horizontal sobre el vano trapezoidal.', explota: V(vx * 0.3, 4, 4) }, true); piedrasTemplo.push(p); });
    }
    app.landmark('Templo de las Tres Ventanas', { pos: new Array(-14, 9, -24), target: new Array(-40, 4, -30), alias: ['tres ventanas', 'plaza sagrada'], desc: 'Tres grandes vanos trapezoidales que miran al este.' });
    // ---------- Templo del Sol (Torreón)
    const torreon = new THREE.Group(); torreon.position.set(60, 3, 30); scene.add(torreon);
    {
        const roca = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 1), M.roca); roca.scale.set(1.2, 0.6, 1); roca.position.y = 0.6; torreon.add(roca);
        const g = new THREE.CylinderGeometry(5, 5.2, 4.2, 48, 1, true, -Math.PI * 0.15, Math.PI * 1.3); uvMundo(g, 0.8);
        const muro = new THREE.Mesh(g, M.silleria.clone()); muro.material.side = THREE.DoubleSide; muro.position.y = 4.1; torreon.add(muro);
        for (const a of [0.25, 0.95]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: 0x1d1b18 })); v.position.set(5 * Math.sin(a), 4.6, 5 * Math.cos(a)); v.rotation.y = a; torreon.add(v); }
        app.pieza(torreon, { nombre: 'Templo del Sol (Torreón)', tipo: 'Templo · muro curvo', desc: 'Muro curvo de sillería fina sobre una roca.', movible: false, alias: ['templo del sol', 'torreon', 'templo sol'] }); app.suelos.push(roca);
    }
    // ---------- SISTEMA HIDRÁULICO INCA: Canal Principal y Fuentes Litúrgicas Escalonadas
    app.landmark('Fuentes de Agua', { pos: new Array(64, 9, 4), target: new Array(58, 4.2, 13), alias: ['fuentes', 'agua', 'canales', 'fuentes liturgicas'], desc: 'Sistema hidráulico inca con canal y cascadas escalonadas frente al Torreón.' });

    const fuentesGroup = new THREE.Group(); fuentesGroup.position.set(58, 3, 16); scene.add(fuentesGroup);
    const chorrosAgua = [];
    const gotasAgua = [];

    caja(0.9, 2.8, 4.0, M.silleria, 0, 1.4, 2.5, fuentesGroup);
    const aguaCanal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 3.8), M.agua);
    aguaCanal.position.set(0, 2.82, 2.4); fuentesGroup.add(aguaCanal);
    chorrosAgua.push(aguaCanal);

    for (let i = 0; i < 6; i++) {
        const hBase = 2.6 - i * 0.45;
        const z = -i * 1.7;
        caja(1.8, hBase, 1.5, M.silleria, 0, hBase / 2, z, fuentesGroup);
        caja(0.2, 0.25, 1.5, M.granito, -0.8, hBase + 0.12, z, fuentesGroup);
        caja(0.2, 0.25, 1.5, M.granito, 0.8, hBase + 0.12, z, fuentesGroup);

        const espejo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.3), M.agua);
        espejo.position.set(0, hBase + 0.14, z); fuentesGroup.add(espejo);

        const cascada = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.14), M.agua);
        cascada.position.set(0, hBase - 0.18, z - 0.82); fuentesGroup.add(cascada);
        chorrosAgua.push(cascada);

        for (let g = 0; g < 3; g++) {
            const gota = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), M.agua);
            gota.position.set((g - 1) * 0.12, hBase - 0.1, z - 0.85);
            fuentesGroup.add(gota);
            gotasAgua.push({ mesh: gota, yTop: hBase + 0.12, yBot: hBase - 0.45, fase: i * 0.4 + g * 0.33 });
        }
    }
    app.pieza(fuentesGroup, { nombre: 'Canal y Fuentes Litúrgicas', tipo: 'Ingeniería hidráulica inca', desc: 'Canal principal y fuentes ceremoniales escalonadas alimentadas por gravedad junto al Templo del Sol.', movible: false });

    // ---------- Templo Principal y Roca Sagrada
    {
        const tp = new THREE.Group(); tp.position.set(-52, 2, -6); scene.add(tp);
        for (const [w, x, z, ry] of [[10, 0, -4, 0], [7, -5, -0.5, Math.PI / 2], [7, 5, -0.5, Math.PI / 2]]) { const m = caja(w, 3.6, 1.2, M.silleria, x, 1.8, z, tp); m.rotation.y = ry; }
        app.pieza(tp, { nombre: 'Templo Principal', tipo: 'Templo de tres muros', desc: 'Recinto de tres muros con grandes bloques.', movible: false, alias: ['templo principal'] });
        app.landmark('Templo Principal', { pos: new Array(-30, 10, 8), target: new Array(-52, 3, -6), alias: ['templo principal'], desc: 'Recinto de tres muros de grandes bloques.' });
        const rs = new THREE.Mesh(new THREE.DodecahedronGeometry(3, 0), M.roca); rs.scale.set(2.4, 1.5, 0.5); rs.position.set(0, 2, -88); scene.add(rs);
        app.pieza(rs, { nombre: 'Roca Sagrada', tipo: 'Roca ceremonial', desc: 'Gran roca plana al norte de la plaza; su silueta replica las montañas del horizonte.', movible: false });
        app.landmark('Roca Sagrada', { pos: new Array(6, 3.5, -77), target: new Array(0, -0.5, -85), alias: ['roca sagrada', 'ofrenda'], desc: 'Altar ceremonial donde los pobladores depositan sus ofrendas frente a la Roca Sagrada.' });
    }
    app.landmark('Plaza Principal', { pos: new Array(30, 14, 52), target: new Array(0, -6, 0), alias: ['plaza', 'plaza central'], desc: 'La gran explanada que separa el sector Hanan (sagrado) del Hurin.' });
    app.landmark('Huayna Picchu', { pos: new Array(60, 90, -120), target: new Array(15, 160, -430), alias: ['huaynapicchu', 'wayna picchu', 'montana joven'], desc: 'La montaña joven al norte.' });
    app.landmark('Río Urubamba', { pos: new Array(330, -250, 140), target: new Array(420, -415, -60), alias: ['rio', 'urubamba', 'vilcanota'], desc: 'El río que rodea la cresta unos 400 m más abajo.' });
    app.landmark('Vista panorámica', { pos: new Array(235, 120, 260), target: new Array(0, -5, 10), alias: ['panoramica', 'vista general', 'inicio'], desc: 'La ciudadela completa.' });
    app.ui.cargando(0.75, 'Montando el taller de sismos…');
    await pausa();

    // ---------- llamas que pastan
    const llamas = [];
    function llama(x, z) {
        const g = new THREE.Group(), lana = new THREE.MeshStandardMaterial({ color: [0xe9e1d2, 0x8a6a4a, 0xf3efe7][llamas.length % 3], roughness: 1 });
        const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.8, 4, 10), lana); cuerpo.rotation.z = Math.PI / 2; cuerpo.position.y = 1.05; g.add(cuerpo);
        const cuello = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.7, 4, 8), lana); cuello.position.set(0.55, 1.6, 0); cuello.rotation.z = -0.25; g.add(cuello);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.2), lana); cab.position.set(0.72, 2.0, 0); g.add(cab);
        for (const o of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), lana); e.position.set(0.62, 2.18, o); g.add(e); }
        for (const [px, pz] of [[0.4, 0.15], [0.4, -0.15], [-0.4, 0.15], [-0.4, -0.15]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 6), lana); l.position.set(px, 0.42, pz); g.add(l); }
        g.position.set(x, -7, z); scene.add(g); app.pieza(g, { nombre: 'Llama', tipo: 'Camélido andino', desc: 'Animal de carga de los Andes; hoy pasta en las terrazas del santuario.', alias: ['llama', 'llamas'] });
        g.userData.dest = V(x, 0, z); llamas.push(g); return g;
    }
    for (let i = 0; i < 5; i++) llama(-20 + rnd() * 40, 10 + rnd() * 30);

    // ---------- M1: 3 RECINTOS DESARMABLES
    const condor = new THREE.Group(); condor.position.set(54, 1, -20); scene.add(condor);
    for (const s of [-1, 1]) {
        const ala = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), M.roca);
        ala.scale.set(0.6, 1.4, 1.8); ala.position.set(s * 3.8, 2.2, 0); ala.rotation.z = -s * 0.3; condor.add(ala);
        app.pieza(ala, { nombre: s < 0 ? 'Ala izquierda (roca)' : 'Ala derecha (roca)', grupo: 'Templo del Cóndor', tipo: 'Formación natural', desc: 'Roca natural aprovechada para simular las alas del cóndor.', explota: V(s * 4, 2, 0) });
    }
    const cabezaCondor = piedra(1.4, 0.5, 1.8, 0, 0.25, 1.5, condor, { nombre: 'Cabeza del Cóndor', grupo: 'Templo del Cóndor', tipo: 'Piedra tallada', desc: 'Bloque tallado en el suelo con collarín que representa la cabeza y cuello.', explota: V(0, 1.5, 3) }, true);
    app.landmark('Templo del Cóndor', { pos: new Array(72, 12, -8), target: new Array(54, 2, -20), alias: ['condor', 'templo condor'], desc: 'Rocas naturales como alas y piedra tallada en el piso como cabeza.' });

    const casaInca = casa(46, 3, 46, 9.5, 5.5, Math.PI / 2, 'del Inca');
    casaInca.children.forEach(m => {
        if (m.userData.pieza) {
            m.userData.pieza.grupo = 'Casa del Inca';
            m.material = m.material === M.granito ? M.silleria : m.material;
        }
    });
    app.landmark('Casa del Inca', { pos: new Array(65, 12, 58), target: new Array(46, 4, 46), alias: ['residencia real', 'palacio'], desc: 'Residencia real con muros de sillería fina y recinto privado.' });

    const plazaSag = new THREE.Group(); plazaSag.position.set(-46, 2, -22); scene.add(plazaSag);
    for (let f = 0; f < 4; f++) {
        for (let c = -3; c <= 3; c++) {
            if (f === 2 && Math.abs(c) % 2 === 1) continue;
            piedra(1.15, 0.65, 0.9, c * 1.2, f * 0.66 + 0.33, 0, plazaSag, { nombre: 'Bloque Plaza Sagrada', grupo: 'Plaza Sagrada', tipo: 'Muro ceremonial', desc: 'Mampostería fina con nichos trapezoidales frente al Templo de las Tres Ventanas.', explota: V(c * 0.6, f * 0.8 + 1, -3) }, true);
        }
    }
    app.landmark('Plaza Sagrada', { pos: new Array(-28, 10, -10), target: new Array(-46, 3, -22), alias: ['sagrada', 'recinto sagrado'], desc: 'Explanada ceremonial rodeada por el Templo Principal y el de las Tres Ventanas.' });

    // ---------- ÉLITE: MODO ARQUEÓLOGO
    const arqueoGroup = new THREE.Group(); arqueoGroup.position.set(-22, -7, 36); scene.add(arqueoGroup);
    caja(6.4, 0.3, 1.4, M.granito, 0, 0.15, 0, arqueoGroup);

    const piezasArqueo = [];
    const posicionesObjetivos = [
        [-1.8, 0.65, 0, 1.6, 0.7, 0.9], [0, 0.65, 0, 1.8, 0.7, 0.9], [1.8, 0.65, 0, 1.6, 0.7, 0.9],
        [-1.3, 1.32, 0, 1.5, 0.64, 0.85], [0.2, 1.32, 0, 1.4, 0.64, 0.85], [1.6, 1.32, 0, 1.3, 0.64, 0.85],
        [-0.9, 1.94, 0, 1.5, 0.6, 0.8], [0.8, 1.94, 0, 1.7, 0.6, 0.8]
    ];

    posicionesObjetivos.forEach(([tx, ty, tz, w, h, d], i) => {
        const guia = new THREE.Mesh(
            new THREE.BoxGeometry(w * 0.96, h * 0.96, d * 0.96),
            new THREE.MeshBasicMaterial({ color: 0xc9792b, wireframe: true, transparent: true, opacity: 0.45 })
        );
        guia.position.set(tx, ty, tz);
        guia.userData.noPick = true;
        arqueoGroup.add(guia);

        const sx = (i % 4 - 1.5) * 1.65 + (rnd() - 0.5) * 0.3;
        const sz = 2.4 + Math.floor(i / 4) * 1.4 + (rnd() - 0.5) * 0.3;
        const p = piedra(w, h, d, sx, h / 2, sz, arqueoGroup, {
            nombre: 'Sillar derrumbado #' + (i + 1),
            grupo: 'Muro Arqueólogo',
            tipo: 'Pieza arqueológica (Modo Construir)',
            desc: 'Selecciona esta piedra en modo Construir (3) y acércala a su silueta naranja en el muro para encajarla.'
        }, false);
        p.rotation.y = (rnd() - 0.5) * 1.4;
        piezasArqueo.push({ mesh: p, guia, target: V(tx, ty, tz), inicio: V(sx, h / 2, sz), rot0: p.rotation.y, encajada: false });
    });

    function reiniciarArqueologo() {
        piezasArqueo.forEach((item) => {
            item.encajada = false;
            item.mesh.position.copy(item.inicio);
            item.mesh.rotation.set(0, item.rot0, 0);
            item.guia.visible = true;
        });
        app.ui.toast('Muro derrumbado reiniciado · Usa Modo Construir (3) para encajar las 8 piedras');
    }
    function reconstruirArqueologoAuto() {
        piezasArqueo.forEach((item, i) => {
            if (item.encajada) return;
            setTimeout(() => {
                const p0 = item.mesh.position.clone();
                const r0 = item.mesh.rotation.y;
                let k = 0;
                const anim = () => {
                    k = Math.min(1, k + 0.04);
                    const ease = k * k * (3 - 2 * k);
                    item.mesh.position.lerpVectors(p0, item.target, ease);
                    item.mesh.rotation.y = r0 * (1 - ease);
                    if (k < 1) requestAnimationFrame(anim);
                };
                anim();
            }, i * 170);
        });
    }
    app.landmark('Modo Arqueólogo', {
        pos: new Array(-16, -2.5, 44),
        target: new Array(-22, -5.8, 36.5),
        alias: ['arqueologo', 'modo arqueologo', 'muro derrumbado', 'reconstruir muro'],
        desc: 'Reconstruye el muro inca encajando cada sillar derrumbado en su silueta guía.'
    });
    // ---------- Recreación 3D: Guerreros Incas, Canteros Yanaconas, Sacerdote y Oferentes
    const guerreros = [];
    const proyectiles = [];
    const chispasCantera = [];
    let modoRitualSol = false;
    function guerreroInca(x, yBase, z, bando, rol) {
        const g = new THREE.Group();
        const colores = { huascar: 0xb8292f, atahualpa: 0x1e4e8c, chasqui: 0xd97724, cantero: 0x5c7a38, sacerdote: 0x7a288a, oferente: 0xc9792b };
        const colorUnku = colores[bando] ?? 0xd97724;
        const matPiel = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.8 });
        const matUnku = new THREE.MeshStandardMaterial({ color: colorUnku, roughness: 0.9 });
        const matOro = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.7 });
        const matBronce = new THREE.MeshStandardMaterial({ color: 0x8c6239, roughness: 0.4, metalness: 0.8 });
        for (const px of [-0.14, 0.14]) {
            const pierna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.75, 8), matPiel);
            pierna.position.set(px, 0.37, 0); g.add(pierna);
        }
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.85, 8), matUnku);
        torso.position.y = 1.1; g.add(torso);
        const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), matPiel);
        cabeza.position.y = 1.72; g.add(cabeza);
        const casco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.12, 12), matOro);
        casco.position.y = 1.82; g.add(casco);
        const brazoDer = new THREE.Group();
        brazoDer.position.set(0.32, 1.4, 0);
        g.add(brazoDer);
        if (rol === 'lanza') {
            const escudo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12), matOro);
            escudo.rotation.z = Math.PI / 2; escudo.position.set(-0.32, 1.15, 0.15); g.add(escudo);
            const lanza = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), M.madera);
            lanza.position.set(0, 0, 0.4); lanza.rotation.x = Math.PI / 2; brazoDer.add(lanza);
        } else if (rol === 'maza') {
            const escudo = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.5), matBronce);
            escudo.position.set(-0.34, 1.15, 0.15); g.add(escudo);
            const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), M.madera);
            mango.position.set(0, 0.35, 0.15); brazoDer.add(mango);
            const estrella = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), matBronce);
            estrella.position.set(0, 0.9, 0.15); brazoDer.add(estrella);
        } else if (rol === 'honda') {
            const honda = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.015, 6, 16), M.ichu);
            honda.rotation.x = Math.PI / 2; honda.position.set(0, 0.55, 0); brazoDer.add(honda);
        } else if (rol === 'chasqui') {
            const pututu = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), matOro);
            pututu.rotation.x = Math.PI / 2; pututu.position.set(0, 0.35, 0.25); brazoDer.add(pututu);
        } else if (rol === 'cantero') {
            const martillo = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x3b3834, roughness: 0.5 }));
            martillo.position.set(0, -0.1, 0.35); brazoDer.add(martillo);
        } else if (rol === 'sacerdote') {
            const kero = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.22, 10), matOro);
            kero.position.set(0, 0.2, 0.25); brazoDer.add(kero);
        } else if (rol === 'oferente') {
            const ofrendaCaja = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.24), matOro);
            ofrendaCaja.position.set(-0.32, -0.1, 0.32); brazoDer.add(ofrendaCaja);
        }
        g.position.set(x, yBase, z);
        g.rotation.y = bando === 'huascar' ? 0 : Math.PI;
        scene.add(g);
        const nombresRol = {
            chasqui: 'Chasqui Mensajero',
            cantero: 'Cantero Yanacona (talla de granito)',
            sacerdote: 'Sacerdote Inca (ofrenda con kero de oro)',
            oferente: 'Poblador Oferente (Roca Sagrada)'
        };
        const descRol = {
            honda: 'Hondero andino usando waraka para lanzar piedras a distancia.',
            maza: 'Infante armado con champi (maza de estrella de bronce).',
            cantero: 'Artesano especialista labrando un bloque de granito con percutor de piedra dura.',
            sacerdote: 'Sacerdote realizando una libación ceremonial de chicha frente a la Roca Sagrada.',
            oferente: 'Poblador depositando sus ofrendas en el altar frente a la Roca Sagrada.'
        };
        app.pieza(g, {
            nombre: nombresRol[rol] ?? (bando === 'huascar' ? 'Guerrero Huáscar (' + rol + ')' : 'Guerrero Atahualpa (' + rol + ')'),
            tipo: 'Escena Histórica Viva',
            desc: descRol[rol] ?? 'Guerrero con lanza larga (tupa yauri) y escudo ceremonial.'
        });
        guerreros.push({ mesh: g, brazo: brazoDer, x0: x, y0: yBase, z0: z, bando, rol, fase: rnd() * 6.28, cd: rnd() * 3 });
        return g;
    }
    const rolesFila = ['lanza', 'maza', 'lanza', 'maza', 'lanza', 'maza'];
    for (let i = 0; i < 6; i++) {
        guerreroInca(-10 + i * 4, -7, -4.5, 'huascar', rolesFila[i]);
        guerreroInca(-10 + i * 4, -7, -1.5, 'atahualpa', rolesFila[5 - i]);
    }
    guerreroInca(-14, -7, -11, 'huascar', 'honda');
    guerreroInca(14, -7, -11, 'huascar', 'honda');
    guerreroInca(-14, -7, 5, 'atahualpa', 'honda');
    guerreroInca(14, -7, 5, 'atahualpa', 'honda');
    guerreroInca(22, -7, -25, 'chasqui', 'chasqui');
    piedra(2.2, 1.1, 1.4, -55, 0.55, 22, scene, { nombre: 'Bloque en talla (Cantera)', tipo: 'Granito en proceso', desc: 'Bloque de granito siendo labrado por yanaconas mediante percusión.' }, false);
    guerreroInca(-55, 0, 20.6, 'cantero', 'cantero');
    guerreroInca(-56.5, 0, 22, 'cantero', 'cantero');
    app.landmark('Cantera Inca', { pos: new Array(-46, 6, 28), target: new Array(-55, 1, 22), alias: ['cantera', 'canteros', 'yanaconas', 'artesanos'], desc: 'Yanaconas tallando bloques de granito con herramientas de piedra dura.' });
    // ---------- OFRENDA CEREMONIAL EN LA ROCA SAGRADA
    const altarRoca = new THREE.Group(); altarRoca.position.set(0, -2, -84.5); scene.add(altarRoca);
    caja(6.4, 0.65, 1.8, M.silleria, 0, 0.325, 0, altarRoca);
    const matOroSol = new THREE.MeshStandardMaterial({ color: 0xf0c419, roughness: 0.25, metalness: 0.85 });
    const matCeramica = new THREE.MeshStandardMaterial({ color: 0x8c4a27, roughness: 0.7 });
    const matCoca = new THREE.MeshStandardMaterial({ color: 0x3b6e22, roughness: 0.9 });
    const matFlor = new THREE.MeshStandardMaterial({ color: 0xff8c00, roughness: 0.8 });
    const matFuego = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const discoSol = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), matOroSol);
    discoSol.rotation.x = Math.PI / 2 - 0.2; discoSol.position.set(-0.3, 1.02, -0.2); altarRoca.add(discoSol);
    const coloresAwayo = [0xc92a2a, 0x1864ab, 0xe67700, 0x2b8a3e, 0x862e9c];
    for (const px of [-2.1, -1.2, 0.6]) {
        for (let capa = 0; capa < 4; capa++) {
            const tela = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.55), new THREE.MeshStandardMaterial({ color: coloresAwayo[(capa + Math.abs(Math.round(px))) % coloresAwayo.length], roughness: 0.9 }));
            tela.position.set(px, 0.69 + capa * 0.08, 0.1); altarRoca.add(tela);
        }
    }
    const coca = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), matCoca);
    coca.rotation.z = Math.PI / 2; coca.position.set(-1.5, 0.72, 0.55); altarRoca.add(coca);
    for (let fl = 0; fl < 10; fl++) {
        const flor = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 0), matFlor);
        flor.position.set(-1.1 + fl * 0.24, 0.68, 0.58 + (fl % 2) * 0.12); altarRoca.add(flor);
    }
    const vasija = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 12), matCeramica);
    vasija.position.set(1.3, 0.86, -0.1); altarRoca.add(vasija);
    const brasero = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.6 }));
    brasero.position.set(2.0, 0.76, 0.05); altarRoca.add(brasero);
    const llamaAltar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 8), matFuego);
    llamaAltar.position.set(2.0, 1.02, 0.05); altarRoca.add(llamaAltar);
    const conopa = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.22), matCeramica);
    conopa.position.set(1.65, 0.77, 0.42); altarRoca.add(conopa);
    app.pieza(altarRoca, { nombre: 'Altar Mayor de Ofrendas (Roca Sagrada)', tipo: 'Ceremonia inca', desc: 'Altar con el disco solar de oro, awayos tejidos, hojas de coca, flores, cerámica, conopa de llama y fuego sagrado.', movible: false });
    guerreroInca(-2.9, -2, -83.2, 'sacerdote', 'sacerdote');
    const posicionesOferentes = [
        [-2.2, -82.6], [-1.3, -82.5], [-0.4, -82.6], [0.5, -82.5], [1.4, -82.6], [2.3, -82.5],
        [-1.8, -80.4], [-0.8, -80.2], [0.2, -80.5], [1.2, -80.3], [2.1, -80.4], [0.0, -78.2]
    ];
    posicionesOferentes.forEach(([ox, oz], idx) => {
        const p = guerreroInca(ox, -2, oz, 'oferente', 'oferente');
        const tonosPueblo = [0xc9792b, 0x9c3d2b, 0x2b6cb0, 0x4a7c59, 0x8c564b, 0xd69e2e];
        p.children[2].material = new THREE.MeshStandardMaterial({ color: tonosPueblo[idx % tonosPueblo.length], roughness: 0.9 });
    });
    // ---------- PABELLÓN DIDÁCTICO: CABEZAS CLAVAS MOVIBLES (Referencia Cultura Chavín)
    const muroClavas = new THREE.Group();
    muroClavas.position.set(-48, 1.1, 16);
    scene.add(muroClavas);
    caja(8.5, 3.4, 1.1, M.silleria, 0, 1.7, 0, muroClavas);

    const matClava = new THREE.MeshStandardMaterial({ color: 0x7d786e, roughness: 0.85, flatShading: true });
    for (let i = 0; i < 4; i++) {
        const clava = new THREE.Group();
        const xPos = -3.0 + i * 2.0;
        const espiga = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.5), matClava);
        espiga.position.z = 0.55;
        const cabeza = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), matClava);
        cabeza.scale.set(0.95, 1.15, 1.05);
        cabeza.position.z = 0.85;
        for (const sx of [-0.14, 0.14]) {
            const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), M.roca);
            ojo.position.set(sx, 0.08, 1.18);
            clava.add(ojo);
        }
        const boca = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), M.roca);
        boca.position.set(0, -0.14, 1.18);
        clava.add(espiga, cabeza, boca);

        clava.position.set(-48 + xPos, 3.3, 16);
        scene.add(clava);

        app.pieza(clava, {
            nombre: `Cabeza Clava #${i + 1}`,
            tipo: 'Escultura Lítica Movible (Chavín)',
            desc: 'Cabeza clava empotrada por espiga. Cambia al modo Construir y pulsa Mover para extraerla del muro.',
            movible: true
        });
    }
    app.pieza(muroClavas, {
        nombre: 'Muro Soporte de Cabezas Clavas',
        tipo: 'Comparativa Arqueológica (Chavín vs Inca)',
        desc: 'Muro de sillería donde se empotran las 4 cabezas clavas (cultura Chavín, 1000 a.C.).',
        movible: false
    });
    app.landmark('Cabezas Clavas', {
        pos: new Array(-48, 4.5, 24),
        target: new Array(-48, 3.0, 16),
        alias: ['cabezas clavas', 'clavas', 'chavin', 'esculturas'],
        desc: 'Pabellón comparativo con cabezas clavas esculpidas en piedra.'
    });

    // ---------- TRADICIONES INCAS: QUIPUCAMAYOC Y AQLLAWASI (CHICHA)
    const quipuGroup = new THREE.Group();
    quipuGroup.position.set(18, -7, 14);
    scene.add(quipuGroup);
    const quipucamayoc = guerreroInca(18, -7, 14, 'sacerdote', 'sacerdote');
    quipucamayoc.children[2].material = new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.85 });
    const cuerdaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), M.ichu);
    cuerdaBase.rotation.z = Math.PI / 2;
    cuerdaBase.position.set(0, 1.35, 0.45);
    quipuGroup.add(cuerdaBase);
    const coloresQuipu = [0xd97724, 0xc92a2a, 0xf2efe9, 0x2b8a3e, 0xd4af37];
    for (let c = 0; c < 9; c++) {
        const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6), new THREE.MeshStandardMaterial({ color: coloresQuipu[c % coloresQuipu.length] }));
        hilo.position.set(-0.28 + c * 0.07, 1.16, 0.45);
        quipuGroup.add(hilo);
    }
    app.landmark('Quipucamayoc', {
        pos: new Array(22, -4, 19),
        target: new Array(18, -5.5, 14),
        alias: ['quipu', 'quipucamayoc', 'contador', 'tradiciones'],
        desc: 'Sabio inca registrando cosechas y tributos mediante nudos en un Quipu.'
    });

    const aqllaGroup = new THREE.Group();
    aqllaGroup.position.set(48, 3, 34);
    scene.add(aqllaGroup);
    for (let a = 0; a < 3; a++) {
        const aribalo = new THREE.Group();
        const cuerpoA = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), matCeramica);
        cuerpoA.scale.set(1, 1.35, 1);
        cuerpoA.position.y = 0.42;
        const cuelloA = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.35, 10), matCeramica);
        cuelloA.position.y = 0.92;
        aribalo.add(cuerpoA, cuelloA);
        aribalo.position.set(-1.0 + a * 1.0, 0, 0);
        aqllaGroup.add(aribalo);
    }
    const aqlla1 = guerreroInca(47.5, 3, 35.2, 'oferente', 'oferente');
    aqlla1.children[2].material = new THREE.MeshStandardMaterial({ color: 0x9c3d2b, roughness: 0.9 });
    app.pieza(aqllaGroup, {
        nombre: 'Aqllawasi · Elaboración de Chicha (Aqha)',
        tipo: 'Tradición Gastronómica y Ritual',
        desc: 'Las Aqllas fermentaban maíz en grandes aríbalos de cerámica para preparar la chicha sagrada.',
        movible: false
    });
    app.landmark('Aqllawasi', {
        pos: new Array(48, 7, 41),
        target: new Array(48, 4, 34),
        alias: ['aqllawasi', 'chicha', 'aribalos', 'aqllas'],
        desc: 'Recinto donde se preparaba la chicha de jora y tejidos finos.'
    });

    // ---------- RECREACIÓN HISTÓRICA: CONQUISTADORES ESPAÑOLES VS INCAS
    const espanoles = [];
    function conquistadorEspanol(x, yBase, z, arma = 'espada') {
        const g = new THREE.Group();
        const matPiel = new THREE.MeshStandardMaterial({ color: 0xe0ac8b, roughness: 0.8 });
        const matAcero = new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.25, metalness: 0.85 });
        const matCapa = new THREE.MeshStandardMaterial({ color: 0x7a1c1c, roughness: 0.9 });
        const matCuero = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.85 });

        for (const px of [-0.14, 0.14]) {
            const pierna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.75, 8), matCuero);
            pierna.position.set(px, 0.37, 0);
            g.add(pierna);
        }
        const coraza = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.85, 8), matAcero);
        coraza.position.y = 1.1;
        g.add(coraza);
        const capa = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.8, 0.05), matCapa);
        capa.position.set(0, 1.1, -0.22);
        capa.rotation.x = 0.15;
        g.add(capa);
        const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), matPiel);
        cabeza.position.y = 1.72;
        g.add(cabeza);
        const copaCasco = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), matAcero);
        copaCasco.position.y = 1.8;
        const alaCasco = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 12), matAcero);
        alaCasco.position.y = 1.76;
        alaCasco.rotation.x = -0.15;
        g.add(copaCasco, alaCasco);

        const brazoDer = new THREE.Group();
        brazoDer.position.set(0.32, 1.4, 0);
        g.add(brazoDer);

        if (arma === 'espada') {
            const rodela = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 14), matAcero);
            rodela.rotation.z = Math.PI / 2;
            rodela.position.set(-0.34, 1.15, 0.15);
            g.add(rodela);
            const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.1), matAcero);
            hoja.position.set(0, -0.1, 0.55);
            const guarda = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), matAcero);
            guarda.position.set(0, -0.1, 0.1);
            brazoDer.add(hoja, guarda);
        } else {
            const canon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 8), matAcero);
            canon.rotation.x = Math.PI / 2;
            canon.position.set(0, -0.05, 0.55);
            const culata = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.5), M.madera);
            culata.position.set(0, -0.1, -0.05);
            brazoDer.add(canon, culata);
        }

        g.position.set(x, yBase, z);
        g.rotation.y = Math.PI;
        scene.add(g);

        app.pieza(g, {
            nombre: arma === 'espada' ? 'Conquistador Español (Espadachín)' : 'Conquistador Español (Arcabucero)',
            tipo: 'Recreación Histórica (1536)',
            desc: arma === 'espada'
                ? 'Soldado español con casco morrión, coraza de acero, rodela y espada.'
                : 'Tirador equipado con arcabuz de mecha, arma de pólvora usada durante la conquista.'
        });

        espanoles.push({ mesh: g, brazo: brazoDer, x0: x, y0: yBase, z0: z, arma, fase: rnd() * 6.28, cd: 1.5 + rnd() * 2.5 });
        return g;
    }

    for (let i = 0; i < 4; i++) {
        conquistadorEspanol(-6 + i * 4, -7, 14, i % 2 === 0 ? 'espada' : 'arcabuz');
        guerreroInca(-6 + i * 4, -7, 10.5, 'huascar', i % 2 === 0 ? 'maza' : 'lanza');
    }

    app.landmark('Conquista Española', {
        pos: new Array(12, -2, 22),
        target: new Array(0, -6, 12),
        alias: ['espanoles', 'españoles', 'conquistadores', 'conquista', 'guerra espanola', 'guerra española', 'arcabuz'],
        desc: 'Recreación del choque entre defensores incas y conquistadores españoles con armaduras y arcabuces.'
    });

    // ---------- CHASQUI CORREDOR
    const chasquiRunner = guerreroInca(-24, -7, -20, 'chasqui', 'chasqui');
    chasquiRunner.children[2].material = new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.85 });
    const pututu = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.5 }));
    pututu.position.set(0.32, 1.45, 0.25);
    pututu.rotation.x = Math.PI / 3;
    chasquiRunner.add(pututu);
    const bolsoChasqui = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.12), new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.9 }));
    bolsoChasqui.position.set(-0.26, 1.05, 0.1);
    chasquiRunner.add(bolsoChasqui);
    app.pieza(chasquiRunner, {
        nombre: 'Chasqui · Mensajero del Inca',
        tipo: 'Sistema de Comunicación del Tahuantinsuyo (Qhapaq Ñan)',
        desc: 'Corredor de élite que recorría el Qhapaq Ñan en relevos llevando mensajes y quipus anunciándose con su pututu.',
        movible: false
    });
    app.landmark('Chasqui', {
        pos: new Array(-16, -2, -10),
        target: new Array(-24, -5.5, -20),
        alias: ['chasqui', 'chasquis', 'mensajero', 'correo inca', 'pututu'],
        desc: 'Mensajero imperial corriendo a toda velocidad por el camino de la ciudadela.'
    });
    // ---------- nubes
    const nubes = new THREE.Group(); scene.add(nubes);
    {
        const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c), mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55, fog: true });
        for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(mat); const a = rnd() * 6.28, r = 420 + rnd() * 900; s.position.set(Math.cos(a) * r, -260 + rnd() * 300, Math.sin(a) * r); s.scale.setScalar(80 + rnd() * 120); s.userData.noPick = true; nubes.add(s); }
    }
    function solsticio() {
        modoRitualSol = true;
        app.setHora(6.35); app.ui.lab.hora(6.35);
        app.volarA(V(72, 9, 46), V(60, 5, 30));
        return 'Amanecer del solsticio de junio (Inti Raymi): los guerreros detienen la escaramuza y saludan al Sol sobre el muro curvo del Torreón.';
    }
    app.ui.cargando(0.92, 'Encendiendo el copiloto…');
    await pausa();
    return {
        guerreros, proyectiles, chispasCantera, espanoles, chasquiRunner, solsticio,

        rnd, M, uvMundo, plataforma, piedraGeo, piedra,
        techos, nubes, chorrosAgua, gotasAgua, llamas, llama,
        piezasArqueo, reiniciarArqueologo, reconstruirArqueologoAuto,
        guerreros, proyectiles, chispasCantera, solsticio,
        getModoRitualSol: () => modoRitualSol,
        setModoRitualSol: (v) => { modoRitualSol = v; }
    };
}
