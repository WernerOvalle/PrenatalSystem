"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CATEGORIAS, citasDeFecha, esCategoria, ordenarAgenda } from "@/lib/citas";
import { formatFechaLarga } from "@/lib/fecha";
import {
  diaDeLaSemana,
  etiquetaRelativa,
  fechaDeParametro,
  filtrarAgenda,
  indicadoresDeFecha,
  plural,
} from "@/lib/presentacion";
import { useCitas } from "@/lib/store";
import { CitaFila } from "@/components/CitaFila";
import { SelectorFecha } from "@/components/SelectorFecha";
import { ICONO_CATEGORIA } from "@/components/iconos-dominio";
import { ArrowLeft, CalendarHeart, ClipboardList, Plus, Printer } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  Cargando,
  EmptyState,
  Field,
  Input,
  PageHeader,
  claseBoton,
  claseFiltro,
} from "@/components/ui";

export default function AgendaPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Agenda />
    </Suspense>
  );
}

function Agenda() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const citas = useCitas();
  const [busqueda, setBusqueda] = useState("");

  const fecha = fechaDeParametro(searchParams.get("fecha"));
  const catParam = searchParams.get("cat");
  const categoria = esCategoria(catParam) ? catParam : undefined;

  const delDia = useMemo(
    () => ordenarAgenda(citasDeFecha(citas, fecha, categoria)),
    [citas, fecha, categoria],
  );
  const visibles = filtrarAgenda(delDia, busqueda);
  const ind = indicadoresDeFecha(delDia, fecha);

  function irA(nuevaFecha: string, nuevaCat: string | undefined) {
    const params = new URLSearchParams({ fecha: nuevaFecha });
    if (nuevaCat) params.set("cat", nuevaCat);
    router.replace(`/agenda/?${params.toString()}`);
  }

  const metaCat = categoria ? CATEGORIAS.find((c) => c.slug === categoria) : undefined;
  const relativa = etiquetaRelativa(fecha);
  const nuevaCita = `/?accion=nueva&fecha=${fecha}${categoria ? `&cat=${categoria}` : ""}`;

  return (
    <div>
      {metaCat && (
        <Link
          href={`/calendario/${metaCat.slug}/?mes=${fecha.slice(0, 7)}`}
          className="mb-4 inline-flex items-center gap-1.5 rounded-md text-sm text-texto-suave transition-colors hover:text-marca-300"
        >
          <ArrowLeft width={16} height={16} />
          Calendario de {metaCat.label}
        </Link>
      )}

      <PageHeader
        icon={<CalendarHeart width={22} height={22} />}
        title={`${diaDeLaSemana(fecha)}, ${formatFechaLarga(fecha)}`}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {relativa && <Badge tono="rojo">{relativa}</Badge>}
            {plural(delDia.length, "cita")} · {metaCat ? metaCat.label : "todas las categorías"}
          </span>
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={`/reportes/?fecha=${fecha}&doc=lista`} className={claseBoton("secondary")}>
              <Printer width={18} height={18} />
              Imprimir
            </Link>
            <Link href={nuevaCita} className={claseBoton()}>
              <Plus width={18} height={18} />
              Nueva cita
            </Link>
          </div>
        }
      />

      <Card className="mb-5 grid grid-cols-1 gap-4 p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SelectorFecha fecha={fecha} onCambiar={(f) => irA(f, categoria)} />
          <Field label="Buscar en el día" className="md:w-80">
            <Input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre, expediente o teléfono"
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-borde pt-4" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            aria-pressed={categoria === undefined}
            onClick={() => irA(fecha, undefined)}
            className={claseFiltro(categoria === undefined)}
          >
            Todas
          </button>
          {CATEGORIAS.map((c) => {
            const Icono = ICONO_CATEGORIA[c.slug];
            return (
              <button
                key={c.slug}
                type="button"
                aria-pressed={categoria === c.slug}
                onClick={() => irA(fecha, c.slug)}
                className={claseFiltro(categoria === c.slug)}
              >
                <Icono width={14} height={14} />
                {c.label}
              </button>
            );
          })}
        </div>
      </Card>

      {delDia.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Resumen del día">
          <Badge tono="gris">{plural(ind.pendientes, "pendiente")}</Badge>
          <Badge tono="verde">{plural(ind.confirmadas, "confirmada")}</Badge>
          <Badge tono="azul">{ind.llegaron} {ind.llegaron === 1 ? "llegó" : "llegaron"}</Badge>
          {ind.noLlegaron > 0 && (
            <Badge tono="rojo">
              {ind.noLlegaron} {ind.noLlegaron === 1 ? "no llegó" : "no llegaron"}
            </Badge>
          )}
          {ind.canceladas > 0 && <Badge tono="gris">{plural(ind.canceladas, "cancelada")}</Badge>}
        </div>
      )}

      {delDia.length === 0 ? (
        <EmptyState
          icon={<ClipboardList width={26} height={26} />}
          title="No hay citas este día"
          description="Agenda una cita para esta fecha o elige otro día en el calendario."
          action={
            <Link href={nuevaCita} className={claseBoton()}>
              <Plus width={18} height={18} />
              Nueva cita
            </Link>
          }
        />
      ) : visibles.length === 0 ? (
        <EmptyState
          icon={<ClipboardList width={26} height={26} />}
          title="Ninguna cita coincide"
          description={`No encontramos «${busqueda.trim()}» en este día.`}
          action={
            <Button variant="secondary" onClick={() => setBusqueda("")}>
              Limpiar búsqueda
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {visibles.map((cita) => (
            <li key={cita.id} className="min-w-0">
              <CitaFila cita={cita} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
