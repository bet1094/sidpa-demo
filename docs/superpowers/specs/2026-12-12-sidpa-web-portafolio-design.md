# SIDPA · Web de portafolio en 3D — diseño

Fecha: 2026-12-12 · Estado: borrador para aprobación

## 1. Intención

Convertir la demo de SIDPA (TFM: detección y priorización de anomalías sobre SECOM) en una **web
pública de portafolio**: interactiva, en 3D, elegante, futurista y minimalista. Tiene que poder
abrirla cualquiera con un enlace, sin Claude y sin servidor. Debe impresionar en los primeros
5 segundos y, a la vez, conservar el rigor del TFM: cada cifra sale de los artefactos y lleva su
sello de procedencia.

Referencias visuales de la usuaria:
1. Planta de obleas con un flujo de luz que conecta módulos de cristal y una esfera holográfica
   (estilo de la portada).
2. Infografía con las etapas de SIDPA (estructura y contenido del menú 3D). Tiene errores que **no**
   se trasladan: inventa tipos de sensor, solo enseña PCA 3D, el paso 4 está desordenado, los textos
   de la pirámide son ilegibles y su paso 8 no coincide con la propuesta A.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- Portada cinematográfica con un menú 3D que recorre las 8 etapas y el núcleo central (Método).
- Una sección por etapa, cada una con su imagen de fondo, título claro y la información ordenada
  por jerarquía.
- Transiciones llamativas entre portada y secciones, y entre secciones.
- Navegación evidente: siempre se sabe dónde estás, cómo seguir y cómo volver.
- Publicada gratis y con carga rápida.

**No objetivos (por ahora)**
- Versión en inglés: los textos se centralizan en un único archivo para poder añadirla después.
- Datos en tiempo real o predicciones sobre producción nueva.
- Retirar la app de Streamlit: se queda en el repo como herramienta de análisis y referencia.

**Antiobjetivos (fracaso aunque funcione)**
- Cifras inventadas, tipos de sensor inventados o resultados sin su procedencia.
- Texto dentro de imágenes generadas por IA.
- Aspecto de plantilla genérica o de «demo de Three.js».
- Carga lenta, escena que se atasca en un portátil corriente o web inutilizable en el móvil.
- Navegación que obliga a adivinar.

## 3. Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| A. Mantener Streamlit y publicarla en Community Cloud | Reutiliza todo | Se duerme sin visitas (unos 30 s en despertar); cada navegación recarga la página y limita las transiciones; el control del diseño es limitado |
| **B. Web estática con datos precalculados (elegida)** | Carga al instante, sin servidor, hosting gratis, control total de 3D y transiciones | Hay que reescribir la interfaz y portar a JavaScript los cálculos interactivos |
| C. Streamlit con la portada 3D como componente | Menos trabajo | Mantiene los problemas de A en el resto de la web |

La usuaria eligió **B**. El reparto de imágenes también es suyo: Higgsfield para la portada, Canva
para el resto y código para todo lo que lleva texto o datos.

## 4. Arquitectura

```
SIDPA_demo/
  models/                 artefactos actuales (no cambian)
  scripts/export_web.py   NUEVO: models/ → web/public/data/*.json
  web/                    NUEVO: la web (Vite + TypeScript)
    public/data/          JSON exportados (versionados)
    public/media/         imágenes y vídeo optimizados
    src/                  código
  .github/workflows/pages.yml   NUEVO: build y despliegue en GitHub Pages
```

**Decisiones técnicas (de Claude)**
- **Vite + TypeScript, sin framework de interfaz.** Las páginas son pocas y muy visuales; un
  enrutador por hash mínimo (`#/`, `#/etapa/1` … `#/etapa/8`, `#/metodo`, `#/proyecto`) evita
  depender de la configuración del servidor de Pages.
- **Three.js** (versión fijada, empaquetada con Vite, sin CDN) para el menú 3D, la PCA 3D y los
  detalles 3D de cada sección.
- **GSAP** (gratuito, incluidos sus plugins) para las transiciones y las animaciones de entrada.
- **Observable Plot** para los gráficos 2D: ligero, elegante y fácil de tematizar. Sin Plotly
  (pesa unos 3 MB).
- **Hosting en GitHub Pages** del repo público `bet1094/sidpa-demo`, desplegado con GitHub Actions
  en cada push a `main`. Enlace previsto: `https://bet1094.github.io/sidpa-demo/` (Vite con
  `base: "/sidpa-demo/"`). El trabajo se hace en la rama `rediseno-3d` y se publica al fusionarla
  con `main`, con el visto bueno de la usuaria. *(Decisión de Claude.)*

**Datos**
- `scripts/export_web.py` lee `models/` con el código de `src/` y escribe JSON compactos:
  resumen/retrato, auditoría y embudo, ausencias por sensor, evaluación de detectores, unidades
  (id, fecha, score, percentil, nivel, anomalía, % de ausencias), curva de ganancia, banda del
  azar, exploración (PCA 2D/3D, DBSCAN, FCM histórico), importancia SHAP global, las 12
  contribuciones SHAP principales de cada unidad (valor, z, contribución), informe del caso 634,
  tabla de contraste del Método y la referencia del notebook. Cada bloque lleva su procedencia.
- Lo interactivo se calcula en el navegador a partir de score y etiqueta: el simulador
  (% inspeccionado, ratio de coste) y los filtros del ranking.
- **Fidelidad:** el exportador también escribe casos de prueba calculados en Python (por ejemplo,
  detectadas al 20 % y la sensibilidad 10:1 → 12,7 %). Un test de JavaScript comprueba que el
  simulador da lo mismo. Si no coincide, el build falla.

## 5. Experiencia

### 5.1 Portada (`#/`)
- **Fondo:** el vídeo en bucle de Higgsfield (5–8 s, sin texto), con la imagen fija como póster y
  como sustituto en el móvil o con `prefers-reduced-motion`.
- **Encima, el menú 3D en Three.js**, que reproduce el flujo de la referencia 2: los datos entran
  por la izquierda y avanzan por las etapas. La 1 (Visión general) y la 2 (Calidad) van en línea; la
  3 (Exploración) es una rama que sube y vuelve, porque no alimenta al motor; la 4 (cuatro módulos)
  converge en la 5 (motor); siguen la 6 y la 7 (pirámide de niveles); la 8 (Simulador) cierra.
  **Método** es la esfera holográfica de la referencia 1, en el centro y por encima, conectada a
  todo.
- **Nodos:** cubos de cristal (transmisión y bloom suave) con un icono 3D simple por etapa. Las
  etiquetas son HTML: número, nombre y una cifra clave real.
- **Flujo:** partículas de luz recorren las curvas entre nodos; cada partícula es una unidad real
  de SECOM en orden temporal y, a partir de la etapa 7, toma el color de su nivel de prioridad.
- **Interacción:** al pasar el cursor el nodo se ilumina, su tramo de flujo se intensifica y
  aparece una ficha breve; al hacer clic, la transición entra en la sección. También se navega con
  el teclado (flechas, Enter, Esc).
- **Titular:** «SIDPA» grande y un subtítulo de una línea; arriba a la derecha, «Explorar» y «Sobre
  el proyecto».

### 5.2 Secciones (`#/etapa/n`, `#/metodo`)
Plantilla común con jerarquía fija:
1. **Cabecera a pantalla completa** con la imagen de fondo de la etapa (Canva) bajo un velo azul
   marino: número de etapa en mono, título grande, una frase de conclusión y los sellos de
   procedencia.
2. **Cifras clave:** de 2 a 4, grandes y con una etiqueta corta.
3. **Visualizaciones:** los gráficos y tablas actuales de la página de Streamlit equivalente,
   rediseñados.
4. **Detalle desplegable:** metodología, parámetros y notas.
5. **Pie:** etapa anterior / siguiente, con la miniatura de su fondo.

Contenido por etapa: el mismo de las páginas de Streamlit actuales (Visión general; Calidad;
Exploración con PCA 2D, PCA 3D en Three.js marcada «Añadida en la demo», DBSCAN recalculado y FCM
«Histórico TFM»; Detección · comparación; Detección · puntuación con ranking y consulta individual;
Explicabilidad con SHAP global y local de cualquier unidad; Priorización; Simulador; Método con la
tabla de contraste completa).

### 5.3 Navegación persistente
- **Riel lateral** (en el móvil, barra inferior) con 9 puntos: 8 etapas y Método. Marca la etapa
  activa y la ya visitada; al pasar el cursor muestra el nombre.
- **Barra de progreso** del recorrido arriba.
- **Teclado:** ← → entre etapas, Esc a la portada.
- **Enlaces directos:** cada sección tiene su URL para compartirla.

### 5.4 Transiciones
- **Portada → sección:** la cámara entra en el cubo elegido, un destello de luz cubre la pantalla y
  aparece la cabecera de la sección con un zoom lento del fondo y el título letra a letra.
- **Sección → sección:** fundido con desplazamiento lateral del fondo según la dirección de avance,
  y las cifras se cuentan desde 0.
- **Sección → portada:** la cámara sale del cubo.
- Con `prefers-reduced-motion`, fundidos simples y nada de movimiento de cámara.

### 5.5 Página «Sobre el proyecto» (`#/proyecto`)
TFM, problema, datos (SECOM, UCI), qué hace SIDPA, tu papel, tecnologías y enlaces (repo, TFM,
contacto). El contenido personal lo aporta la usuaria (ver §9).

## 6. Sistema visual

- **Color:** se mantienen los tokens actuales (`INK` #0E2238, `NAVY_DEEP` #16263A, `NAVY_SOFT`
  #8DA2BE…). Se añade un **cian de luz** (#7FD8FF aprox.) solo para luz, flujos y estados activos. El
  naranja sigue reservado a prioridad y alerta, y los colores de nivel no cambian.
- **Tipografía (Google Fonts, autoalojadas):** *Space Grotesk* para títulos (300/500), *Manrope*
  para texto y cifras (números tabulares), *JetBrains Mono* para etiquetas técnicas, números de
  etapa y sellos.
- **Superficies:** paneles de cristal oscuro (`backdrop-filter`, borde de 1 px cian a baja opacidad),
  esquinas de 14 a 20 px, sin sombras pesadas.
- **Gráficos:** fondo transparente, rejilla tenue, la serie principal en blanco o cian, y la línea
  del azar siempre en gris discontinuo.
- **Fondos:** todos pasan por el mismo tratamiento (velo azul marino al 60–75 %, grano sutil y
  gradación hacia el cian) para que parezcan una serie aunque vengan de dos generadores.

## 7. Imágenes y vídeo

**Guía de estilo para todos los prompts:** interior industrial de semiconductores, nocturno,
azul marino profundo, luz cian volumétrica, cristal y acero cepillado, cámara cenital de 3/4,
profundidad de campo cinematográfica, minimalista, **sin texto, sin letras, sin logotipos, sin
personas**.

| Pieza | Herramienta | Notas |
|---|---|---|
| Portada: imagen (2–3 variantes, eliges una) | Higgsfield | 16:9, ≥ 2560 px |
| Portada: vídeo en bucle 5–8 s | Higgsfield (imagen → vídeo) | luz que fluye y acercamiento lento; se exporta en MP4/WebM ≤ 4 MB |
| 8 fondos de etapa + 1 de Método + 1 de «Sobre» | Canva (generar imagen, con la portada como referencia) | 16:9; motivo por etapa (abajo) |
| Vista previa del enlace (1200×630) | Canva | aquí sí puede llevar el título, compuesto en Canva, no generado |
| Portada para el portafolio | Canva | captura real de la web + título |

Motivos de los fondos: 1 vista general de la planta · 2 embudo de luz que filtra señales ·
3 nube de puntos flotante (rama exploratoria) · 4 cuatro módulos de cristal en paralelo · 5 núcleo
con red de nodos · 6 panel holográfico con barras · 7 pirámide de luz de cuatro niveles ·
8 sala de control con curvas · Método esfera holográfica · Sobre la planta en calma.

**Créditos:** antes de cada generación en Higgsfield se calcula el coste y se pide el visto bueno.
Hay 8,52 créditos en el plan gratuito; si no alcanzan, se decide entre recargar o generar la imagen
de portada en Canva y usar Higgsfield solo para el vídeo.

**Optimización:** WebP/AVIF a ≤ 300 KB por fondo, carga diferida de los fondos que no se ven y
precarga del fondo siguiente.

## 8. Calidad

- **Presupuesto de carga:** primera vista ≤ 1,5 MB sin contar el vídeo (que empieza tras el póster);
  la escena 3D a 60 fps en un portátil con gráfica integrada.
- **Móvil (< 768 px):** portada con imagen fija y la lista de etapas en vertical en lugar del menú
  3D completo; las secciones se apilan en una columna.
- **Accesibilidad:** contraste AA en texto sobre imagen, foco visible, todo navegable con teclado,
  textos alternativos, `prefers-reduced-motion`.
- **Pruebas:** test de fidelidad del simulador, comprobación de que cada JSON exportado coincide con
  el notebook (la tabla del Método, 63/63), build sin errores y revisión visual en navegador de
  escritorio y móvil antes de publicar.
- **Publicación:** solo con el visto bueno explícito de la usuaria, porque queda pública en
  internet.

## 9. Pendiente de la usuaria

- Contenido de «Sobre el proyecto»: nombre con el que firmas, universidad y máster, tu papel,
  enlaces (LinkedIn, portafolio, PDF del TFM) y si quieres un correo de contacto visible.
- Elegir la imagen de portada entre las variantes generadas y aprobar los fondos.
- Visto bueno al coste de Higgsfield antes de generar.
- Visto bueno final antes de publicar.
- Activar GitHub Pages una vez en el repo (Settings → Pages → Source: «GitHub Actions»); el
  navegador lo guía en ese momento.

## 10. A criterio de quien construye

Materiales del cristal (si la transmisión física no llega a 60 fps, usar un material falso con
refracción simulada), iconos 3D concretos de cada nodo, curvas exactas del flujo, duración y easing de las animaciones,
estructura interna de `web/src`, formato exacto de cada JSON, y elección de WebP o AVIF según el
tamaño final.
