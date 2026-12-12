# SIDPA · Web de portafolio 3D — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar en GitHub Pages una web estática en 3D que presente las 8 etapas de SIDPA, con
las cifras exportadas de los artefactos actuales.

**Architecture:** `scripts/export_web.py` convierte `models/` en JSON dentro de
`web/public/data/`. La web, en `web/` (Vite + TypeScript, sin framework), carga esos JSON y pinta
la portada 3D (Three.js), nueve secciones con una plantilla común y la página «Sobre el
proyecto». Lo interactivo (simulador, filtros) se calcula en el navegador sobre un orden de
ranking precalculado en Python y se contrasta con casos de prueba exportados.

**Tech Stack:** Python 3.13 (venv del proyecto) · Node 24 · Vite · TypeScript · Three.js · GSAP ·
@observablehq/plot · Vitest · @fontsource (Space Grotesk, Manrope, JetBrains Mono) · sharp
(optimización de imágenes) · GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-12-sidpa-web-portafolio-design.md`

## Global Constraints

- Ninguna cifra se escribe a mano en la web: todas salen de `web/public/data/*.json`.
- Cada bloque de datos lleva `procedencia` ∈ {`recalculado`, `historico`, `simulacion`, `anadida`}
  y la interfaz muestra el sello: «Recalculado sobre SECOM», «Histórico TFM», «Simulación sobre
  SECOM», «Añadida en la demo».
- Los sensores se nombran solo `sensor_NNN`. Nunca tipos de sensor.
- Ningún texto dentro de imágenes generadas por IA (excepto la vista previa, compuesta en Canva).
- Vite con `base: "/sidpa-demo/"`; las rutas son por hash: `#/`, `#/etapa/1` … `#/etapa/8`,
  `#/metodo`, `#/proyecto`.
- Colores: tokens actuales de `src/theme.py` y un único color nuevo, el cian de luz `#7FD8FF`, solo
  para luz, flujos y estados activos. El naranja solo para prioridad y alerta.
- Tipografía: Space Grotesk (títulos), Manrope (texto y cifras, números tabulares), JetBrains Mono
  (etiquetas, números de etapa, sellos). Autoalojadas con @fontsource.
- Primera vista ≤ 1,5 MB sin contar el vídeo; fondos ≤ 300 KB; vídeo ≤ 4 MB.
- `prefers-reduced-motion` → fundidos simples, sin movimiento de cámara ni vídeo.
- Por debajo de 768 px: portada con imagen fija y lista vertical de etapas, sin escena 3D.
- Toda generación en Higgsfield necesita antes el coste estimado y el visto bueno de la usuaria.
  Publicar también necesita su visto bueno.
- Textos de interfaz en español, centralizados en `web/src/textos.ts`.
- Trabajo en la rama `rediseno-3d`; commits con la línea
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **WebGL no disponible o sin memoria:** la portada debe mostrar la imagen fija y la lista de
   etapas, nunca una pantalla negra (test en Tarea 8).
2. **Llegar directamente a un enlace profundo** (`#/etapa/6`) o a uno inválido (`#/etapa/42`): la
   sección carga sin pasar por la portada y el inválido lleva a la portada (test en Tarea 3).
3. **Valores extremos del simulador** (1 % y 100 %, ratios 2 y 100): los mismos resultados que
   Python, sin índices fuera de rango (test en Tarea 2).
4. **Unidad sin anomalías o con la puntuación más alta en la consulta individual**: la unidad 0 y
   la 1.566 se muestran sin error (test en Tarea 6).
5. **JSON que no carga** (por ejemplo, una base mal configurada en Pages): mensaje legible en la
   sección afectada en lugar de una pantalla vacía (test en Tarea 3).

---

### Task 1: Exportador de datos y casos de prueba

**Files:**
- Create: `scripts/export_web.py`
- Create: `tests/test_export_web.py`
- Create (generados, versionados): `web/public/data/{resumen,calidad,exploracion,deteccion,unidades,explicabilidad,shap_local,priorizacion,simulador,metodo}.json`, `web/public/data/fixtures.json`

**Interfaces:**
- Consumes: `src.artifacts.cargar()`, `src.prioritization`, `src.fidelity.tabla_fidelidad`,
  `src.explainability.contribuciones`, `src.config`.
- Produces: `exportar(destino: Path) -> dict[str, Path]` (nombre de archivo → ruta). Formato de cada
  JSON: `{"procedencia": str, "datos": ...}` o, si mezcla procedencias, una procedencia por bloque.
  - `unidades.json` en columnas: `id, fecha, score, percentil, nivel (1–4), anomalia (0/1),
    ausencias` (listas de igual longitud) y `orden` (índices de mayor a menor score, tomados de
    `np.argsort(score)[::-1]` para reproducir los empates de Python).
  - `simulador.json`: `banda_azar` (listas `media`, `q_inf`, `q_sup` para k = 1…n),
    `coste_inspeccion`, `coste_escape`, `ratios_slider` = [2, 5, 10, 15, 20, 30, 50, 75, 100],
    `ratios_sensibilidad` = [2, 5, 10, 20, 50].
  - `shap_local.json`: base y, por unidad, las 12 contribuciones mayores en valor absoluto
    (`sensor`, `valor_z`, `contribucion`) más `resto` (suma del resto) y `salida`.
  - `metodo.json`: las filas de `tabla_fidelidad` (63 hoy).
  - `fixtures.json`: salidas de Python para `resultado_inspeccion` en fracciones
    [0.01, 0.2, 0.5, 1.0], `politica_optima` en ratios [2, 10, 20, 100], `sensibilidad_costes()`
    y `detectadas_notebook(…, 0.2)`.

- [ ] **Step 1: Escribir los tests que fallan**

```python
def test_exporta_todos_los_archivos(tmp_path):
    rutas = exportar(tmp_path)
    assert set(rutas) == {"resumen", "calidad", "exploracion", "deteccion", "unidades",
                          "explicabilidad", "shap_local", "priorizacion", "simulador",
                          "metodo", "fixtures"}

def test_unidades_y_orden(tmp_path):
    u = json.loads(exportar(tmp_path)["unidades"].read_text("utf-8"))
    assert len(u["id"]) == 1567 and sum(u["anomalia"]) == 104
    assert sorted(u["orden"]) == list(range(1567))
    assert u["score"][u["orden"][0]] == max(u["score"])

def test_fixtures_cifras_tfm(tmp_path):
    f = json.loads(exportar(tmp_path)["fixtures"].read_text("utf-8"))
    sens = {r["ratio"]: r for r in f["sensibilidad"]}
    assert round(sens[10]["pct_inspeccionado"], 1) == 12.7
    assert round(100 * f["detectadas_20"]) == 32

def test_metodo_todo_coincide(tmp_path):
    m = json.loads(exportar(tmp_path)["metodo"].read_text("utf-8"))
    assert len(m["datos"]) == 63 and all(r["coincide"] for r in m["datos"])

def test_sin_tipos_de_sensor(tmp_path):
    texto = " ".join(p.read_text("utf-8") for p in exportar(tmp_path).values()).lower()
    for palabra in ("presión", "presion", "temperatura", "flujo"):
        assert palabra not in texto
```

- [ ] **Step 2: Ejecutar y comprobar que fallan**

Run: `.venv/Scripts/python.exe -m pytest tests/test_export_web.py -q`
Expected: FAIL (`exportar` no existe)

- [ ] **Step 3: Implementar `exportar(destino: Path) -> dict[str, Path]`** en `scripts/export_web.py`,
  con `main()` que escribe en `web/public/data/`. JSON compacto (`separators=(",", ":")`),
  floats redondeados a 6 decimales salvo `score` (completo).

- [ ] **Step 4: Ejecutar los tests**

Run: `.venv/Scripts/python.exe -m pytest -q`
Expected: todos pasan (los 35 previos + 5 nuevos)

- [ ] **Step 5: Generar los datos y hacer commit**

Run: `.venv/Scripts/python.exe scripts/export_web.py` (escribe `web/public/data/`; tamaño total < 2 MB)

```bash
git add scripts/export_web.py tests/test_export_web.py web/public/data
git commit -m "Exportador de datos para la web de portafolio"
```

---

### Task 2: Proyecto web, lógica del simulador y CI

**Files:**
- Create: `web/package.json`, `web/vite.config.ts`, `web/tsconfig.json`, `web/index.html`
- Create: `web/src/main.ts`, `web/src/datos.ts`, `web/src/simulador.ts`, `web/src/textos.ts`
- Create: `web/src/estilos/tokens.css`, `web/src/estilos/base.css`
- Test: `web/src/simulador.test.ts`
- Create: `.github/workflows/pages.yml`

**Interfaces:**
- Consumes: `web/public/data/*.json` (Tarea 1).
- Produces:
  - `cargar<T>(nombre: NombreDatos): Promise<T>` en `datos.ts` (fetch a
    `import.meta.env.BASE_URL + "data/" + nombre + ".json"`, con caché en memoria; lanza
    `ErrorDatos(nombre)` si falla).
  - Tipos `Unidades`, `Simulador`, `ShapLocal`, `FilaMetodo`, `Procedencia` en `datos.ts`.
  - En `simulador.ts`, funciones puras sobre `orden: number[]` y `y: number[]`:
    `resultadoInspeccion(orden, y, fraccion): ResultadoInspeccion` (mismos campos que el dict de
    Python: `k, n, total_anomalias, detectadas, recall, precision, azar_esperado, azar_recall,
    lift`), `curvaCoste(orden, y, ci, ce): {k, frac, detectadas, coste}[]`,
    `politicaOptima(orden, y, ci, ce): PoliticaOptima`, `sensibilidad(orden, y, ratios)`,
    `detectadasNotebook(orden, y, fraccion): number`. Redondeo de k: el `round` de Python redondea
    al par (`round(0.5) == 0`); replicarlo con una función `redondeoPar`.
  - `SELLOS: Record<Procedencia, string>` en `textos.ts` con los cuatro textos de Global
    Constraints.

- [ ] **Step 1: Crear el proyecto** con Vite (plantilla vanilla-ts) en `web/`, añadir three, gsap,
  @observablehq/plot, @fontsource/{space-grotesk,manrope,jetbrains-mono}, vitest y sharp
  (dev). `base: "/sidpa-demo/"`. Los tokens CSS copian los de `src/theme.py` más
  `--luz: #7FD8FF`.

- [ ] **Step 2: Escribir el test que falla**

```ts
import fixtures from "../public/data/fixtures.json";
import unidades from "../public/data/unidades.json";
// para cada fracción y ratio de fixtures.json:
expect(resultadoInspeccion(orden, y, f)).toEqual(fixtures.inspeccion[f]);   // con toBeCloseTo en floats
expect(politicaOptima(orden, y, 1, r)).toMatchObject(fixtures.politica[r]);
expect(sensibilidad(orden, y, [2,5,10,20,50])).toEqual(fixtures.sensibilidad);
expect(detectadasNotebook(orden, y, 0.2)).toBeCloseTo(fixtures.detectadas_20, 10);
expect(redondeoPar(0.5)).toBe(0); expect(redondeoPar(1.5)).toBe(2); expect(redondeoPar(2.5)).toBe(2);
```

- [ ] **Step 3: Ejecutar y comprobar que falla**

Run: `cd web && npx vitest run`
Expected: FAIL (funciones no definidas)

- [ ] **Step 4: Implementar `simulador.ts` y `datos.ts`** con las firmas de Interfaces.

- [ ] **Step 5: Ejecutar los tests y el build**

Run: `cd web && npx vitest run && npx vite build`
Expected: tests PASS; build sin errores en `web/dist/`

- [ ] **Step 6: Workflow de CI** `.github/workflows/pages.yml`: en push a `main` y en
  `workflow_dispatch`, `npm ci`, `npx vitest run`, `npx vite build` en `web/`, y despliegue con
  `actions/upload-pages-artifact` + `actions/deploy-pages`. En pull requests y en la rama
  `rediseno-3d`, solo test y build (sin desplegar).

- [ ] **Step 7: Commit** (`web/` sin `node_modules` ni `dist`, que van al `.gitignore`)

```bash
git add web .github/workflows/pages.yml .gitignore
git commit -m "Proyecto web, simulador en TypeScript y workflow de Pages"
```

---

### Task 3: Enrutador, plantilla de sección y navegación

**Files:**
- Create: `web/src/rutas.ts`, `web/src/etapas.ts`, `web/src/plantilla/seccion.ts`,
  `web/src/plantilla/navegacion.ts`, `web/src/plantilla/transiciones.ts`, `web/src/estilos/seccion.css`
- Test: `web/src/rutas.test.ts`, `web/src/plantilla/seccion.test.ts` (jsdom)

**Interfaces:**
- Consumes: `cargar`, `SELLOS`, `ErrorDatos` (Tarea 2).
- Produces:
  - `type Ruta = {tipo: "inicio"} | {tipo: "etapa", n: 1|2|3|4|5|6|7|8} | {tipo: "metodo"} | {tipo: "proyecto"}`;
    `leerRuta(hash: string): Ruta` (cualquier hash inválido → inicio); `irA(r: Ruta): void`.
  - `interface Etapa { n: number; slug: string; titulo: string; conclusion: string; fondo: string;
    cifras(d): Cifra[]; render(cuerpo: HTMLElement): Promise<void> }` y `ETAPAS: Etapa[]` (8 +
    Método) en `etapas.ts`. Títulos: 1 Visión general · 2 Calidad · 3 Exploración ·
    4 Detección · comparación · 5 Detección · puntuación · 6 Explicabilidad · 7 Priorización ·
    8 Simulador · Método.
  - `montarSeccion(raiz: HTMLElement, e: Etapa): Promise<void>`: cabecera a pantalla completa
    (número en mono, título, conclusión, sellos), cifras, cuerpo, `<details>` de metodología, y pie
    con anterior/siguiente.
  - `montarNavegacion(raiz)`: riel de 9 puntos (barra inferior en < 768 px), barra de progreso,
    teclado (← → entre etapas, Esc a inicio).
  - `transicion(de: Ruta, a: Ruta, opciones: {desdeNodo?: DOMRect}): Promise<void>` con GSAP y
    respeto de `prefers-reduced-motion`.

- [ ] **Step 1: Tests que fallan**

```ts
expect(leerRuta("#/etapa/6")).toEqual({tipo: "etapa", n: 6});
expect(leerRuta("#/etapa/42")).toEqual({tipo: "inicio"});
expect(leerRuta("#/metodo")).toEqual({tipo: "metodo"});
expect(leerRuta("")).toEqual({tipo: "inicio"});
// seccion.test.ts: con cargar simulado que lanza ErrorDatos("calidad"),
// montarSeccion pinta un aviso con el texto textos.errorDatos y no lanza.
```

- [ ] **Step 2: Ejecutar** `cd web && npx vitest run` → FAIL

- [ ] **Step 3: Implementar** las cuatro piezas; las etapas en este paso tienen `render` vacío,
  salvo la cabecera y las cifras.

- [ ] **Step 4: Ejecutar** `npx vitest run` → PASS; `npx vite` y comprobar en el navegador que
  `#/etapa/6` carga directo, ← → navegan y Esc vuelve a la portada (todavía vacía).

- [ ] **Step 5: Commit** «Enrutador, plantilla de sección y navegación»

---

### Task 4: Gráficos tematizados y etapas 1–2

**Files:**
- Create: `web/src/graficos/tema.ts`, `web/src/graficos/comunes.ts`
- Create: `web/src/etapas/e1-vision.ts`, `web/src/etapas/e2-calidad.ts`
- Test: `web/src/etapas/e1-e2.test.ts` (jsdom)

**Interfaces:**
- Consumes: `Etapa`, `cargar` (Tareas 2–3).
- Produces: en `comunes.ts`, `grafGanancia(curva, {corte?, banda?})`, `grafBarrasH(filas)`,
  `grafEmbudo(etapas)`, `grafHistograma(...)`, `tablaSobria(cabecera, filas)`; todas devuelven
  `HTMLElement`. `tema.ts` exporta las opciones comunes de Plot (fondo transparente, rejilla
  tenue, serie principal en blanco o cian, azar en gris discontinuo).
- Contenido: el de `views/1_dashboard.py` y la pestaña «Auditoría y depuración» de
  `views/2_calidad_datos.py` (lectura de cifras, ausencias, redundancia, embudo, pasos del
  pipeline, tabla de sensores con filtro por estado y búsqueda).

- [ ] **Step 1: Test que falla:** la etapa 1 muestra «1.567», «104» y «32 %»; la etapa 2 muestra
  «590 → 265» y, filtrando por «Redundante», «171» sensores.
- [ ] **Step 2: Ejecutar** → FAIL
- [ ] **Step 3: Implementar** gráficos y las dos etapas.
- [ ] **Step 4: Ejecutar** → PASS; revisión visual en `npx vite`.
- [ ] **Step 5: Commit** «Gráficos y etapas 1–2»

---

### Task 5: Etapa 3 (Exploración) con PCA 3D en Three.js

**Files:**
- Create: `web/src/etapas/e3-exploracion.ts`, `web/src/tres/nube-pca.ts`
- Test: `web/src/etapas/e3.test.ts`

**Interfaces:**
- Consumes: `exploracion.json` (Tarea 1), `comunes.ts` (Tarea 4).
- Produces: `montarNubePCA(el: HTMLElement, pca3: number[][], y: number[], varianza: number[]): () => void`
  (devuelve la función de limpieza; puntos normales en `NAVY_SOFT`, anómalos en blanco con halo;
  arrastrar para girar; sin WebGL → mensaje y la PCA 2D).
- Contenido: el de `src/vistas/exploracion.py`: PCA 2D, PCA 3D con el sello «Añadida en la
  demo», DBSCAN con su tabla, FCM con el sello «Histórico TFM», FPC frente a 1/c y la conclusión.

- [ ] **Step 1: Test que falla:** se ven «13 de 104», «Histórico TFM», «Añadida en la demo» y
  «8,5 %».
- [ ] **Step 2–4:** ejecutar (FAIL), implementar, ejecutar (PASS) y revisar en el navegador.
- [ ] **Step 5: Commit** «Etapa 3: Exploración»

---

### Task 6: Etapas 4, 5 y 6

**Files:**
- Create: `web/src/etapas/e4-comparacion.ts`, `web/src/etapas/e5-puntuacion.ts`,
  `web/src/etapas/e6-explicabilidad.ts`
- Test: `web/src/etapas/e4-e6.test.ts`

**Interfaces:**
- Consumes: `deteccion.json`, `unidades.json`, `explicabilidad.json`, `shap_local.json`.
- Produces: `consultaUnidad(id: number): FichaUnidad` (posición, score, percentil, nivel, acción,
  clase real, fecha, ausencias) en `e5-puntuacion.ts`, reutilizada por la etapa 6.
- Contenido: el de `views/3_deteccion.py`, `views/3b_puntuacion.py` y `views/4_explicabilidad.py`
  (incluidos los filtros del ranking, la consulta individual y el SHAP local de cualquier unidad,
  con el caso 634 por defecto).

- [ ] **Step 1: Tests que fallan:** etapa 4 con 4 detectores y la fila del autoencoder con el
  sello «Histórico TFM»; etapa 5 con el filtro «Solo anómalas» → «104 unidades»;
  `consultaUnidad(0)` y `consultaUnidad(1566)` sin error; etapa 6 con la unidad 634 por defecto y
  `sensor_199` entre sus indicios.
- [ ] **Step 2–4:** FAIL → implementar → PASS → revisión visual.
- [ ] **Step 5: Commit** «Etapas 4–6»

---

### Task 7: Etapas 7, 8, Método y «Sobre el proyecto»

**Files:**
- Create: `web/src/etapas/e7-priorizacion.ts`, `web/src/etapas/e8-simulador.ts`,
  `web/src/etapas/metodo.ts`, `web/src/proyecto.ts`
- Test: `web/src/etapas/e7-metodo.test.ts`

**Interfaces:**
- Consumes: `priorizacion.json`, `simulador.json`, `metodo.json`, funciones de `simulador.ts`.
- Contenido: el de `views/5_priorizacion.py` (pirámide de niveles con umbrales P ≥ 98 / ≥ 90 /
  ≥ 75 / < 75), `views/6_simulador.py` (control de % inspeccionado, ratio de coste, matriz de
  unidades, curva con banda del azar, tabla de sensibilidad) y `views/7_metodo.py` (tabla de
  contraste completa). «Sobre el proyecto» con huecos marcados `[[pendiente: …]]` para el
  contenido de la usuaria (§9 del spec).

- [ ] **Step 1: Tests que fallan:** simulador al 20 % → «314» unidades y al 50 % → «784»; ratio
  10 → «12,7 %»; Método → «63 de 63».
- [ ] **Step 2–4:** FAIL → implementar → PASS → revisión visual.
- [ ] **Step 5: Commit** «Etapas 7–8, Método y Sobre el proyecto»

---

### Task 8: Portada con el menú 3D

**Files:**
- Create: `web/src/portada/escena.ts`, `web/src/portada/nodos.ts`, `web/src/portada/flujo.ts`,
  `web/src/portada/etiquetas.ts`, `web/src/portada/respaldo.ts`, `web/src/estilos/portada.css`
- Test: `web/src/portada/respaldo.test.ts`

**Interfaces:**
- Consumes: `ETAPAS`, `irA`, `transicion`, `unidades.json`.
- Produces: `montarPortada(raiz: HTMLElement): () => void`.
  - Disposición de nodos (coordenadas a criterio): 1 → 2 en línea; 3 como rama que sube y vuelve
    a 2; 4 con cuatro módulos que convergen en 5; 6; 7 (pirámide de cuatro niveles); 8. Método:
    esfera holográfica en el centro, por encima, conectada a todo.
  - `flujo.ts`: partículas que recorren las curvas; cada una es una unidad real en orden temporal
    y, a partir del nodo 7, toma el color de su nivel.
  - Bloom suave (`UnrealBloomPass` con intensidad moderada), cristal (`MeshPhysicalMaterial` con
    transmisión; plan B si no llega a 60 fps), etiquetas HTML con número, nombre y cifra clave.
  - Fondo: `<video>` silenciado en bucle con póster; solo el póster si hay `prefers-reduced-motion`.
  - Respaldo (`respaldo.ts`): sin WebGL, o por debajo de 768 px, imagen fija + lista vertical de
    etapas con los mismos enlaces.

- [ ] **Step 1: Test que falla:** con `WebGLRenderingContext` ausente en jsdom, `montarPortada`
  pinta la lista de 9 enlaces (`#/etapa/1` … `#/etapa/8`, `#/metodo`) y no lanza.
- [ ] **Step 2: Ejecutar** → FAIL
- [ ] **Step 3: Implementar** la escena y el respaldo; clic o Enter en un nodo → `transicion` con
  la cámara entrando en el cubo.
- [ ] **Step 4: Verificar:** `npx vitest run` → PASS; en el navegador: 60 fps en escritorio
  (panel de rendimiento), hover, clic, teclado, y el respaldo a 375 px.
- [ ] **Step 5: Commit** «Portada con menú 3D»

---

### Task 9: Imágenes y vídeo (Higgsfield y Canva)

**Files:**
- Create: `docs/guia-visual.md` (guía de estilo de prompts y registro de cada pieza: herramienta,
  prompt, fecha, coste)
- Create: `web/scripts/optimizar-imagenes.mjs`
- Create: `web/public/media/` (portada `.webp`, vídeo `.mp4`/`.webm`, 10 fondos `.webp`,
  `og.jpg`)

**Interfaces:**
- Produces: archivos con los nombres que usa `ETAPAS[].fondo`: `fondo-1.webp` … `fondo-8.webp`,
  `fondo-metodo.webp`, `fondo-proyecto.webp`, `portada.webp`, `portada.mp4`, `portada.webm`,
  `og.jpg`.

- [ ] **Step 1: Coste de Higgsfield.** Estimar con `estimate_image_cost` y
  `estimate_video_cost` (2–3 imágenes de portada + 1 vídeo de 5–8 s) y presentárselo a la
  usuaria. **Parar hasta su visto bueno.**
- [ ] **Step 2: Generar la portada** en Higgsfield con la guía de estilo de §7 del spec; la
  usuaria elige una variante.
- [ ] **Step 3: Generar el vídeo** a partir de la variante elegida (luz que fluye, acercamiento
  lento). Revisión de la usuaria.
- [ ] **Step 4: Generar en Canva los 10 fondos** con la portada como referencia y los motivos de §7;
  revisión de la usuaria. Componer en Canva la vista previa 1200×630 con el título.
- [ ] **Step 5: Optimizar** con `node web/scripts/optimizar-imagenes.mjs` (WebP ≤ 300 KB a
  2560 px; vídeo ≤ 4 MB). Comprobar los tamaños.
- [ ] **Step 6: Commit** «Imágenes y vídeo de la web»

---

### Task 10: Pulido, verificación y publicación

**Files:**
- Modify: `web/index.html` (metaetiquetas, Open Graph con `og.jpg`, favicon)
- Modify: `README.md` (enlace a la web, cómo regenerar los datos y cómo desplegar)

- [ ] **Step 1: Verificación completa.** `pytest -q` y `npx vitest run` en verde; `npx vite build`
  y `npx vite preview` con revisión en el navegador a 1360 px y 375 px: transiciones, reduced
  motion, teclado, contraste AA, enlaces profundos y peso de la primera vista (≤ 1,5 MB sin vídeo,
  en el panel de red).
- [ ] **Step 2: Revisión de la rama completa** por un revisor nuevo.
- [ ] **Step 3: Visto bueno de la usuaria para publicar. Parar hasta tenerlo.**
- [ ] **Step 4: Publicar:** fusionar `rediseno-3d` en `main`, `git push`, guiar a la usuaria para
  activar Pages (Settings → Pages → «GitHub Actions») y comprobar que
  `https://bet1094.github.io/sidpa-demo/` carga, incluidos `#/etapa/6` y la vista previa del enlace.
