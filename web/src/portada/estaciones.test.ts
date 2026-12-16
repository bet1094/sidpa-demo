import { describe, expect, it } from "vitest";
import { ESTACIONES, IMAGEN, encuadre, modoPortada } from "./estaciones";

const dentro = ([x0, y0, x1, y1]: number[]) => x0 >= 0 && y0 >= 0 && x1 <= IMAGEN.ancho && y1 <= IMAGEN.alto && x0 < x1 && y0 < y1;

describe("estaciones sobre la imagen de la fábrica", () => {
  it("hay una estación por cada página del recorrido (8 etapas + Método), en orden", () => {
    expect(ESTACIONES.map((e) => e.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("cada zona pulsable y cada rótulo caen dentro de la imagen", () => {
    for (const e of ESTACIONES) { expect(dentro(e.zona)).toBe(true); expect(dentro(e.rotulo)).toBe(true); }
  });
  it("las zonas pulsables no se pisan entre sí más de lo inevitable (centros distintos)", () => {
    const c = ESTACIONES.map(({ zona: [a, b, c2, d] }) => `${Math.round((a + c2) / 2)},${Math.round((b + d) / 2)}`);
    expect(new Set(c).size).toBe(9);
  });
});

describe("encuadre de la imagen en la pantalla", () => {
  it("en pantalla ancha ocupa todo el ancho, sin cortar las estaciones de los lados", () => {
    const f = encuadre(1280, 800);
    expect(f.escala).toBeCloseTo(1280 / IMAGEN.ancho, 5);
    expect(f.dx).toBe(0);
    expect(f.dy).toBeGreaterThanOrEqual(0); // sobra alto: la imagen baja y deja sitio al titular
  });
  it.each([[1366, 650], [1920, 900], [1200, 630]])("en ventanas bajas (%i × %i) ningún rótulo se corta ni sube al titular", (vw, vh) => {
    const f = encuadre(vw, vh);
    expect(IMAGEN.alto * f.escala).toBeGreaterThan(vh);
    for (const { rotulo: [, y0, , y1] } of ESTACIONES) {
      expect(y0 * f.escala + f.dy).toBeGreaterThan(60); // bajo la barra superior
      expect(y1 * f.escala + f.dy).toBeLessThan(vh);
    }
  });
  it("elige el modo compacto en móvil y pantallas estrechas o verticales", () => {
    expect(modoPortada(375, 812)).toBe("estrecha");
    expect(modoPortada(768, 1024)).toBe("estrecha");
    expect(modoPortada(1280, 800)).toBe("ancha");
    expect(modoPortada(1024, 768)).toBe("ancha");
  });
});
