// =====================================================================
// MÓDULO SIMULACIÓN · Taller sísmico, física de muros y bucle cadaFrame
// =====================================================================
import { THREE, CANNON, V } from '../motor/motor.js';
import { fmtHora } from './interfaz.js';

export function iniciarSimulacion(app, escena) {
    const { scene } = app;
       const {
        rnd, M, uvMundo, piedra,
        chorrosAgua, gotasAgua, llamas,
        guerreros, proyectiles, chispasCantera,
        espanoles, chasquiRunner,
        nubes, piezasArqueo, getModoRitualSol
    } = escena;


    let dibujarCurvaRef = () => { };

    // ---------- M2: TALLER DE SISMOS (3 MUROS: Inca Almohadillado, Pirca y Adobe)
    const taller = new THREE.Group();
    taller.position.set(0, -7, -32);
    scene.add(taller);

    const mesa = new THREE.Mesh(
        uvMundo(new THREE.BoxGeometry(30, 0.6, 7)),
        new THREE.MeshStandardMaterial({ color: 0x7b7f86, roughness: 0.6, metalness: 0.3 })
    );
    mesa.position.y = 0.3;
    taller.add(mesa);
    mesa.receiveShadow = mesa.castShadow = true;

    app.pieza(mesa, {
        nombre: 'Mesa vibratoria',
        tipo: 'Laboratorio sísmico',
        desc: 'Compara 3 sistemas constructivos: Inca almohadillado, Pirca y Adobe.',
        movible: false,
        alias: ['mesa', 'taller', 'taller de sismos']
    });

    const cMesa = app.agregarCuerpo(mesa, { masa: 0, tipo: CANNON.Body.KINEMATIC, tam: [30, 0.6, 7] });
    mesa.userData.cinematicoSync = true;
    cMesa.type = CANNON.Body.KINEMATIC;
    app.suelos.push(mesa);

    const muros = { almohadillado: [], pirca: [], adobe: [] };
    const matAdobe = new THREE.MeshStandardMaterial({ color: 0xb58963, roughness: 0.95 });

    function levantarMuros() {
        for (const k of ['almohadillado', 'pirca', 'adobe']) {
            muros[k].forEach((p) => {
                app.quitarCuerpo(p);
                p.parent.remove(p);
                app.piezas.splice(app.piezas.indexOf(p), 1);
            });
            muros[k] = [];
        }

        let y = 0.6;
        [0.62, 0.56, 0.5, 0.46, 0.42, 0.38].forEach((h, f) => {
            const L = 5.6 - f * 0.18;
            let x = -L / 2 + (f % 2) * 0.3;
            while (x < L / 2 - 0.15) {
                let w = 0.6 + rnd() * 0.45;
                if (x + w > L / 2) w = L / 2 - x;
                if (w < 0.2) break;
                muros.almohadillado.push(
                    piedra(w * 0.985, h * 0.98, 0.95 - f * 0.04, -9 + x + w / 2, y + h / 2, -f * 0.05, taller, {
                        nombre: 'Sillar almohadillado',
                        grupo: 'muro almohadillado',
                        tipo: 'Inca almohadillado'
                    }, true)
                );
                x += w;
            }
            y += h;
        });

        y = 0.6;
        for (let f = 0; f < 6; f++) {
            let x = -2.6;
            while (x < 2.5) {
                let w = 0.45 + rnd() * 0.5;
                if (x + w > 2.6) w = 2.6 - x;
                const m = new THREE.Mesh(uvMundo(new THREE.BoxGeometry(w * 0.94, 0.44, 0.7)), M.granito);
                m.position.set(x + w / 2, y + 0.24, 0);
                taller.add(m);
                app.pieza(m, { nombre: 'Piedra de pirca', grupo: 'muro pirca', tipo: 'Muro de pirca' });
                app.agregarCuerpo(m, { masa: w * 0.45 * 0.7 * 2200, tam: [w * 0.94, 0.44, 0.7] });
                muros.pirca.push(m);
                x += w;
            }
            y += 0.48;
        }

        y = 0.6;
        for (let f = 0; f < 7; f++) {
            for (let c = 0; c < 9; c++) {
                const w = 0.56, h = 0.4;
                const m = new THREE.Mesh(uvMundo(new THREE.BoxGeometry(w * 0.97, h * 0.97, 0.48)), matAdobe);
                m.position.set(9 - 2.52 + c * w + w / 2, y + h / 2, 0);
                taller.add(m);
                app.pieza(m, { nombre: 'Bloque de adobe', grupo: 'muro adobe', tipo: 'Muro de adobe' });
                app.agregarCuerpo(m, { masa: w * h * 0.48 * 1600, tam: [w * 0.97, h * 0.97, 0.48] });
                muros.adobe.push(m);
            }
            y += 0.4;
        }

        [...muros.almohadillado, ...muros.pirca, ...muros.adobe].forEach((p) => p.userData.y0 = p.getWorldPosition(V()).y);
    }
    levantarMuros();

    app.landmark('Taller de sismos', {
        pos: new Array(0, 2, -10),
        target: new Array(0, -5.5, -32),
        alias: ['taller', 'mesa vibratoria', 'ensayo', 'laboratorio'],
        desc: 'Comparativa sísmica: Inca almohadillado vs Pirca vs Adobe.'
    });

    for (let i = 0; i < 14; i++) {
        const p = piedra(
            0.4 + rnd() * 0.5, 0.35 + rnd() * 0.35, 0.4 + rnd() * 0.4,
            -14 + rnd() * 28, -6.2, 18 + rnd() * 14, scene,
            { nombre: 'Piedra suelta', tipo: 'Granito', desc: 'Agárrala en modo Caminar (E) y lánzala (clic o Q).' },
            true
        );
        p.position.y = -7 + 0.4;
        app.sincronizarCuerpo(p);
    }

    // ---------- sismo en el taller + temblor global de tierra
    const sismo = { activo: false, continuo: false, t: 0, pga: 0.6, f: 2.2, dur: 8, historialPGA: [] };

    function lanzarSismo(pga = sismo.pga, f = sismo.f) {
        sismo.pga = pga;
        sismo.f = f;
        sismo.activo = true;
        sismo.t = 0;
        app.setFisica(true);
        [...muros.almohadillado, ...muros.pirca, ...muros.adobe].forEach((p) => p.userData.body?.wakeUp());
        app.audio.retumbo(sismo.dur, Math.min(1.5, pga * 1.5));
        app.ui.toast('Sismo activo: PGA ' + pga.toFixed(2) + ' g · ' + f.toFixed(1) + ' Hz');
    }

    function activarTemblorTierra(estado) {
        sismo.continuo = estado;
        if (estado) {
            app.setFisica(true);
            [...muros.almohadillado, ...muros.pirca, ...muros.adobe].forEach((p) => p.userData.body?.wakeUp());
            app.audio.retumbo(999, 0.9);
            app.ui.toast('¡TERREMOTO ACTIVADO! Los habitantes caen ante la sacudida');
        } else {
            cMesa.velocity.set(0, 0, 0);
            cMesa.position.x = taller.position.x;
            app.ui.toast('Temblor desactivado · Todos vuelven a ponerse de pie');
        }
    }

    const caidos = (lista) => lista.filter((p) => {
        const b = p.userData.body;
        if (!b) return false;
        return b.position.y < p.userData.y0 - 0.25 || Math.abs(b.quaternion.x) + Math.abs(b.quaternion.z) > 0.25;
    }).length;

    app.cadaFrame.push((dt, t) => {
        const hayTemblor = sismo.activo || sismo.continuo;
        if (hayTemblor) {
            sismo.t += dt;
            const w = 2 * Math.PI * sismo.f, A = sismo.pga * 9.81 / (w * w);
            const env = sismo.continuo ? 1 : Math.min(1, sismo.t / 1.2) * Math.min(1, Math.max(0, (sismo.dur - sismo.t) / 1.5));
            const v = A * w * Math.cos(w * sismo.t) * env;
            cMesa.velocity.set(v, 0, 0);
            cMesa.position.x = taller.position.x + A * Math.sin(w * sismo.t) * env;
            app.camera.position.x += (Math.random() - 0.5) * 0.14 * sismo.pga * env;
            app.camera.position.y += (Math.random() - 0.5) * 0.10 * sismo.pga * env;

            if (!sismo.continuo && sismo.t > sismo.dur) {
                sismo.activo = false;
                cMesa.velocity.set(0, 0, 0);
                cMesa.position.x = taller.position.x;
                const ca = caidos(muros.almohadillado), cp = caidos(muros.pirca), cad = caidos(muros.adobe);
                sismo.historialPGA.push({ pga: sismo.pga, ca, cp, cad });
                sismo.historialPGA.sort((a, b) => a.pga - b.pga);
                dibujarCurvaRef();
                app.ia.msg(
                    'ia',
                    'Ensayo PGA ' + sismo.pga.toFixed(2) + ' g → Caídos: Almohadillado ' + ca + '/' + muros.almohadillado.length + ' · Pirca ' + cp + '/' + muros.pirca.length + ' · Adobe ' + cad + '/' + muros.adobe.length + '.',
                    ['grafica.registrar(PGA)', 'fisica.contar(caidos)']
                );
            }
        }

        // Animación del agua en el canal y cascadas de las Fuentes Litúrgicas
        chorrosAgua.forEach((c, idx) => {
            c.scale.x = 0.85 + Math.sin(t * 14 + idx) * 0.18;
        });
        for (const gt of gotasAgua) {
            const ciclo = (t * 1.8 + gt.fase) % 1;
            gt.mesh.position.y = THREE.MathUtils.lerp(gt.yTop, gt.yBot, ciclo * ciclo);
        }

        // Llamas
        for (const l of llamas) {
            if (l === app.seleccion && app.modo === 'construir') continue;
            const d = l.userData.dest;
            if (l.position.distanceTo(V(d.x, l.position.y, d.z)) < 0.5) d.set(-24 + Math.random() * 48, 0, 4 + Math.random() * 40);
            const dir = V(d.x - l.position.x, 0, d.z - l.position.z).normalize();
            l.position.addScaledVector(dir, dt * 0.6);
            l.rotation.y = Math.atan2(-dir.z, dir.x);
            l.position.y = -7 + Math.abs(Math.sin(t * 6 + l.id)) * 0.03;
        }

        // Animación de guerreros, chasqui, canteros, sacerdote y oferentes
        const modoRitualSol = getModoRitualSol();
        for (const g of guerreros) {
            if (hayTemblor) {
                g.mesh.rotation.x = THREE.MathUtils.lerp(g.mesh.rotation.x, (g.bando === 'huascar' ? -1 : 1) * (Math.PI / 2), dt * 5);
                g.mesh.position.y = THREE.MathUtils.lerp(g.mesh.position.y, g.y0 + 0.25, dt * 5);
                g.brazo.rotation.x = 0.4;
                continue;
            }
            g.mesh.rotation.x = THREE.MathUtils.lerp(g.mesh.rotation.x, 0, dt * 4);
            if (Math.abs(g.mesh.rotation.x) > 0.15) continue;

            if (modoRitualSol && g.rol !== 'cantero') {
                g.mesh.rotation.y = THREE.MathUtils.lerp(g.mesh.rotation.y, Math.PI / 2, dt * 3);
                g.brazo.rotation.x = THREE.MathUtils.lerp(g.brazo.rotation.x, -1.1, dt * 3);
                g.mesh.position.y = g.y0;
                continue;
            }

            if (g.rol === 'chasqui') {
                g.mesh.position.z += dt * 5.5;
                g.mesh.rotation.y = 0;
                if (g.mesh.position.z > 35) g.mesh.position.z = -35;
                g.mesh.position.y = g.y0 + Math.abs(Math.sin(t * 14)) * 0.12;
            } else if (g.rol === 'honda') {
                g.brazo.rotation.y += dt * 16;
                g.cd -= dt;
                if (g.cd <= 0) {
                    g.cd = 2.5 + rnd() * 2;
                    const piedraVuelo = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), M.roca);
                    piedraVuelo.position.set(g.x0, g.y0 + 1.8, g.z0);
                    scene.add(piedraVuelo);
                    const dirZ = g.bando === 'huascar' ? 1 : -1;
                    proyectiles.push({ mesh: piedraVuelo, vx: -g.x0 * 0.5, vy: 5.5, vz: dirZ * 11, vida: 1.4 });
                }
            } else if (g.rol === 'cantero') {
                g.mesh.rotation.y = g.x0 === -55 ? 0 : Math.PI / 2;
                const golpe = Math.sin(t * 8 + g.fase);
                g.brazo.rotation.x = -0.6 + golpe * 0.75;
                g.mesh.position.y = g.y0;
                if (golpe > 0.92 && Math.random() < 0.4) {
                    const chispa = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
                    chispa.position.set(-55 + (rnd() - 0.5) * 0.8, g.y0 + 1.15, 21.4 + (rnd() - 0.5) * 0.6);
                    scene.add(chispa);
                    chispasCantera.push({ mesh: chispa, vx: (rnd() - 0.5) * 2, vy: 1.5 + rnd() * 1.5, vz: (rnd() - 0.5) * 2, vida: 0.45 });
                }
            } else if (g.rol === 'sacerdote') {
                g.mesh.rotation.y = Math.PI;
                g.brazo.rotation.x = -0.85 + Math.sin(t * 2.2) * 0.35;
                g.mesh.position.y = g.y0;
            } else if (g.rol === 'oferente') {
                g.mesh.rotation.y = Math.PI;
                const ciclo = Math.sin(t * 1.6 + g.fase);
                const avance = Math.max(0, ciclo);
                g.mesh.position.z = g.z0 - avance * 0.65;
                g.mesh.rotation.x = avance * 0.48;
                g.brazo.rotation.x = -0.4 - avance * 0.75;
                if (g.brazo.children[0]) g.brazo.children[0].visible = ciclo < 0.75;
                g.mesh.position.y = g.y0;
            } else {
                const embate = Math.sin(t * 4.5 + g.fase);
                const dir = g.bando === 'huascar' ? 1 : -1;
                g.mesh.position.z = g.z0 + embate * 0.85 * dir;
                g.brazo.rotation.x = embate * 0.7;
                g.mesh.position.y = g.y0 + Math.abs(Math.cos(t * 9 + g.fase)) * 0.08;
            }
        }
                // Carrera continua del Chasqui llevando mensajes al Inca
        if (chasquiRunner && !hayTemblor) {
            const velChasqui = t * 0.45;
            const rx = Math.cos(velChasqui) * 20;
            const rz = -12 + Math.sin(velChasqui) * 14;
            const nx = Math.cos(velChasqui + 0.05) * 20;
            const nz = -12 + Math.sin(velChasqui + 0.05) * 14;
            chasquiRunner.position.set(rx, -7 + Math.abs(Math.sin(t * 14)) * 0.14, rz);
            chasquiRunner.lookAt(nx, -7, nz);
        }

        // Animación de conquistadores españoles y disparos de arcabuz
        for (const esp of (espanoles || [])) {
            if (hayTemblor) {
                esp.mesh.rotation.x = THREE.MathUtils.lerp(esp.mesh.rotation.x, Math.PI / 2, dt * 5);
                esp.mesh.position.y = THREE.MathUtils.lerp(esp.mesh.position.y, esp.y0 + 0.25, dt * 5);
                continue;
            }
            esp.mesh.rotation.x = THREE.MathUtils.lerp(esp.mesh.rotation.x, 0, dt * 4);
            if (esp.arma === 'espada') {
                const avance = Math.sin(t * 4 + esp.fase);
                esp.mesh.position.z = esp.z0 - avance * 0.7;
                esp.brazo.rotation.x = -0.5 + avance * 0.8;
            } else {
                esp.cd -= dt;
                if (esp.cd <= 0) {
                    esp.cd = 3.0 + rnd() * 2.5;
                    const fogonazo = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
                    fogonazo.position.set(esp.x0 + 0.32, esp.y0 + 1.35, esp.z0 - 1.2);
                    scene.add(fogonazo);
                    chispasCantera.push({ mesh: fogonazo, vx: 0, vy: 0.6, vz: -3, vida: 0.25 });
                    app.audio?.golpe(0.8);
                }
            }
        }

        // Física de piedras de honderos
        for (let i = proyectiles.length - 1; i >= 0; i--) {
            const p = proyectiles[i];
            p.vida -= dt; p.vy -= 9.8 * dt;
            p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
            if (p.vida <= 0 || p.mesh.position.y < -7) { scene.remove(p.mesh); proyectiles.splice(i, 1); }
        }
        // Física de chispas en la cantera
        for (let i = chispasCantera.length - 1; i >= 0; i--) {
            const ch = chispasCantera[i];
            ch.vida -= dt; ch.vy -= 6 * dt;
            ch.mesh.position.x += ch.vx * dt; ch.mesh.position.y += ch.vy * dt; ch.mesh.position.z += ch.vz * dt;
            if (ch.vida <= 0) { scene.remove(ch.mesh); chispasCantera.splice(i, 1); }
        }
        nubes.rotation.y += dt * 0.004;
        const c = app.camera.position;
        app.ui.set('alt', (2430 + (app.modo === 'caminar' ? c.y - app.fp.alto : c.y)).toFixed(0));
        app.ui.set('hora', fmtHora(app.hora));
        app.ui.set('mov', (app.conteo.movidas ?? 0) + (app.conteo.lanzadas ?? 0));
        app.ui.set('cai', caidos(muros.almohadillado) + ' / ' + caidos(muros.pirca) + ' / ' + caidos(muros.adobe));
        // Detección de encaje en Modo Arqueólogo
        let encajadasAhora = 0;
        for (const item of piezasArqueo) {
            if (item.encajada) { encajadasAhora++; continue; }
            const dx = Math.abs(item.mesh.position.x - item.target.x);
            const dy = Math.abs(item.mesh.position.y - item.target.y);
            const dz = Math.abs(item.mesh.position.z - item.target.z);
            if (dx < 0.45 && dy < 0.45 && dz < 1.2) {
                item.encajada = true;
                item.mesh.position.copy(item.target);
                item.mesh.rotation.set(0, 0, 0);
                item.guia.visible = false;
                if (app.seleccion === item.mesh) app.seleccionar(null);
                encajadasAhora++;
                app.ui.toast('¡Sillar encajado! (' + encajadasAhora + '/' + piezasArqueo.length + ')');
                if (encajadasAhora === piezasArqueo.length) {
                    app.ia.msg(
                        'ia',
                        '¡Excelente trabajo de restauración! Has reconstruido el muro inca al 100 % encajando los 8 sillares en su posición original.',
                        ['arqueologia.completado(8/8)']
                    );
                }
            }
        }
    });
        return {
        sismo,
        muros,
        levantarMuros,
        lanzarSismo,
        activarTemblorTierra,
        setDibujarCurva: (fn) => { dibujarCurvaRef = fn; }
    };

}