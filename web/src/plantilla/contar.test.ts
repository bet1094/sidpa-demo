import { describe, expect, it } from "vitest";
import { leerCifra } from "./transiciones";

describe("cifras que se animan al entrar", () => {
  it("lee el formato español", () => {
    expect(leerCifra("1.567", "es")).toEqual({ pre: "", valor: 1567, decimales: 0, post: "" });
    expect(leerCifra("8,5 %", "es")).toEqual({ pre: "", valor: 8.5, decimales: 1, post: " %" });
  });
  it("lee el formato inglés sin confundir la coma de miles con decimales", () => {
    expect(leerCifra("1,567", "en")).toEqual({ pre: "", valor: 1567, decimales: 0, post: "" });
    expect(leerCifra("8.5%", "en")).toEqual({ pre: "", valor: 8.5, decimales: 1, post: "%" });
    expect(leerCifra("2.1 ×", "en")).toEqual({ pre: "", valor: 2.1, decimales: 1, post: " ×" });
  });
  it("no anima rangos ni «N de M»", () => {
    expect(leerCifra("590 → 265", "es")).toBeNull();
    expect(leerCifra("33 of 104", "en")).toBeNull();
    expect(leerCifra("Unit 634", "en")).toBeNull();
  });
});
