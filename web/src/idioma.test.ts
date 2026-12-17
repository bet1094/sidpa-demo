import { afterEach, describe, expect, it } from "vitest";
import { detectarIdioma, enlaceIdioma } from "./idioma";

const nav = (langs: string[]) => ({ languages: langs, language: langs[0] }) as unknown as Navigator;
afterEach(() => localStorage.clear());

describe("idioma de la web", () => {
  it("el enlace ?lang=en manda sobre todo lo demás (para compartir la versión en inglés)", () => {
    localStorage.setItem("sidpa-idioma", "es");
    expect(detectarIdioma("?lang=en", nav(["es-ES"]))).toBe("en");
    expect(detectarIdioma("?lang=es", nav(["en-US"]))).toBe("es");
  });
  it("si no hay enlace, recuerda la elección anterior", () => {
    localStorage.setItem("sidpa-idioma", "en");
    expect(detectarIdioma("", nav(["es-ES"]))).toBe("en");
  });
  it("la primera vez sigue al navegador: español si lo habla, si no inglés", () => {
    expect(detectarIdioma("", nav(["es-AR", "en"]))).toBe("es");
    expect(detectarIdioma("", nav(["en-GB"]))).toBe("en");
    expect(detectarIdioma("", nav(["de-DE", "es"]))).toBe("es");
    expect(detectarIdioma("", nav(["fr-FR"]))).toBe("en");
  });
  it("ignora valores raros en el enlace", () => {
    expect(detectarIdioma("?lang=xx", nav(["es"]))).toBe("es");
  });
  it("el enlace para cambiar de idioma conserva la página en la que se está", () => {
    expect(enlaceIdioma("en", "https://bet1094.github.io/sidpa-demo/#/etapa/3")).toBe("https://bet1094.github.io/sidpa-demo/?lang=en#/etapa/3");
    expect(enlaceIdioma("es", "https://bet1094.github.io/sidpa-demo/?lang=en#/proyecto")).toBe("https://bet1094.github.io/sidpa-demo/?lang=es#/proyecto");
  });
});
