import { describe, expect, it } from "vitest";
import { iconoKpi, medidor, pintarKpi } from "./kpi";

describe("iconoKpi", () => {
  it("elige el icono por lo que mide la cifra", () => {
    expect(iconoKpi("esperadas con selección aleatoria (3,1 %)").icono).toBe("dado");
    expect(iconoKpi("coste inspección : escape del TFM").icono).toBe("moneda");
    expect(iconoKpi("detectadas al 20 % inspeccionado").icono).toBe("radar");
    expect(iconoKpi("anomalías recuperadas con SIDPA (31,7 %)").icono).toBe("radar");
    expect(iconoKpi("sensores tras la depuración").icono).toBe("sensor");
    expect(iconoKpi("unidades fabricadas").icono).toBe("oblea");
    expect(iconoKpi("anomalías reales (6,6 %)").icono).toBe("alerta");
    expect(iconoKpi("indicadores que coinciden").icono).toBe("check");
  });
  it("lo que se compara con el azar no es «azar»: se lleva el icono de lo que mide", () => {
    expect(iconoKpi("anomalías adicionales frente al azar").icono).toBe("radar");
    expect(iconoKpi("rendimiento frente al azar (lift)").icono).toBe("comparacion");
    expect(iconoKpi("la línea base del azar").icono).toBe("comparacion");
    expect(iconoKpi("inspeccionadas que resultan anómalas").icono).toBe("diana");
  });
  it("lo más específico gana a «sensor» o «anomalía»", () => {
    expect(iconoKpi("de las anomalías, inspeccionando el 20 %").icono).toBe("radar");
    expect(iconoKpi("sensores con alguna ausencia").icono).toBe("datos");
    expect(iconoKpi("pares de sensores redundantes").icono).toBe("calidad");
    expect(iconoKpi("sensores constantes").icono).toBe("calidad");
    expect(iconoKpi("sensor con más influencia media").icono).toBe("explicabilidad");
    expect(iconoKpi("unidades en nivel Crítico").icono).toBe("priorizacion");
    expect(iconoKpi("versión de SHAP de esta demo").icono).toBe("codigo");
  });
  it("cada icono tiene una animación propia y hay un icono por defecto", () => {
    expect(iconoKpi("esperadas con selección aleatoria").anim).toBe("rebote");
    expect(iconoKpi("detectadas al 20 %").anim).toBe("radar");
    expect(iconoKpi("algo sin relación").icono).toBe("diana");
  });
});

describe("medidor", () => {
  it("convierte un porcentaje del valor en la fracción de la barra", () => {
    expect(medidor("32 %")).toBeCloseTo(0.32);
    expect(medidor("6,6 %")).toBeCloseTo(0.066);
    expect(medidor("130 %")).toBe(1);
  });
  it("no pinta barra si el valor no es un porcentaje", () => {
    expect(medidor("1.567")).toBeNull();
    expect(medidor("Isolation Forest")).toBeNull();
  });
});

describe("pintarKpi", () => {
  it("monta icono animado (decorativo), valor, etiqueta y barra si es porcentaje", () => {
    const el = pintarKpi({ valor: "32 %", etiqueta: "detectadas al 20 % inspeccionado" }, "cifra");
    const ic = el.querySelector(".kpi-icono")!;
    expect(ic.getAttribute("data-anim")).toBe("radar");
    expect(ic.getAttribute("aria-hidden")).toBe("true");
    expect(el.querySelector(".cifra-valor")!.textContent).toBe("32 %");
    expect(el.querySelector(".cifra-etiqueta")!.textContent).toBe("detectadas al 20 % inspeccionado");
    expect((el.querySelector(".kpi-barra i") as HTMLElement).style.width).toBe("32%");
  });
  it("marca los valores largos (texto) para que quepan en la tarjeta", () => {
    expect(pintarKpi({ valor: "Isolation Forest", etiqueta: "motor de puntuación" }, "cifra").classList.contains("kpi-largo")).toBe(true);
    expect(pintarKpi({ valor: "1.567", etiqueta: "unidades puntuadas" }, "cifra").classList.contains("kpi-largo")).toBe(false);
  });
  it("respeta un icono fijado a mano", () => {
    const el = pintarKpi({ valor: "5 × 3", etiqueta: "validación cruzada", icono: "comparacion" }, "cifra");
    expect(el.querySelector(".kpi-icono")!.getAttribute("data-icono")).toBe("comparacion");
  });
});

describe("tarjetas con emoji para leer en 5 segundos", () => {
  it("con emoji: lo pone junto a la cifra, sin icono animado, y añade la línea técnica en gris", async () => {
    const { pintarKpi } = await import("./kpi");
    const c = pintarKpi({ valor: "28", etiqueta: "sensores descartados", emoji: "📡", detalle: "más del 50 % ausente" }, "lectura");
    const e = c.querySelector(".kpi-emoji")!;
    expect(e.textContent).toBe("📡");
    expect(e.getAttribute("aria-hidden")).toBe("true");
    expect(c.querySelector("svg")).toBeNull();
    expect(c.querySelector(".kpi-detalle")?.textContent).toBe("más del 50 % ausente");
    expect(c.firstElementChild).toBe(e);
  });
  it("lo destacado se marca con la clase destacada (celeste), nunca con alerta naranja", async () => {
    const { pintarKpi } = await import("./kpi");
    const c = pintarKpi({ valor: "13 de 104", etiqueta: "x", emoji: "⚠️", alerta: true }, "lectura");
    expect(c.classList.contains("destacada")).toBe(true);
    expect(c.classList.contains("alerta")).toBe(false);
  });
  it("la barra de porcentaje también entiende el formato inglés", async () => {
    const { medidor } = await import("./kpi");
    expect(medidor("8.5%")).toBeCloseTo(0.085);
    expect(medidor("32 %")).toBeCloseTo(0.32);
  });
});
