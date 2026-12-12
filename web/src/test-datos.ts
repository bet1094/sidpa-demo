// Utilidad de pruebas: sirve los JSON de public/data sin red.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
export function datosLocales(nombre: string) {
  return JSON.parse(readFileSync(resolve(__dirname, "../public/data", `${nombre}.json`), "utf-8"));
}
