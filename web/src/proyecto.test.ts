import { describe, expect, it, vi } from "vitest";
import { ErrorDatos } from "./datos";
import { textos } from "./textos";

const fallar = { activo: false };
vi.mock("./datos", async (orig) => {
  const real = await orig<typeof import("./datos")>();
  const { datosLocales } = await import("./test-datos");
  return { ...real, cargar: async (n: string) => { if (fallar.activo) throw new real.ErrorDatos(n); return datosLocales(n); } };
});

describe("Sobre el proyecto", () => {
  it("su título puede recibir el foco", async () => {
    fallar.activo = false;
    const el = document.createElement("div");
    await (await import("./proyecto")).montarProyecto(el);
    expect(el.querySelector("h1")?.getAttribute("tabindex")).toBe("-1");
  });
  it("muestra un aviso legible si los datos no cargan", async () => {
    fallar.activo = true;
    const espia = vi.spyOn(console, "error").mockImplementation(() => {});
    const el = document.createElement("div");
    await expect((await import("./proyecto")).montarProyecto(el)).resolves.toBeUndefined();
    expect(el.querySelector(".aviso")?.textContent).toBe(textos.errorDatos);
    espia.mockRestore();
    fallar.activo = false;
  });
  it("no pinta nada si ya se ha navegado a otra vista", async () => {
    const el = document.createElement("div");
    await (await import("./proyecto")).montarProyecto(el, () => false);
    expect(el.childElementCount).toBe(0);
  });
});
void ErrorDatos;
