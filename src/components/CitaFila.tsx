"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Cita } from "@/types";
import { avisar } from "@/lib/avisos";
import { ASISTENCIAS, ESTADOS, metaAsistencia, metaCategoria, metaEstado } from "@/lib/citas";
import { formatFechaCorta, formatHora } from "@/lib/fecha";
import { cambiarAsistencia, cambiarEstadoCita, eliminarCita } from "@/lib/store";
import { CalendarHeart, Phone, Trash } from "./icons";
import { ICONO_ASISTENCIA, ICONO_CATEGORIA, ICONO_ESTADO } from "./iconos-dominio";
import { Badge, Button, Card, IconoTono, TONOS_BARRA, claseBoton, cn } from "./ui";

/** Fondo del botón de estado o de asistencia cuando ese valor es el activo. */
const ACTIVO: Record<string, string> = {
  verde: "bg-marca-verde/25 text-marca-verde-claro",
  oro: "bg-marca-oro/20 text-marca-oro",
  rojo: "bg-marca-rojo/20 text-marca-300",
  cancelado: "bg-marca-700/30 text-marca-300",
};

function Telefono({ label, numero }: { label: string; numero: string }) {
  if (!numero.trim()) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-texto-suave">
        <Phone width={12} height={12} className="shrink-0 opacity-50" />
        {label}: <span className="text-texto-suave/70">sin número</span>
      </span>
    );
  }
  return (
    <a
      href={`tel:${numero.replace(/\s+/g, "")}`}
      className="flex min-w-0 items-center gap-1.5 rounded text-xs text-texto-suave transition-colors hover:text-marca-300"
    >
      <Phone width={12} height={12} className="shrink-0" />
      <span className="truncate font-medium tabular-nums text-texto">{numero}</span>
      <span className="shrink-0">· {label}</span>
    </a>
  );
}

function GrupoAcciones({
  titulo,
  aria,
  children,
}: {
  titulo: string;
  aria: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-texto-suave uppercase">
        {titulo}
      </p>
      <div
        className="flex flex-wrap items-center gap-1 rounded-xl border border-borde bg-superficie-alta p-1"
        role="group"
        aria-label={aria}
      >
        {children}
      </div>
    </div>
  );
}

function claseAccion(activo: boolean, tono: string) {
  return cn(
    "flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors",
    activo ? ACTIVO[tono] : "text-texto-suave hover:bg-borde hover:text-texto",
  );
}

export function CitaFila({ cita }: { cita: Cita }) {
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const categoria = metaCategoria(cita.categoria);
  const estado = metaEstado(cita.estado);
  const asistencia = metaAsistencia(cita.asistencia);
  const IconoCategoria = ICONO_CATEGORIA[cita.categoria];
  const IconoEstado = ICONO_ESTADO[cita.estado];
  const IconoAsistencia = ICONO_ASISTENCIA[cita.asistencia];
  const sinCitaPrevia = cita.origen === "nuevo-ingreso";
  const nombre = cita.nombrePaciente || "Sin nombre";

  return (
    <Card className="relative overflow-hidden">
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 left-0 w-1", TONOS_BARRA[categoria.tono])}
      />
      <div className="flex flex-col gap-3 p-4 pl-5 md:flex-row md:items-center md:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <IconoTono tono={categoria.tono}>
            <IconoCategoria width={20} height={20} />
          </IconoTono>
          <span className="w-20 shrink-0 text-sm font-semibold tabular-nums text-texto">
            {formatHora(cita.hora)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={cn(
                  "max-w-full truncate font-semibold",
                  cita.estado === "cancelado" ? "text-texto-suave line-through" : "text-texto",
                )}
              >
                {nombre}
              </span>
              {sinCitaPrevia && (
                <Badge tono="azul" className="shrink-0">
                  Sin cita previa
                </Badge>
              )}
            </div>
            <div className="mt-0.5 truncate text-xs text-texto-suave">
              {categoria.label} · Exp. {cita.expediente.trim() || "—"}
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1 md:w-52 md:shrink-0">
          <Telefono label="Paciente" numero={cita.telefonoPaciente} />
          <Telefono label="Familiar" numero={cita.telefonoFamiliar} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 md:w-56 md:shrink-0 md:justify-end">
          <Badge tono={estado.tono}>
            <IconoEstado width={12} height={12} />
            {estado.label}
          </Badge>
          <Badge tono={asistencia.tono}>
            <IconoAsistencia width={12} height={12} />
            {asistencia.label}
          </Badge>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-borde bg-fondo/30 px-4 py-3 pl-5 lg:flex-row lg:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap">
          <GrupoAcciones titulo="Confirmación" aria="Confirmación telefónica">
            {ESTADOS.filter((e) => e.slug !== "pendiente").map((e) => {
              const Icono = ICONO_ESTADO[e.slug];
              const activo = cita.estado === e.slug;
              return (
                <button
                  key={e.slug}
                  type="button"
                  aria-pressed={activo}
                  title={activo ? `Quitar "${e.label}"` : e.label}
                  onClick={() => cambiarEstadoCita(cita.id, activo ? "pendiente" : e.slug)}
                  className={claseAccion(activo, e.tono)}
                >
                  <Icono width={15} height={15} />
                  {e.label}
                </button>
              );
            })}
          </GrupoAcciones>

          <GrupoAcciones titulo="Asistencia" aria="Asistencia">
            {ASISTENCIAS.filter((a) => a.slug !== "sin-registro").map((a) => {
              const Icono = ICONO_ASISTENCIA[a.slug];
              const activo = cita.asistencia === a.slug;
              return (
                <button
                  key={a.slug}
                  type="button"
                  aria-pressed={activo}
                  title={activo ? `Quitar "${a.label}"` : a.label}
                  onClick={() => cambiarAsistencia(cita.id, activo ? "sin-registro" : a.slug)}
                  className={claseAccion(activo, a.tono)}
                >
                  <Icono width={15} height={15} />
                  {a.label}
                </button>
              );
            })}
          </GrupoAcciones>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/?accion=reprogramar&cita=${cita.id}`}
            className={claseBoton("secondary", "sm")}
          >
            <CalendarHeart width={16} height={16} />
            Reprogramar
          </Link>

          {confirmandoBorrado ? (
            <span className="flex items-center gap-1">
              <Button
                variant="danger"
                size="sm"
                autoFocus
                onClick={() => {
                  eliminarCita(cita.id);
                  avisar(`Se eliminó la cita de ${nombre}.`, "info");
                }}
              >
                Sí, eliminar
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmandoBorrado(false)}>
                Cancelar
              </Button>
            </span>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Eliminar cita de ${nombre}`}
              title="Eliminar cita"
              onClick={() => setConfirmandoBorrado(true)}
            >
              <Trash width={16} height={16} />
            </Button>
          )}
        </div>
      </div>

      {cita.fechaAnterior && (
        <p className="border-t border-borde px-4 py-2 pl-5 text-xs text-texto-suave">
          Reprogramada desde el {formatFechaCorta(cita.fechaAnterior)}
        </p>
      )}
    </Card>
  );
}
