"use client";

import Link from "next/link";
import type { Categoria } from "@/types";
import { metaCategoria } from "@/lib/citas";
import {
  DIAS_SEMANA,
  aMesISO,
  formatFechaLarga,
  hoyISO,
  matrizMes,
  mesActual,
  mesAnterior,
  mesSiguiente,
  tituloMes,
} from "@/lib/fecha";
import { plural } from "@/lib/presentacion";
import { ChevronLeft, ChevronRight } from "./icons";
import { Card, TONOS_ICONO, cn } from "./ui";

export function Calendario({
  categoria,
  anio,
  mes,
  conteo,
}: {
  categoria: Categoria;
  anio: number;
  mes: number;
  /** Citas por día en formato ISO, para los contadores de cada celda. */
  conteo: Record<string, number>;
}) {
  const semanas = matrizMes(anio, mes);
  const hoy = hoyISO();
  const anterior = mesAnterior(anio, mes);
  const siguiente = mesSiguiente(anio, mes);
  const base = `/calendario/${categoria}/`;

  const actual = mesActual();
  const esMesActual = actual.anio === anio && actual.mes === mes;
  const tono = metaCategoria(categoria).tono;

  const flechaClase =
    "flex h-9 w-9 items-center justify-center rounded-xl border border-borde bg-superficie-alta text-texto-suave transition-colors hover:border-texto-suave/40 hover:text-texto";

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde px-4 py-3.5 sm:px-5">
        <h2 className="text-lg font-semibold tracking-wide text-texto" aria-live="polite">
          {tituloMes(anio, mes)}
        </h2>
        <div className="flex items-center gap-1.5">
          {!esMesActual && (
            <Link
              href={`${base}?mes=${aMesISO(actual.anio, actual.mes)}`}
              className="flex h-9 items-center rounded-xl border border-borde bg-superficie-alta px-3 text-sm font-medium text-texto-suave transition-colors hover:border-texto-suave/40 hover:text-texto"
            >
              Hoy
            </Link>
          )}
          <Link
            href={`${base}?mes=${aMesISO(anterior.anio, anterior.mes)}`}
            aria-label="Mes anterior"
            title="Mes anterior"
            className={flechaClase}
          >
            <ChevronLeft width={18} height={18} />
          </Link>
          <Link
            href={`${base}?mes=${aMesISO(siguiente.anio, siguiente.mes)}`}
            aria-label="Mes siguiente"
            title="Mes siguiente"
            className={flechaClase}
          >
            <ChevronRight width={18} height={18} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-borde">
        {DIAS_SEMANA.map((d) => (
          <div
            key={d}
            className="bg-superficie-alta px-1 py-2 text-center text-xs font-semibold tracking-wider text-texto-suave"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-borde">
        {semanas.flat().map((dia) => {
          const n = conteo[dia.iso] ?? 0;
          const esHoy = dia.iso === hoy;
          return (
            <Link
              key={dia.iso}
              href={`/agenda/?fecha=${dia.iso}&cat=${categoria}`}
              aria-current={esHoy ? "date" : undefined}
              aria-label={`${formatFechaLarga(dia.iso)}${esHoy ? ", hoy" : ""}: ${
                n > 0 ? plural(n, "cita agendada", "citas agendadas") : "sin citas"
              }`}
              className={cn(
                "flex h-20 min-w-0 flex-col justify-between p-1.5 transition-colors focus-visible:relative focus-visible:z-10 sm:h-24 sm:p-2",
                esHoy
                  ? "bg-superficie-alta hover:bg-borde/70"
                  : dia.esDelMes
                    ? "bg-superficie hover:bg-superficie-alta"
                    : "bg-fondo hover:bg-superficie-alta",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-sm tabular-nums",
                  esHoy
                    ? "bg-marca-oro font-semibold text-fondo"
                    : dia.esDelMes
                      ? "font-medium text-texto"
                      : "text-texto-suave/50",
                )}
              >
                {dia.dia}
              </span>
              {n > 0 && (
                <span
                  className={cn(
                    "inline-flex max-w-full items-center self-start rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                    TONOS_ICONO[tono],
                  )}
                >
                  <span className="sm:hidden">{n}</span>
                  <span className="hidden truncate sm:inline">{plural(n, "cita")}</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
