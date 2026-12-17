import { describe, expect, it } from "vitest";

describe("selector de idioma ES | EN en la barra superior", () => {
  it("muestra ES y EN, marca el actual y cada enlace lleva a la misma página en ese idioma", async () => {
    history.replaceState(null, "", "/sidpa-demo/#/etapa/3");
    const { montarNavegacion } = await import("./navegacion");
    const raiz = document.createElement("div");
    montarNavegacion(raiz);
    const enlaces = [...raiz.querySelectorAll<HTMLAnchorElement>(".selector-idioma a")];
    expect(enlaces.map((a) => a.textContent)).toEqual(["ES", "EN"]);
    expect(enlaces[0].getAttribute("aria-current")).toBe("true");
    expect(enlaces[1].hreflang).toBe("en");
    expect(new URL(enlaces[1].href).searchParams.get("lang")).toBe("en");
    expect(new URL(enlaces[1].href).hash).toBe("#/etapa/3");
  });
});
