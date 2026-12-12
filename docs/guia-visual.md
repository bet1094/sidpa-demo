# Guía visual y registro de imágenes

## Estilo común de los prompts
Interior industrial de semiconductores, nocturno, azul marino profundo, luz cian volumétrica,
cristal y acero cepillado, suelo pulido reflectante, plano cinematográfico, fotorrealista,
minimalista, espacio negativo oscuro a la izquierda. Sin texto, letras, números, logotipos ni
personas. Las imágenes de sección usan la portada como referencia de estilo.

## Registro

| Pieza | Herramienta | Fecha | Archivo fuente | Notas |
|---|---|---|---|---|
| Portada | Canva (generar imagen) | 2026-12-12 | `media_fuente/portada-canva-v1.jpg` | 1920×1080. Higgsfield rechazó la generación: el plan gratuito no permite generar. Sin vídeo; el movimiento se hace en código. |
| Fondo 2 · Calidad (embudo) | Canva, referencia: portada | 2026-12-12 | `media_fuente/fondo-2-calidad.jpg` | |
| Fondo 4 · Detección (cuatro módulos) | Canva, referencia: portada | 2026-12-12 | `media_fuente/fondo-4-deteccion.jpg` | También sirve a la etapa 5. |
| Fondo 7 · Priorización (pirámide) | Canva, referencia: portada | 2026-12-12 | `media_fuente/fondo-7-priorizacion.jpg` | |
| Fondo 8 · Simulador | — | — | — | Cupo gratuito de Canva agotado: se hace en código. |

## Fondos sin imagen generada
Todos se producen con `node web/scripts/optimizar-imagenes.mjs` (desde `web/`), sin IA y sin texto:
- Encuadres y gradaciones de la portada: 1 Visión general, Método, Sobre el proyecto.
- 5 Detección · puntuación: el fondo 4 volteado y con otro tono.
- Generativos en código (SVG rasterizado con sharp, semilla fija): 3 Exploración (nube de puntos con
  las anómalas mezcladas), 6 Explicabilidad (barras de contribución a ambos lados), 8 Simulador
  (matriz de unidades por nivel con el tramo inspeccionado iluminado).
- **2, 4 y 7 provisionales** mientras no estén descargados los originales de Canva: el script usa
  un encuadre y tono distintos de la portada. Al guardar en `docs/media_fuente/` los archivos
  `fondo-2-calidad.jpg`, `fondo-4-deteccion.jpg` y `fondo-7-priorizacion.jpg` (o `.png`) y volver a
  ejecutar el script, se sustituyen solos (y el 5, que deriva del 4).

## Vista previa para enlaces (`og.jpg`, 1200×630)
Compuesta en el script: portada oscurecida + título «SIDPA», subtítulo y pie en Segoe UI. El texto
lo pone el código, no la IA. El cupo de Canva no permitió componerla allí.
