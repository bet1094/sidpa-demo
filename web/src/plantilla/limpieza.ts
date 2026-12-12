// Funciones de limpieza (escenas 3D, observadores) de la sección visible; se ejecutan al salir.
let pendientes: (() => void)[] = [];
export function registrarLimpieza(f: () => void) { pendientes.push(f); }
export function limpiarSeccion() { pendientes.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); pendientes = []; }
