"use client";

import { useId } from "react";
import { hoyISO } from "@/lib/fecha";
import { fechaDeParametro, sumarDias } from "@/lib/presentacion";
import { ChevronLeft, ChevronRight } from "./icons";
import { Input } from "./ui";

export function SelectorFecha({
  fecha,
  onCambiar,
}: {
  fecha: string;
  onCambiar: (fecha: string) => void;
}) {
  const id = useId();
  const hoy = hoyISO();
  const flecha =
    "flex h-11 w-9 shrink-0 sm:w-11 items-center justify-center rounded-xl border border-borde bg-superficie-alta text-texto-suave transition-colors hover:border-texto-suave/40 hover:text-texto";

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-texto">
        Fecha
      </label>
      <div className="flex items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          aria-label="Día anterior"
          title="Día anterior"
          onClick={() => onCambiar(sumarDias(fecha, -1))}
          className={flecha}
        >
          <ChevronLeft width={18} height={18} />
        </button>
        <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
          <Input
            id={id}
            type="date"
            value={fecha}
            onChange={(e) => onCambiar(fechaDeParametro(e.target.value))}
          />
        </div>
        <button
          type="button"
          aria-label="Día siguiente"
          title="Día siguiente"
          onClick={() => onCambiar(sumarDias(fecha, 1))}
          className={flecha}
        >
          <ChevronRight width={18} height={18} />
        </button>
        <button
          type="button"
          disabled={fecha === hoy}
          onClick={() => onCambiar(hoy)}
          className="h-11 shrink-0 rounded-xl px-2.5 text-sm font-medium text-texto-suave transition-colors hover:bg-superficie-alta hover:text-texto disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
        >
          Hoy
        </button>
      </div>
    </div>
  );
}
