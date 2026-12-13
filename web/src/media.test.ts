import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ETAPAS } from "./etapas";

const media = (f: string) => resolve(__dirname, "../public/media", f);
const LIMITE = 300 * 1024;

describe("imágenes de la web", () => {
  const archivos = [...ETAPAS.map((e) => `${e.fondo}.webp`), "fondo-proyecto.webp", "portada-fabrica.webp", "og.jpg"];
  it.each(archivos)("%s existe y pesa ≤ 300 KB", (f) => {
    expect(existsSync(media(f)), f).toBe(true);
    expect(statSync(media(f)).size).toBeLessThanOrEqual(LIMITE);
  });
});
