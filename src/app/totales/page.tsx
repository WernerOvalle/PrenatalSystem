"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { CATEGORIAS, totalesDeFecha } from "@/lib/citas";
import { formatFechaLarga } from "@/lib/fecha";
import { diaDeLaSemana, fechaDeParametro, indicadoresDeFecha, porcentaje, plural } from "@/lib/presentacion";
import { useCitas } from "@/lib/store";
import { ChevronRight, ClipboardList, FileText, Printer, Users } from "@/components/icons";
import { ICONO_CATEGORIA } from "@/components/iconos-dominio";
import { SelectorFecha } from "@/components/SelectorFecha";
import {
  BarraProgreso,
  Card,
  Cargando,
  IconoTono,
  PageHeader,
  Stat,
  TituloSeccion,
  claseBoton,
} from "@/components/ui";

export default function TotalesPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Totales />
    </Suspense>
  );
}

function Totales() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const citas = useCitas();

  const fecha = fechaDeParametro(searchParams.get("fecha"));
  const { total, porCategoria } = useMemo(() => totalesDeFecha(citas, fecha), [citas, fecha]);
  const ind = indicadoresDeFecha(citas, fecha);

  return (
    <div>
      <PageHeader
        icon={<Users width={22} height={22} />}
        title="Pacientes del día"
        subtitle={`${diaDeLaSemana(fecha)}, ${formatFechaLarga(fecha)}`}
        action={
          <Link href={`/reportes/?fecha=${fecha}&doc=lista`} className={claseBoton("secondary")}>
            <Printer width={18} height={18} />
            Imprimir lista
          </Link>
        }
      />

      <Card className="mb-6 p-4">
        <SelectorFecha fecha={fecha} onCambiar={(f) => router.replace(`/totales/?fecha=${f}`)} />
      </Card>

      <Link href={`/agenda/?fecha=${fecha}`} className="group mb-8 block rounded-2xl">
        <Card className="flex flex-col gap-5 p-5 transition-colors group-hover:border-texto-suave/40 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            <IconoTono tono="rojo" className="scale-110">
              <Users width={22} height={22} />
            </IconoTono>
            <div>
              <p className="text-sm font-medium text-texto-suave">Total de pacientes</p>
              <p className="text-4xl font-semibold tracking-tight tabular-nums text-texto">{total}</p>
            </div>
          </div>
          <div className="min-w-0 flex-1 sm:px-6">
            <div className="mb-2 flex justify-between text-xs text-texto-suave">
              <span>Asistencia</span>
              <span className="tabular-nums text-texto">
                {ind.llegaron} de {ind.activas} · {ind.asistencia}%
              </span>
            </div>
            <BarraProgreso valor={ind.asistencia} label="Asistencia del día" />
            <p className="mt-2 text-xs text-texto-suave">
              {plural(ind.confirmadas, "confirmada")} · {plural(ind.pendientes, "pendiente")}
              {ind.canceladas > 0 && ` · ${plural(ind.canceladas, "cancelada")} sin contar`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-marca-300">
            Ver agenda
            <ChevronRight width={16} height={16} />
          </span>
        </Card>
      </Link>

      <TituloSeccion>Por categoría</TituloSeccion>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIAS.map((meta) => {
          const Icono = ICONO_CATEGORIA[meta.slug];
          const valor = porCategoria[meta.slug];
          const parte = porcentaje(valor, total);
          return (
            <Link
              key={meta.slug}
              href={`/agenda/?fecha=${fecha}&cat=${meta.slug}`}
              className="block rounded-2xl"
            >
              <Stat
                icon={<Icono width={20} height={20} />}
                value={valor}
                label={meta.label}
                detalle={`${parte}% del total`}
                tono={meta.tono}
                className="transition-colors hover:border-texto-suave/40 hover:bg-superficie-alta"
              >
                <div className="mt-auto">
                  <BarraProgreso valor={parte} tono={meta.tono} label={`Proporción de ${meta.label}`} />
                </div>
              </Stat>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href={`/agenda/?fecha=${fecha}`} className={claseBoton("secondary")}>
          <ClipboardList width={18} height={18} />
          Ver la agenda del día
        </Link>
        <Link href={`/reportes/?fecha=${fecha}&doc=resumen`} className={claseBoton("secondary")}>
          <FileText width={18} height={18} />
          Resumen del día
        </Link>
      </div>
    </div>
  );
}
