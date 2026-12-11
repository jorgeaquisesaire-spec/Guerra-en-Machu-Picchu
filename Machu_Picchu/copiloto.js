// =====================================================================
// MÓDULO IA · Conocimiento histórico/técnico y herramientas del copiloto
// =====================================================================
import gsap from 'gsap';

import { V, norm } from '../motor/motor.js';

export const conocimiento = [
    { id: 'origen', t: 'Machu Picchu fue construida en el siglo XV y se atribuye al inca Pachacútec, como residencia y santuario de la élite inca.', f: 'Ministerio de Cultura del Perú', k: 'quien construyo cuando historia pachacutec siglo origen' },
    { id: 'altitud', t: 'La ciudadela está a unos 2 430 m s. n. m., sobre una cresta entre las montañas Machu Picchu y Huayna Picchu, encima del cañón del río Urubamba.', f: 'UNESCO', k: 'altura altitud metros donde ubicacion' },
    { id: 'unesco', t: 'Fue inscrita como Patrimonio Mundial por la UNESCO en 1983 (Santuario Histórico de Machu Picchu).', f: 'UNESCO', k: 'patrimonio humanidad unesco 1983' },
    { id: 'bingham', t: 'Hiram Bingham la dio a conocer internacionalmente en 1911, guiado por campesinos de la zona que ya conocían el lugar.', f: 'Ministerio de Cultura del Perú', k: 'descubrio descubrimiento bingham 1911' },
    { id: 'sectores', t: 'La ciudadela se divide en un sector agrícola, con andenes, y un sector urbano con templos, plazas y viviendas.', f: 'Ministerio de Cultura del Perú', k: 'sectores partes division urbano agricola' },
    { id: 'andenes', t: 'Los andenes son terrazas con muros de contención. Por dentro tienen capas de piedra, grava y tierra que drenan el agua de lluvia y evitan la erosión de la ladera.', f: 'base del curso', k: 'andenes terrazas agricultura drenaje lluvia erosion cultivo' },
    { id: 'trapecio', t: 'Las puertas, ventanas y nichos son trapezoidales: al estrecharse hacia arriba el dintel salva una luz menor y el vano resiste mejor las sacudidas.', f: 'base del curso', k: 'puertas ventanas trapezoidal trapecio vanos forma nichos' },
    { id: 'antisismico', t: 'Los muros finos se hicieron sin mortero, con bloques de granito tallados que encajan entre sí y muros levemente inclinados hacia adentro. Esa combinación ayuda a que la mampostería se reacomode durante un sismo.', f: 'base del curso', k: 'sismo terremoto antisismico mortero encaje muros resisten caen inclinados' },
    { id: 'intihuatana', t: 'El Intihuatana es una roca tallada en la parte alta del sector Hanan, asociada a observaciones del Sol y del calendario.', f: 'Ministerio de Cultura del Perú', k: 'intihuatana reloj solar piedra' },
    { id: 'torreon', t: 'El Templo del Sol, o Torreón, tiene un muro curvo de sillería fina. Según interpretaciones arqueoastronómicas, una de sus ventanas se alinea con el amanecer del solsticio de junio.', f: 'base del curso', k: 'templo sol torreon curvo solsticio ventana' },
    { id: 'tresventanas', t: 'El Templo de las Tres Ventanas está junto a la Plaza Sagrada; sus tres grandes vanos trapezoidales miran al este.', f: 'Ministerio de Cultura del Perú', k: 'tres ventanas templo plaza sagrada' },
    { id: 'granito', t: 'La piedra es granito de la propia montaña; se extraía de canteras dentro del sitio y se labraba con herramientas de piedra más dura y bronce.', f: 'base del curso', k: 'piedra granito cantera material herramientas tallaban yanaconas' },
    { id: 'ichu', t: 'Los techos eran de ichu, una paja andina, sobre una estructura de madera amarrada a salientes de piedra en los muros de los hastiales.', f: 'base del curso', k: 'techo ichu paja tejado' },
    { id: 'llama', t: 'Las llamas fueron el animal de carga de los Andes y hoy pastan en las terrazas del santuario.', f: 'base del curso', k: 'llama llamas animal' },
    { id: 'modelo', t: 'Esta escena es una reconstrucción esquemática para aprender: las posiciones de los edificios y el relieve son aproximados, no un levantamiento topográfico.', f: 'nota del equipo', k: 'exacto real precision modelo escala verdadero' },
    { id: 'guerra_civil', t: 'Durante la guerra civil incaica entre Huáscar y Atahualpa (1529-1532) y la posterior conquista española, Machu Picchu no sufrió grandes batallas ni fue destruida, pero quedó abandonada gradualmente al perder su vínculo administrativo con el Cusco.', f: 'Ministerio de Cultura del Perú', k: 'guerra civil huascar atahualpa conquista espanola abandono batallas destruida indios incas' },
    { id: 'fuentes_liticas', t: 'El sistema hidráulico cuenta con un canal principal de 749 metros y 16 fuentes litúrgicas escalonadas que distribuían agua limpia por gravedad sin desbordarse.', f: 'Kenneth Wright / ASCE', k: 'agua canales fuentes hidraulica liturgia gravedad' },
    { id: 'templo_condor', t: 'El Templo del Cóndor aprovecha formaciones rocosas naturales que simulan las alas extendidas del ave y una piedra tallada en el suelo que representa su cabeza y cuello.', f: 'SERNANP / Ministerio de Cultura', k: 'templo condor ave roca alas' },
    { id: 'camino_inca', t: 'El Qhapaq Ñan o Camino Inca conectaba Cusco con Machu Picchu a través de calzadas empedradas, escalinatas y túneles excavados en la roca hasta llegar al Intipunku (Puerta del Sol).', f: 'UNESCO · Qhapaq Ñan', k: 'camino inca qhapaq nan intipunku puerta sol sendero' },
    { id: 'poblacion', t: 'Se estima que en su apogeo vivieron entre 300 y 1 000 personas de forma permanente, incluyendo especialistas (yanaconas), sacerdotes y artesanos.', f: 'Richard Burger / Yale University', k: 'poblacion cuantos vivian habitantes personas yanaconas' },
    { id: 'espejos_agua', t: 'En el sector de los Espejos de Agua (Aklawasi) existen dos morteros circulares tallados en la roca que, llenos de agua, servían para observar reflejos astronómicos sin mirar directamente al Sol.', f: 'Ministerio de Cultura del Perú', k: 'espejos agua morteros astronomia reflejos' },
    { id: 'precipitacion', t: 'Machu Picchu recibe casi 2 000 mm de lluvia al año; por ello los incas diseñaron un drenaje subterráneo bajo la Plaza Principal con capas de grava y roca triturada.', f: 'Kenneth Wright / ASCE', k: 'lluvia clima precipitacion drenaje plaza inundacion' },
    { id: 'flora_fauna', t: 'El Santuario Histórico alberga más de 400 especies de orquídeas y fauna protegida como el oso de anteojos (ukuku) y el gallito de las rocas.', f: 'SERNANP Perú', k: 'flora fauna orquideas oso anteojos gallito rocas biodiversidad' },
    { id: 'maravilla', t: 'El 7 de julio de 2007, Machu Picchu fue elegida como una de las Nuevas Siete Maravillas del Mundo Moderno tras una votación global.', f: 'New7Wonders / MINCETUR', k: 'maravilla mundo moderno 2007 siete' },
    { id: 'silleria_almohadillada', t: 'En la sillería almohadillada, las caras visibles de cada bloque están ligeramente abombadas y los bordes biselados, lo que absorbe energía sísmica por fricción.', f: 'UNI · Ingeniería Sísmica', k: 'almohadillada silleria biselados friccion energia sismo' },
    { id: 'cabezas_clavas', t: 'Las cabezas clavas son esculturas líticas propias de la cultura Chavín (1000 a.C., Áncash), anteriores a los incas. En esta escena se incluyen en un muro didáctico para comparar su tallado con la sillería inca.', f: 'Museo Larco / Ministerio de Cultura', k: 'cabezas clavas chavin esculturas muro' },
    { id: 'quipu', t: 'El Quipu era un sistema mnemotécnico y contable hecho de cuerdas de algodón o fibra de camélido con nudos de distintos tipos y colores, administrado por los Quipucamayocs.', f: 'UNESCO · Patrimonio Documental', k: 'quipu quipucamayoc nudos contabilidad escritura' },
    { id: 'chicha_aqlla', t: 'La chicha de jora (Aqha) era la bebida ceremonial indispensable en los rituales incas, elaborada por las Aqllas en cántaros de base cónica llamados aríbalos.', f: 'Ministerio de Cultura del Perú', k: 'chicha aqha aqllawasi aribalo bebida ritual' },
    { id: 'pago_tierra', t: 'El Haywarisqa o Pago a la Tierra (Pachamama) consistía en ofrendar hojas de coca (kintu), chicha, maíz y sebo de llama en altares ceremoniales para agradecer las cosechas.', f: 'Ministerio de Cultura del Perú', k: 'pago tierra pachamama haywarisqa coca ofrenda tradicion' },
    { id: 'resistencia_inca', t: 'Entre 1536 y 1572, los incas de Vilcabamba resistieron militarmente a los conquistadores españoles. Históricamente los españoles nunca hallaron Machu Picchu, por lo que esta escena es una recreación educativa.', f: 'Ministerio de Cultura del Perú', k: 'espanoles conquista resistencia manco inca vilcabamba arcabuz armadura' },
    { id: 'chasquis_inca', t: 'Los Chasquis eran los corredores oficiales del Imperio Inca que operaban en postas a lo largo del Qhapaq Ñan, recorriendo hasta 240 km por día para llevar noticias y quipus al Sapa Inca.', f: 'UNESCO · Qhapaq Ñan', k: 'chasqui chasquis mensajero correo qhapaq nan pututu' },

];

export function registrarIA(app, escena, sim) {
    const { ia } = app;
    const { llamas, plataforma, solsticio, reconstruirArqueologoAuto, setModoRitualSol } = escena;
    const { sismo, lanzarSismo, activarTemblorTierra, levantarMuros } = sim;

    ia.herramienta({
        id: 'sismo', claves: ['sismo', 'terremoto', 'temblor', 'sacude', 'tiembla', 'deten', 'para el temblor'], peso: 1.4, ayuda: 'activar o detener sismos en el taller',
        run: (x) => {
            if (/(deten|para|desactiva|apaga)/.test(x)) {
                activarTemblorTierra(false);
                return { texto: 'He detenido el temblor de tierra. Los guerreros y pobladores vuelven a ponerse en pie.', traza: ['sismo.detener()', 'pobladores.levantar()'] };
            }
            if (/(tiembla|continuo|activa temblor)/.test(x)) {
                activarTemblorTierra(true);
                return { texto: '¡Terremoto activado! Los habitantes caen ante la sacudida. Usa «Parar temblor» para detenerlo.', traza: ['sismo.continuo = true', 'pobladores.caer()'] };
            }
            let pga = ia.numero(x, sismo.pga); if (pga > 3) pga = pga / 10;
            const f = /(\d+(?:[.,]\d+)?) ?hz/.exec(x) ? parseFloat(/(\d+(?:[.,]\d+)?) ?hz/.exec(x)[1].replace(',', '.')) : sismo.f;
            app.ui.lab.pga(pga); app.volarA(V(0, 2, -10), V(0, -5.5, -32)); setTimeout(() => lanzarSismo(pga, f), 1300);
            return { texto: 'Ensayo sísmico de ' + pga.toFixed(2) + ' g: observa cómo resiste el muro inca almohadillado frente a la pirca y al adobe. El resultado se graficará en Caídos vs PGA.', traza: ['camara.volarA(taller)', 'ensayo.iniciar(PGA: ' + pga.toFixed(2) + ' g)'] };
        }
    });

    ia.herramienta({ id: 'rearmar', claves: ['rearma', 'rearmar', 'reconstruye los muros', 'levanta los muros', 'repara', 'reinicia el ensayo'], peso: 1.3, run: () => { levantarMuros(); return { texto: 'Reconstruí los 3 muros del taller (Almohadillado, Pirca y Adobe).', traza: ['taller.levantarMuros()'] }; } });
    ia.herramienta({ id: 'techos', claves: ['techo', 'techos', 'ichu'], peso: 1.1, ayuda: 'poner o quitar techos', run: (x) => { const on = !/(quita|sin|oculta|retira|saca)/.test(x); app.ui.lab.techos(on); return { texto: on ? 'Techos de ichu colocados.' : 'Quité los techos: ahora se ven los hastiales y el interior de los recintos.', traza: ['techos.visible = ' + on] }; } });
    ia.herramienta({ id: 'nubes', claves: ['nubes', 'neblina', 'niebla'], run: (x) => { const on = !/(quita|sin|oculta|despeja)/.test(x); app.ui.lab.nubes(on); return { texto: on ? 'Nubes de vuelta.' : 'Cielo despejado.', traza: ['nubes.visible = ' + on] }; } });
    ia.herramienta({ id: 'solsticio', claves: ['solsticio', 'inti raymi'], peso: 1.4, run: () => ({ texto: solsticio(), traza: ['motor.setHora(6.35)', 'ritualSol.activar()', "camara.volarA('Templo del Sol')"] }) });

    ia.herramienta({
        id: 'agregar', claves: ['agrega', 'pon una', 'pon un', 'coloca', 'construye un', 'crea un', 'crea una'], peso: 1.1, ayuda: 'agregar bloques, dinteles, muros o llamas',
        run: (x) => {
            const it = app.op.catalogo.find((c) => norm(x).includes(norm(c.nombre).split(' ')[0])) ?? app.op.catalogo[0];
            const n = Math.min(12, ia.numero(x, 1) || 1); app.setModo('construir');
            for (let i = 0; i < n; i++) {
                const p = app.agregar(it, app.controls.target.clone().add(V(i * 1.2 - n * 0.6, 2 + i * 0.1, 0)));
                if (it.nombre === 'Llama') llamas.push(p);
            }
            return { texto: 'Agregué ' + n + ' × ' + it.nombre + ' frente a ti. Muévelos con las flechas; activa la física para que caigan.', traza: ["motor.setModo('construir')", "catalogo.agregar('" + it.nombre + "', " + n + ")"] };
        }
    });
    function casaCercana() {
        let mejor = 'casa 1', d = 1e9;
        for (const p of app.piezas) {
            const g = p.userData.pieza.grupo;
            if (!g.startsWith('casa')) continue;
            const e = p.getWorldPosition(V()).distanceTo(app.controls.target);
            if (e < d) { d = e; mejor = g; }
        }
        return mejor;
    }
    app.op.grupoPorPalabra = (x) => /condor/.test(x) ? 'Templo del Cóndor' : /inca|residencia/.test(x) ? 'Casa del Inca' : /sagrada/.test(x) ? 'Plaza Sagrada' : /casa/.test(x) ? casaCercana() : /templo|ventanas/.test(x) ? 'Templo de las Tres Ventanas' : /almohadillado/.test(x) ? 'muro almohadillado' : null;
    ia.herramienta({
        id: 'desarmarCasa', claves: ['desarma la casa del inca', 'desarma la casa', 'desarma una casa', 'despiece de la casa', 'desarma el templo', 'desarma templo', 'desarma la plaza', 'desarma condor'], peso: 1.6,
        run: (x) => {
            const g = /condor/.test(x) ? 'Templo del Cóndor' : /inca|residencia/.test(x) ? 'Casa del Inca' : /sagrada/.test(x) ? 'Plaza Sagrada' : /templo/.test(x) ? 'Templo de las Tres Ventanas' : casaCercana();
            app.explosionF = 1; let k = 0; const t0 = performance.now();
            const paso = () => { k = Math.min(1, (performance.now() - t0) / 900); app.explosion(k * k * (3 - 2 * k), g); if (k < 1) requestAnimationFrame(paso); };
            paso();
            const obj = app.piezas.find((p) => p.userData.pieza.grupo === g);
            if (obj) app.encuadrar(obj.parent);
            return { texto: 'Desarmé ' + g + '. Toca cada pieza para inspeccionarla o di «arma» para volver.', traza: ["motor.explosion(1, '" + g + "')"] };
        }
    });
    ia.herramienta({ id: 'llamas', claves: ['llama', 'llamas'], peso: 0.8, run: () => { const l = llamas[0]; app.seleccionar(l); app.encuadrar(l); return { texto: 'Aquí hay una llama pastando. ¡Puedes moverla en modo Construir!', traza: ["seleccionar('Llama')"] }; } });
    ia.herramienta({
        id: 'modoArqueologo',
        claves: ['modo arqueologo', 'arqueologo', 'muro derrumbado', 'reconstruir muro'],
        peso: 1.9,
        ayuda: 'ir al muro derrumbado para reconstruirlo',
        run: () => {
            app.setModo('construir');
            app.volarA(V(-16, -2.5, 44), V(-22, -5.8, 36.5));
            return {
                texto: 'Te llevo al muro derrumbado. Selecciona cada sillar del suelo y acércalo a su silueta naranja para encajarlo.',
                traza: ["motor.setModo('construir')", "camara.volarA('Modo Arqueólogo')"]
            };
        }
    });
    ia.herramienta({
        id: 'guerraInca',
        claves: ['guerra', 'indios', 'guerreros', 'huascar', 'atahualpa', 'batalla', 'pelea'],
        peso: 1.8,
        ayuda: 'ver la escaramuza de guerreros incas en la plaza',
        run: () => {
            setModoRitualSol(false);
            app.volarA(V(16, -1, 10), V(0, -6, -3));
            return {
                texto: 'Te llevo a la Plaza Principal donde recreamos una escaramuza entre guerreros de Huáscar (rojo) y Atahualpa (azul) con lanzas, mazas champi, honderos waraka y un chasqui corriendo con noticias.',
                traza: ["camara.volarA('Guerra Civil Inca')", 'escena.animarBatalla()']
            };
        }
    });
    ia.herramienta({
        id: 'caminoInca',
        claves: ['camino inca', 'llevame por el camino', 'qhapaq nan', 'intipunku'],
        peso: 1.5,
        ayuda: 'recorrer el ingreso por el Camino Inca',
        run: () => {
            app.volarA(V(0, 28, 135), V(0, 6, 76));
            return {
                texto: 'Te llevo al ingreso del Camino Inca (Qhapaq Ñan) junto a la Casa del Guardián, desde donde se domina toda la ciudadela.',
                traza: ['camara.volarA("Camino Inca")', 'vista.panoramica()']
            };
        }
    });
    let andenesExtra = 0;
    ia.herramienta({
        id: 'construirAnden',
        claves: ['construye un anden', 'crea un anden', 'nuevo anden', 'agrega un anden'],
        peso: 1.5,
        ayuda: 'construir una nueva terraza agrícola',
        run: () => {
            andenesExtra++;
            const z = 124 + andenesExtra * 4.4;
            const y = -8 - andenesExtra * 3.0;
            plataforma(0, z, 190, 4.4, y, 20, 'Andén nuevo ' + andenesExtra);
            app.volarA(V(45, y + 25, z + 35), V(0, y, z));
            return {
                texto: 'Construí el andén agrícola #' + andenesExtra + ' en la ladera sur con muro de contención de granito y tierra fértil.',
                traza: ['plataforma.crear("Andén #' + andenesExtra + '")']
            };
        }
    });
    ia.herramienta({
        id: 'contarPiedras',
        claves: ['cuantas piedras', 'piedras movi', 'conteo de piedras', 'piedras lanzadas'],
        peso: 1.5,
        ayuda: 'consultar cuántas piedras has movido o lanzado',
        run: () => {
            const movidas = app.conteo.movidas ?? 0;
            const lanzadas = app.conteo.lanzadas ?? 0;
            const total = movidas + lanzadas;
            return {
                texto: 'Has interactuado con ' + total + ' piedras en total (' + movidas + ' movidas en modo Construir y ' + lanzadas + ' lanzadas en modo Caminar).',
                traza: ['conteo.movidas = ' + movidas, 'conteo.lanzadas = ' + lanzadas]
            };
        }
    });
    ia.herramienta({
        id: 'autoArqueologo',
        claves: ['autoconstruye', 'reconstruye el muro automaticamente', 'arma el muro arqueologo', 'restauracion automatica'],
        peso: 1.9,
        ayuda: 'reconstruir automáticamente el muro derrumbado',
        run: () => {
            app.setFisica(false);
            app.volarA(V(-16, -2.5, 44), V(-22, -5.8, 36.5));
            setTimeout(() => reconstruirArqueologoAuto(), 800);
            return {
                texto: 'Iniciando reconstrucción arqueológica automática: observa cómo cada sillar vuelve a su posición original en el muro.',
                traza: ['arqueologia.reconstruirAuto()']
            };
        }
    });
      ia.herramienta({
        id: 'tourGSAP',
        claves: ['tour', 'recorrido', 'gsap', 'presentacion', 'guia'],
        peso: 1.8,
        ayuda: 'iniciar recorrido cinematográfico con GSAP',
        run: () => {
            app.setModo('explorar');
            app.audio?.iniciar();
            const cam = app.camera.position, tgt = app.controls.target;
            const tl = gsap.timeline({
                onStart: () => { app.audio?.tono(330, 0.4, 0.15, 'triangle'); app.ui.toast('🎬 Iniciando Tour GSAP por Machu Picchu...'); },
                onComplete: () => { app.audio?.tono(520, 0.5, 0.15, 'sine'); app.ui.toast('✨ Tour GSAP finalizado'); }
            });
            tl.to(cam, { x: -48, y: 4.5, z: 24, duration: 2.5, ease: 'power2.inOut', onStart: () => app.audio?.tono(440, 0.2, 0.1) })
              .to(tgt, { x: -48, y: 3.0, z: 16, duration: 2.5, ease: 'power2.inOut' }, '<')
              .to(cam, { x: 12, y: -2, z: 22, duration: 2.5, delay: 1.2, ease: 'power2.inOut', onStart: () => app.audio?.golpe(1.2) })
              .to(tgt, { x: 0, y: -6, z: 12, duration: 2.5, ease: 'power2.inOut' }, '<')
              .to(cam, { x: 22, y: -4, z: 19, duration: 2.2, delay: 1.2, ease: 'power2.inOut', onStart: () => app.audio?.tono(587, 0.2, 0.1) })
              .to(tgt, { x: 18, y: -5.5, z: 14, duration: 2.2, ease: 'power2.inOut' }, '<')
              .to(cam, { x: 0, y: 2, z: -10, duration: 2.5, delay: 1.2, ease: 'power2.inOut', onStart: () => app.audio?.retumbo(2, 0.8) })
              .to(tgt, { x: 0, y: -5.5, z: -32, duration: 2.5, ease: 'power2.inOut' }, '<');
            return { texto: 'Iniciando recorrido cinematográfico con GSAP Timeline y audio sincronizado.', traza: ['gsap.timeline()', 'audio.sincronizar()'] };
        }
    });
}
