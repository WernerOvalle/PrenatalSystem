export type TipoAviso = "exito" | "info";

export interface Aviso {
  id: number;
  mensaje: string;
  tipo: TipoAviso;
}

export const DURACION_AVISO_MS = 4000;
const MAXIMO = 3;

let avisos: readonly Aviso[] = [];
let siguienteId = 1;
const listeners = new Set<() => void>();
const VACIO: readonly Aviso[] = [];

function emitir(nuevos: readonly Aviso[]) {
  avisos = nuevos;
  for (const l of listeners) l();
}

export function suscribirAvisos(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function leerAvisos(): readonly Aviso[] {
  return avisos;
}

export function leerAvisosServidor(): readonly Aviso[] {
  return VACIO;
}

export function cerrarAviso(id: number): void {
  emitir(avisos.filter((a) => a.id !== id));
}

/** Muestra una confirmación breve que sobrevive al cambio de pantalla. */
export function avisar(mensaje: string, tipo: TipoAviso = "exito"): number {
  const id = siguienteId++;
  emitir([...avisos, { id, mensaje, tipo }].slice(-MAXIMO));
  return id;
}
