import { describe, expect, it } from "vitest";
import { conLimite } from "./transiciones";

describe("conLimite", () => {
  it("resuelve aunque la animación nunca termine", async () => {
    let forzada = false;
    const nunca = { then: () => {}, progress: (p: number) => { forzada = p === 1; } };
    const t0 = Date.now();
    await conLimite(nunca as never, 50);
    expect(Date.now() - t0).toBeLessThan(500);
    expect(forzada).toBe(true);
  });
});
