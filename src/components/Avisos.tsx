"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  DURACION_AVISO_MS,
  cerrarAviso,
  leerAvisos,
  leerAvisosServidor,
  suscribirAvisos,
  type Aviso,
} from "@/lib/avisos";
import { Check, X } from "./icons";
import { cn } from "./ui";

function ItemAviso({ aviso }: { aviso: Aviso }) {
  useEffect(() => {
    const t = window.setTimeout(() => cerrarAviso(aviso.id), DURACION_AVISO_MS);
    return () => window.clearTimeout(t);
  }, [aviso.id]);

  return (
    <li className="aparecer pointer-events-auto flex items-start gap-3 rounded-xl border border-borde bg-superficie-alta p-3.5 text-sm text-texto shadow-xl shadow-black/50">
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
          aviso.tipo === "exito"
            ? "bg-marca-verde/25 text-marca-verde-claro"
            : "bg-marca-azul/25 text-marca-azul-claro",
        )}
      >
        <Check width={14} height={14} />
      </span>
      <p className="min-w-0 flex-1 pt-0.5">{aviso.mensaje}</p>
      <button
        type="button"
        onClick={() => cerrarAviso(aviso.id)}
        aria-label="Cerrar aviso"
        className="rounded-md p-1 text-texto-suave transition-colors hover:bg-borde hover:text-texto"
      >
        <X width={14} height={14} />
      </button>
    </li>
  );
}

export function Avisos() {
  const avisos = useSyncExternalStore(suscribirAvisos, leerAvisos, leerAvisosServidor);
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-imprimir pointer-events-none fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:w-96"
    >
      <ul className="grid gap-2">
        {avisos.map((a) => (
          <ItemAviso key={a.id} aviso={a} />
        ))}
      </ul>
    </div>
  );
}
