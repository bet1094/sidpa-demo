import { describe, expect, it } from "vitest";
import { hashDe, leerRuta } from "./rutas";

describe("rutas", () => {
  it("lee etapas válidas", () => {
    expect(leerRuta("#/etapa/6")).toEqual({ tipo: "etapa", n: 6 });
    expect(leerRuta("#/etapa/1")).toEqual({ tipo: "etapa", n: 1 });
  });
  it("lleva los hashes inválidos a la portada", () => {
    expect(leerRuta("#/etapa/42")).toEqual({ tipo: "inicio" });
    expect(leerRuta("#/etapa/0")).toEqual({ tipo: "inicio" });
    expect(leerRuta("#/cualquier")).toEqual({ tipo: "inicio" });
    expect(leerRuta("")).toEqual({ tipo: "inicio" });
  });
  it("lee método y proyecto", () => {
    expect(leerRuta("#/metodo")).toEqual({ tipo: "metodo" });
    expect(leerRuta("#/proyecto")).toEqual({ tipo: "proyecto" });
  });
  it("hashDe es la inversa de leerRuta", () => {
    for (const h of ["#/", "#/etapa/3", "#/metodo", "#/proyecto"]) expect(hashDe(leerRuta(h))).toBe(h);
  });
});
