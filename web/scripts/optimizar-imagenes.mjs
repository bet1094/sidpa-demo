// Genera public/media/*.webp y og.jpg a partir de docs/media_fuente/.
// - portada.webp: la fábrica 3D (docs/media_fuente/portada-fabrica.webp), desenfocada y oscurecida:
//   trae rótulos incrustados en inglés que no deben leerse ni competir con las etiquetas de la escena 3D.
// - fondo-2/4/7: los fondos de Canva si están descargados en docs/media_fuente/
//   (fondo-2-calidad.jpg|png, fondo-4-deteccion.jpg|png, fondo-7-priorizacion.jpg|png);
//   si faltan, una variante provisional de la portada (otro encuadre y otro tono). fondo-5 reutiliza fondo-4.
// - fondo-1, fondo-metodo, fondo-proyecto: encuadres y tonos de la portada.
// - fondo-3, fondo-6, fondo-8: fondos generativos en código (sin texto, sin IA).
// - ilustracion-camara.webp, ilustracion-cabezal.webp: dibujos de despiece (línea negra sobre blanco) pasados a
//   línea cian clara sobre transparente, para el fondo oscuro de la web.
// - og.jpg: vista previa 1200×630 compuesta aquí con el título (texto puesto en código, no por IA).
// Uso: node scripts/optimizar-imagenes.mjs   (desde web/)
import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const aqui = dirname(fileURLToPath(import.meta.url));
const FUENTE = resolve(aqui, "../../docs/media_fuente");
const DESTINO = resolve(aqui, "../public/media");
const LIMITE = 300 * 1024;
const ANCHO = 1920; // la fuente mide 1920 px: no se amplía
const ALTO = 1080;
const portada = resolve(FUENTE, "portada-canva-v1.jpg"); // base de los fondos derivados y de og.jpg
const fabrica = resolve(FUENTE, "portada-fabrica.webp");

const buscar = (base) => ["jpg", "jpeg", "png", "webp"].map((x) => resolve(FUENTE, `${base}.${x}`)).find(existsSync);

/** Guarda en WebP bajando la calidad hasta quedar por debajo del límite. */
async function guardarWebp(img, nombre) {
  for (const q of [82, 76, 70, 64, 58, 52]) {
    const buf = await img.clone().webp({ quality: q, effort: 6 }).toBuffer();
    if (buf.length <= LIMITE) { await sharp(buf).toFile(resolve(DESTINO, nombre)); return { nombre, kb: Math.round(buf.length / 1024), q }; }
  }
  throw new Error(`${nombre} no baja de 300 KB`);
}

/** Encuadre (zoom y centro relativos) y tono de la portada. */
function variante({ zoom = 1, cx = 0.5, cy = 0.5, brillo = 1, sat = 1, tono = 0, voltear = false }) {
  const w = Math.round(ANCHO / zoom), h = Math.round(ALTO / zoom);
  const left = Math.max(0, Math.min(ANCHO - w, Math.round(cx * ANCHO - w / 2)));
  const top = Math.max(0, Math.min(ALTO - h, Math.round(cy * ALTO - h / 2)));
  let img = sharp(portada).resize(ANCHO, ALTO, { fit: "cover" }).extract({ left, top, width: w, height: h }).resize(ANCHO, ALTO);
  if (voltear) img = img.flop();
  return img.modulate({ brightness: brillo, saturation: sat, hue: tono });
}

/** Generador pseudoaleatorio con semilla (las imágenes son idénticas en cada ejecución). */
function azar(semilla) { let s = semilla >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

const lienzo = (cuerpo) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">
<defs><radialGradient id="g" cx="62%" cy="38%" r="75%"><stop offset="0" stop-color="#18365a"/><stop offset=".55" stop-color="#0b1a2c"/><stop offset="1" stop-color="#050b14"/></radialGradient>
<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<rect width="100%" height="100%" fill="url(#g)"/>${cuerpo}</svg>`);

function nubePuntos() { // etapa 3: nube de proyección, las anómalas mezcladas
  const r = azar(3); let s = "";
  for (let i = 0; i < 1400; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * 520;
    const x = 1180 + Math.cos(a) * d * 1.5, y = 470 + Math.sin(a) * d * 0.75;
    const anom = r() < 0.066;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${anom ? 3.4 : 1.8}" fill="${anom ? "#e8f6ff" : "#4f86c0"}" opacity="${anom ? 0.9 : 0.45}"/>`;
  }
  return lienzo(`<g filter="url(#b)" opacity=".5"><ellipse cx="1180" cy="470" rx="640" ry="300" fill="#2a6aa8" opacity=".25"/></g>${s}`);
}

function barras() { // etapa 6: contribuciones que empujan a uno y otro lado
  const r = azar(6); let s = ""; const x0 = 1150;
  for (let i = 0; i < 26; i++) {
    const y = 120 + i * 34, v = (r() - 0.38) * 620 * Math.exp(-i / 14);
    const x = v >= 0 ? x0 : x0 + v, w = Math.abs(v);
    s += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="16" rx="3" fill="${v >= 0 ? "#f2a14c" : "#7fd8ff"}" opacity="${(0.75 - i * 0.022).toFixed(2)}"/>`;
  }
  return lienzo(`<line x1="${x0}" y1="90" x2="${x0}" y2="1010" stroke="#7fd8ff" stroke-opacity=".35" stroke-width="2"/>${s}`);
}

function matriz() { // etapa 8: matriz de unidades con un barrido de inspección
  const r = azar(8); let s = ""; const lado = 22, paso = 28, cols = 46, filas = 24, x0 = 560, y0 = 210;
  const niveles = ["#F2551A", "#F2A14C", "#9C8A7A", "#44709E"];
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
    const i = f * cols + c, p = i / (cols * filas);
    const color = p < 0.02 ? niveles[0] : p < 0.1 ? niveles[1] : p < 0.25 ? niveles[2] : niveles[3];
    const op = p < 0.3 ? 0.85 : 0.16 + r() * 0.08;
    s += `<rect x="${x0 + c * paso}" y="${y0 + f * paso}" width="${lado}" height="${lado}" rx="4" fill="${color}" opacity="${op.toFixed(2)}"/>`;
  }
  return lienzo(`${s}<rect x="${x0 - 20}" y="${y0 - 20}" width="${cols * paso + 34}" height="${filas * paso + 34}" rx="18" fill="none" stroke="#7fd8ff" stroke-opacity=".25"/>`);
}

async function og() {
  const fondo = await sharp(portada).resize(1200, 630, { fit: "cover", position: "centre" }).modulate({ brightness: 0.72 }).toBuffer();
  const velo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#070F1A" stop-opacity=".92"/><stop offset=".6" stop-color="#070F1A" stop-opacity=".35"/><stop offset="1" stop-color="#070F1A" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#v)"/></svg>`);
  const texto = (t, fuente, _f, w) => sharp({ text: { text: t, font: fuente, rgba: true, width: w, dpi: 72 } }).png().toBuffer();
  const titulo = await texto('<span foreground="#E8EEF6" size="120pt" letter_spacing="12000">SIDPA</span>', "Segoe UI Light", null, 700);
  const sub = await texto('<span foreground="#C9D6E6" size="30pt">Detección y priorización de anomalías\nen la fabricación de semiconductores</span>', "Segoe UI", null, 760);
  const pie = await texto('<span foreground="#7FD8FF" size="17pt" letter_spacing="3000">TRABAJO FIN DE MÁSTER · DATOS SECOM (UCI)</span>', "Segoe UI", null, 760);
  await sharp(fondo).composite([{ input: velo }, { input: titulo, left: 72, top: 150 }, { input: sub, left: 76, top: 330 }, { input: pie, left: 76, top: 500 }])
    .jpeg({ quality: 84, mozjpeg: true }).toFile(resolve(DESTINO, "og.jpg"));
  return { nombre: "og.jpg", kb: Math.round(statSync(resolve(DESTINO, "og.jpg")).size / 1024) };
}

/** Dibujo de línea negra sobre blanco → línea cian clara con fondo transparente (estilo plano técnico). */
async function lineasClaras(origen, nombre) {
  const alfa = await sharp(origen).greyscale().normalise().negate().linear(1.25, -20).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const { width, height } = alfa.info;
  const color = await sharp({ create: { width, height, channels: 3, background: "#CDEBFF" } }).raw().toBuffer();
  const buf = await sharp(color, { raw: { width, height, channels: 3 } }).joinChannel(alfa.data, { raw: { width, height, channels: 1 } })
    .png().toBuffer();
  const img = sharp(buf).trim({ threshold: 1 });
  for (const q of [86, 80, 72, 64]) {
    const out = await img.clone().webp({ quality: q, alphaQuality: 90, effort: 6 }).toBuffer();
    if (out.length <= LIMITE) { await sharp(out).toFile(resolve(DESTINO, nombre)); return { nombre, kb: Math.round(out.length / 1024), q }; }
  }
  throw new Error(`${nombre} no baja de 300 KB`);
}

const informe = [];
for (const [fuente, destino] of [["sensor-camara-vision.png", "ilustracion-camara.webp"], ["sensor-cabezal-optico.webp", "ilustracion-cabezal.webp"]]) {
  if (existsSync(resolve(FUENTE, fuente))) informe.push(await lineasClaras(resolve(FUENTE, fuente), destino));
}
informe.push(await guardarWebp(sharp(existsSync(fabrica) ? fabrica : portada).resize(ANCHO, ALTO, { fit: "cover" })
  .blur(existsSync(fabrica) ? 7 : 0.3).modulate({ brightness: 0.78, saturation: 0.9 }), "portada.webp"));
informe.push(await guardarWebp(variante({ zoom: 1.15, cx: 0.42, brillo: 0.9 }), "fondo-1.webp"));
informe.push(await guardarWebp(variante({ zoom: 1.6, cx: 0.62, cy: 0.42, brillo: 0.85, sat: 0.8, tono: 18 }), "fondo-metodo.webp"));
informe.push(await guardarWebp(variante({ zoom: 1.3, cx: 0.3, cy: 0.55, brillo: 0.8, sat: 0.7, voltear: true }), "fondo-proyecto.webp"));
const canva = { "fondo-2": ["fondo-2-calidad", { zoom: 1.45, cx: 0.25, cy: 0.6, brillo: 0.85, tono: -12 }],
  "fondo-4": ["fondo-4-deteccion", { zoom: 1.35, cx: 0.7, cy: 0.5, brillo: 0.85, tono: 10 }],
  "fondo-7": ["fondo-7-priorizacion", { zoom: 1.5, cx: 0.55, cy: 0.62, brillo: 0.85, tono: 28, sat: 1.1 }] };
for (const [dest, [base, provisional]] of Object.entries(canva)) {
  const f = buscar(base);
  const img = f ? sharp(f).resize(ANCHO, ALTO, { fit: "cover", withoutEnlargement: false }) : variante(provisional);
  informe.push({ ...(await guardarWebp(img, `${dest}.webp`)), origen: f ? "Canva" : "provisional (portada)" });
}
informe.push(await guardarWebp(sharp(resolve(DESTINO, "fondo-4.webp")).flop().modulate({ brightness: 0.95, hue: 20 }), "fondo-5.webp"));
informe.push(await guardarWebp(sharp(nubePuntos()), "fondo-3.webp"));
informe.push(await guardarWebp(sharp(barras()), "fondo-6.webp"));
informe.push(await guardarWebp(sharp(matriz()), "fondo-8.webp"));
informe.push(await og());
console.table(informe);
const grandes = informe.filter((i) => i.kb > 300);
if (grandes.length) { console.error("Superan 300 KB:", grandes); process.exit(1); }
