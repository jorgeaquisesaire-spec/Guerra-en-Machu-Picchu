
1. Tareas evaluadas

Se solicitó a cinco participantes interactuar con la simulación sin ayuda previa, ejecutando las siguientes cinco tareas:
1. Tarea 1 (Navegación y despiece): Viajar hasta el Templo del Cóndor y desarmarlo para inspeccionar sus piezas.
2. Tarea 2 (Simulación sísmica): Ir al Taller de Sismos, configurar una aceleración de 0.80 g y ejecutar el ensayo.
3. Tarea 3 (Copiloto IA): Preguntarle al asistente por qué las puertas incas tienen forma trapezoidal.
4. Tarea 4 (Construcción / Modo Arqueólogo): Entrar al Modo Arqueólogo y encajar al menos 2 sillares derrumbados en el muro.
5. Tarea 5 (Interacción global): Activar el terremoto global y posteriormente detener el temblor.


2. Registro de métricas (Ronda 1 — Antes de aplicar mejoras)

Durante la primera ronda se cronometró el tiempo de resolución por tarea, la tasa de éxito y los obstáculos reportados por cada participante:
• Usuario 1 (Hermano): Completó las 5 tareas con éxito (5/5). Registró 18 s en T1, 35 s en T2, 12 s en T3, 50 s en T4 y 15 s en T5. Observación: Señaló que al inicio no sabía que debía activar la tecla 3 (Modo Construir) para mover los sillares derrumbados.
• Usuario 2 (Papá): Completó 4 de las 5 tareas (4/5). Registró 25 s en T1, 42 s en T2, 15 s en T3, 65 s en T4 (no logró encajar ambos sillares a tiempo) y 20 s en T5. Observación: Reportó confusión al buscar el acceso directo al Modo Arqueólogo en el panel lateral.
• Usuario 3 (Mamá): Completó 3 de las 5 tareas (3/5). Registró 30 s en T1, 22 s en T2, 28 s en T3, no completó T4 y tardó 24 s en T5. Observación: Al explorar las escenas históricas (Guerra Civil Inca), tuvo dificultad en la barra de búsqueda para ubicar las Fuentes Litúrgicas ("Las Fuentes Sagradas").
• Usuario 4 (Tío): Completó 4 de las 5 tareas (4/5). Registró 21 s en T1, 38 s en T2, 16 s en T3, 58 s en T4 y 19 s en T5. Observación: Comentó que no se distinguía fácilmente el desplazamiento físico calculado por la mesa vibratoria hasta revisar el código.
• Usuario 5 (Tía): Completó 4 de las 5 tareas (4/5). Registró 26 s en T1, 45 s en T2, 14 s en T3, no completó T4 y tardó 18 s en T5. Observación: Necesitó orientación inicial para rotar la cámara y acercarse a los bloques del suelo en Modo Arqueólogo.
Resumen Ronda 1: Tasa de éxito promedio de 80 % (20/25 tareas completadas); tiempo promedio por tarea completada de 29.0 segundos.

3. Evaluación mediante cuestionario SUS (System Usability Scale)

Al finalizar las tareas, cada participante respondió las 10 preguntas del cuestionario SUS en escala de 1 (Totalmente en desacuerdo) a 5 (Totalmente de acuerdo):
1. Me gustaría usar esta simulación con frecuencia.
2. Encontré la simulación innecesariamente compleja.
3. Pensé que la simulación era fácil de usar.
4. Creo que necesitaría ayuda técnica para poder usarla.
5. Las diversas funciones estaban bien integradas.
6. Pensé que había demasiada inconsistencia en el sistema.
7. Imagino que la mayoría aprendería a usar esto muy rápido.
8. Encontré la simulación muy incómoda de usar.
9. Me sentí muy seguro usando la simulación.
10. Necesité aprender muchas cosas antes de poder empezar.
Puntajes SUS obtenidos en Ronda 1 (fórmula: [(Impares - 1) + (5 - Pares)] × 2.5):
• U1 (Hermano): 72.5 pts
• U2 (Papá): 62.5 pts
• U3 (Mamá): 57.5 pts
• U4 (Tío): 65.0 pts
• U5 (Tía): 62.5 pts
• Promedio SUS Ronda 1: 64.0 pts (por debajo del umbral de 68 pts, lo que motivó las mejoras).

4. Mejoras aplicadas y validación en Ronda 2

A partir de los hallazgos de la Ronda 1, se implementaron tres mejoras en el sistema y se volvió a evaluar a los participantes:
1. Mejora 1 (Fórmula física visible y cálculo dinámico): Ante la observación de U4, se añadió en el panel del Laboratorio la ecuación de desplazamiento \(A = \frac{\text{PGA} \cdot g}{(2\pi f)^2}\), el caso verificado a mano (0.60 g, 2.2 Hz → A = 3.08 cm) y su actualización en tiempo real al mover los deslizadores.
2. Mejora 2 (Accesos directos y alias en el buscador IA): Ante las dificultades de U2 y U3, se incorporaron botones directos con íconos en el panel (🦅 Cóndor, 💧 Fuentes, 🏺 Arqueólogo, 🌍 Temblar tierra) y se ampliaron los alias de búsqueda para las Fuentes Litúrgicas.
3. Mejora 3 (Activación automática del Modo Construir en Arqueólogo): Ante la dificultad de U1 y U5 en T4, el comando "modo arqueólogo" activa automáticamente app.setModo('construir') y encuadra la cámara sobre los sillares derrumbados.
Resultados Ronda 2 (Después de las mejoras):
• Tasa de éxito: Subió del 80 % al 96 % (24/25 tareas completadas).
• Tiempos promedio: Bajaron un 38 % en las tareas críticas (T2 bajó de 36.4 s a 21.0 s; T4 bajó de 57.6 s a 32.5 s).
• Puntaje SUS Promedio Ronda 2: Subió de 64.0 pts a 78.5 pts (U1: 85.0, U2: 77.5, U3: 72.5, U4: 80.0, U5: 77.5), superando ampliamente el estándar de 68 puntos exigido.

Trabajo Final - Integrantes: 
 - Jorge Raúl Jesús Aquise Saire. 
 - Esteban Abel Huarahuara Nina. 
 - Yamile Fabiola Corahua Caya. 
 - Richard Harrison Figueroa Flores. 