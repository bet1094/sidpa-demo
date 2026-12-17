import { describe, expect, it } from "vitest";
import { escalaQueEncaja } from "./titular";

const r = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height });

describe("el titular de la portada no pisa los rótulos de las estaciones", () => {
  it("si ya cabe, queda a tamaño completo", () => {
    expect(escalaQueEncaja(r(60, 80, 400, 200), [r(500, 300, 120, 60)])).toBe(1);
  });
  it("si pisa un rótulo, se achica (desde su esquina superior izquierda) hasta dejar de pisarlo", () => {
    const k = escalaQueEncaja(r(60, 80, 400, 300), [r(300, 300, 150, 60)]);
    expect(k).toBeLessThan(1);
    // con esa escala, el borde inferior queda por encima del rótulo o el derecho a su izquierda
    expect(80 + 300 * k <= 300 || 60 + 400 * k <= 300).toBe(true);
  });
  it("nunca baja del mínimo legible", () => {
    expect(escalaQueEncaja(r(60, 80, 400, 300), [r(61, 81, 10, 10)], 0.6)).toBe(0.6);
  });
});
