# CHANGELOG · Reto 14: Machu Picchu

Registro de evolución técnica desde la aplicación base hasta la versión mejorada del equipo.

## - Versión Mejorada (Actual)
### Simulación e Ingeniería (Eje 1)
- **Antes:** Taller sísmico básico con comparación simple de muros sin fórmula visible en pantalla.
- **Después:** Taller ampliado a 3 sistemas constructivos (**Inca almohadillado, Pirca y Adobe**), gráfica en tiempo real de bloques caídos vs. PGA, temblor global interactivo y **fórmula física visible en el panel** (`A = (PGA · g) / (2πf)²`) con caso verificado a mano (`0.60 g, 2.2 Hz → A = 3.08 cm`).

### Interacción 3D y Reto Élite (Eje 2)
- **Antes:** Casas genéricas y Templo de las Tres Ventanas desarmables.
- **Después:** Se agregaron **3 recintos nuevos desarmables** (**Templo del Cóndor, Casa del Inca y Plaza Sagrada**), **Cabezas Clavas** empotradas movibles y el **Reto Élite: Modo Arqueólogo** (muro derrumbado de 8 sillares con siluetas guía para restauración manual o automática).

### Copiloto IA y Conocimiento (Eje 3)
- **Antes:** Comandos básicos de navegación y sismo.
- **Después:** Se añadieron **14 herramientas nuevas** (escaramuza civil inca, conquista española, chasqui, cantera de yanaconas, fuentes litúrgicas, construcción de andenes, conteo de piedras, modo arqueólogo) y **30 fichas históricas/técnicas con fuente verificada**.

### Animación GSAP y Web Audio (Eje 4)
- **Antes:** Transiciones de cámara directas y audio ambiental básico.
- **Después:** Recorrido cinematográfico automatizado mediante **`gsap.timeline()`** sincronizado con efectos sonoros dinámicos de Web Audio (tonos, impactos y retumbo sísmico).

### Arquitectura y Usabilidad (Eje 5 y Pruebas)
- **Antes:** Código concentrado en un solo archivo (`app.js`).
- **Después:** Arquitectura modular en ES Modules (`app.js`, `escena.js`, `simulacion.js`, `copiloto.js`, `interfaz.js`) y mejoras de interfaz validadas con 5 usuarios (puntaje SUS incrementado de **64.0 a 78.5 pts**).

## - Línea Base (App Original)
- Ciudadela navegable en 4 modos (Explorar, Caminar, Construir, Simular).
- Intihuatana, Torreón, casas base y taller sísmico inicial.
