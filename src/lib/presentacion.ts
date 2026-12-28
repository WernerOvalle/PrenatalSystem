import type { Categoria, Cita } from "@/types";
import { esCategoria, ordenarAgenda } from "./citas";
import { aISO, hoyISO, parseFecha } from "./fecha";

/** Minúsculas y sin tildes, para que "sofia" encuentre a "Sofía". */
export function normalizarTexto(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function coincideTexto(valor: string, busqueda: string): boolean {
  const q = normalizarTexto(busqueda);
  return q === "" || normalizarTexto(valor).includes(q);
}

/** "1 cita", "3 citas". */
export function plural(n: number, singular: string, varios = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : varios}`;
}

/** Porcentaje entero entre 0 y 100; 0 cuando no hay total. */
export function porcentaje(parte: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((parte / total) * 100)));
}

/** Acepta solo fechas reales en formato yyyy-mm-dd. */
export function esFechaValida(valor: string | null | undefined): valor is string {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = parseFecha(valor);
  return d !== null && aISO(d) === valor;
}

/** Lee el `?fecha=` de la URL; si falta o no es válido, usa hoy. */
export function fechaDeParametro(valor: string | null | undefined): string {
  return esFechaValida(valor) ? valor : hoyISO();
}

export function sumarDias(iso: string, dias: number): string {
  const d = parseFecha(iso);
  if (!d) return iso;
  return aISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias));
}

const DIAS_LARGOS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

export function diaDeLaSemana(iso: string): string {
  const d = parseFecha(iso);
  return d ? DIAS_LARGOS[d.getDay()] : "";
}

/** Etiqueta relativa para fechas cercanas a hoy. */
export function etiquetaRelativa(iso: string, hoy: string = hoyISO()): string | null {
  if (iso === hoy) return "Hoy";
  if (iso === sumarDias(hoy, 1)) return "Mañana";
  if (iso === sumarDias(hoy, -1)) return "Ayer";
  return null;
}

export function esHoraValida(valor: string | null | undefined): valor is string {
  return Boolean(valor && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor));
}

/** Los teléfonos son opcionales; si se escriben, deben parecer un número real. */
export function errorTelefono(valor: string): string | null {
  const t = valor.trim();
  if (!t) return null;
  if (!/^[+\d\s().-]+$/.test(t)) return "Usa solo números en el teléfono.";
  const digitos = t.replace(/\D/g, "").length;
  if (digitos < 7 || digitos > 15) return "Escribe un teléfono de 7 a 15 dígitos.";
  return null;
}

export interface DatosFormulario {
  nombrePaciente: string;
  fecha?: string;
  hora: string;
  telefonoPaciente: string;
  telefonoFamiliar: string;
  categoria: string;
}

export type ErroresFormulario = Partial<Record<keyof DatosFormulario, string>>;

/** Validación compartida por nueva cita y nuevo ingreso. */
export function validarFormulario(
  datos: DatosFormulario,
  tipo: "cita" | "ingreso" = "cita",
): ErroresFormulario {
  const errores: ErroresFormulario = {};
  if (!datos.nombrePaciente.trim()) errores.nombrePaciente = "Escribe el nombre del paciente.";
  if (tipo === "cita" && !esFechaValida(datos.fecha)) errores.fecha = "Elige la fecha de la cita.";
  if (!esHoraValida(datos.hora)) {
    errores.hora = tipo === "cita" ? "Elige la hora de la cita." : "Anota la hora en que llegó.";
  }
  const telPaciente = errorTelefono(datos.telefonoPaciente);
  if (telPaciente) errores.telefonoPaciente = telPaciente;
  const telFamiliar = errorTelefono(datos.telefonoFamiliar);
  if (telFamiliar) errores.telefonoFamiliar = telFamiliar;
  if (!esCategoria(datos.categoria)) errores.categoria = "Elige una categoría.";
  return errores;
}

export interface DatosPaciente {
  expediente: string;
  telefonoPaciente: string;
  telefonoFamiliar: string;
}

/** Datos de contacto más recientes de un paciente ya registrado. */
export function datosDePaciente(citas: Cita[], nombre: string): DatosPaciente | null {
  const buscado = normalizarTexto(nombre);
  if (!buscado) return null;
  const previas = citas
    .filter((c) => normalizarTexto(c.nombrePaciente) === buscado)
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.fecha.localeCompare(a.fecha));
  if (previas.length === 0) return null;
  const primero = (campo: keyof DatosPaciente) =>
    previas.find((c) => c[campo]?.trim())?.[campo].trim() ?? "";
  return {
    expediente: primero("expediente"),
    telefonoPaciente: primero("telefonoPaciente"),
    telefonoFamiliar: primero("telefonoFamiliar"),
  };
}

export interface FiltroReprogramar {
  nombre?: string;
  expediente?: string;
  categoria?: Categoria | "";
  seleccionada?: string | null;
  hoy?: string;
  limite?: number;
}

/**
 * Citas que se pueden mover: primero las de hoy en adelante y luego las
 * pasadas, de la más reciente a la más antigua. La cita elegida siempre
 * aparece, aunque quede fuera del límite o de los filtros.
 */
export function citasParaReprogramar(
  citas: Cita[],
  { nombre = "", expediente = "", categoria = "", seleccionada = null, hoy = hoyISO(), limite = 6 }: FiltroReprogramar = {},
): { visibles: Cita[]; total: number } {
  const coincidencias = citas
    .filter((c) => c.estado !== "cancelado")
    .filter((c) => coincideTexto(c.nombrePaciente, nombre))
    .filter((c) => coincideTexto(c.expediente, expediente))
    .filter((c) => !categoria || c.categoria === categoria)
    .sort((a, b) => {
      const pasadaA = a.fecha < hoy;
      const pasadaB = b.fecha < hoy;
      if (pasadaA !== pasadaB) return pasadaA ? 1 : -1;
      const orden =
        a.fecha.localeCompare(b.fecha) || (a.hora ?? "99:99").localeCompare(b.hora ?? "99:99");
      return pasadaA ? -orden : orden;
    });

  const visibles = coincidencias.slice(0, limite);
  const elegida = seleccionada ? citas.find((c) => c.id === seleccionada) : undefined;
  if (elegida && !visibles.some((c) => c.id === elegida.id)) visibles.unshift(elegida);
  return { visibles, total: coincidencias.length };
}

export function validarReprogramacion(
  cita: Cita | undefined,
  fecha: string,
  hora: string,
): Partial<Record<"cita" | "fecha" | "hora", string>> {
  const errores: Partial<Record<"cita" | "fecha" | "hora", string>> = {};
  if (!cita) errores.cita = "Elige la cita que quieres mover.";
  if (!esFechaValida(fecha)) errores.fecha = "Elige la nueva fecha.";
  if (!esHoraValida(hora)) errores.hora = "Elige la nueva hora.";
  if (cita && !errores.fecha && !errores.hora && cita.fecha === fecha && cita.hora === hora) {
    errores.hora = "Elige una fecha u hora distinta a la actual.";
  }
  return errores;
}

/** Búsqueda dentro de la agenda del día. */
export function filtrarAgenda(citas: Cita[], busqueda: string): Cita[] {
  if (!busqueda.trim()) return citas;
  return citas.filter(
    (c) =>
      coincideTexto(c.nombrePaciente, busqueda) ||
      coincideTexto(c.expediente, busqueda) ||
      coincideTexto(c.telefonoPaciente, busqueda),
  );
}

export interface IndicadoresDia {
  activas: number;
  pendientes: number;
  confirmadas: number;
  llegaron: number;
  noLlegaron: number;
  canceladas: number;
  asistencia: number;
}

/** Cifras del panel de inicio y de la agenda, sobre las citas no canceladas. */
export function indicadoresDeFecha(citas: Cita[], fecha: string): IndicadoresDia {
  const delDia = citas.filter((c) => c.fecha === fecha);
  const activas = delDia.filter((c) => c.estado !== "cancelado");
  const llegaron = activas.filter((c) => c.asistencia === "llego").length;
  return {
    activas: activas.length,
    pendientes: activas.filter((c) => c.estado === "pendiente").length,
    confirmadas: activas.filter((c) => c.estado === "confirmado").length,
    llegaron,
    noLlegaron: activas.filter((c) => c.asistencia === "no-llego").length,
    canceladas: delDia.length - activas.length,
    asistencia: porcentaje(llegaron, activas.length),
  };
}

/** Primeras citas activas del día, en orden de agenda. */
export function vistaPreviaAgenda(citas: Cita[], fecha: string, limite = 5): Cita[] {
  return ordenarAgenda(citas.filter((c) => c.fecha === fecha && c.estado !== "cancelado")).slice(
    0,
    limite,
  );
}

/** Compara rutas sin depender de la barra final. */
export function esRutaActiva(pathname: string, href: string): boolean {
  const limpiar = (r: string) => r.split("?")[0].replace(/\/+$/, "") || "/";
  const actual = limpiar(pathname);
  const destino = limpiar(href);
  if (destino === "/") return actual === "/";
  return actual === destino || actual.startsWith(`${destino}/`);
}
