"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Categoria } from "@/types";
import { CATEGORIAS, conteoPorDia, metaCategoria } from "@/lib/citas";
import { aMesISO, nombreMes, parseMesISO } from "@/lib/fecha";
import { plural } from "@/lib/presentacion";
import { useCitas } from "@/lib/store";
import { Calendario } from "./Calendario";
import { Plus } from "./icons";
import { ICONO_CATEGORIA } from "./iconos-dominio";
import { PageHeader, claseBoton, claseFiltro } from "./ui";

export function VistaCalendario({ categoria }: { categoria: Categoria }) {
  const searchParams = useSearchParams();
  const { anio, mes } = parseMesISO(searchParams.get("mes"));
  const citas = useCitas();

  const conteo = useMemo(
    () => conteoPorDia(citas, anio, mes, categoria),
    [citas, anio, mes, categoria],
  );
  const totalMes = Object.values(conteo).reduce((a, b) => a + b, 0);

  const meta = metaCategoria(categoria);
  const Icono = ICONO_CATEGORIA[categoria];

  return (
    <div>
      <PageHeader
        icon={<Icono width={22} height={22} />}
        tono={meta.tono}
        title={meta.label}
        subtitle={`${plural(totalMes, "cita")} en ${nombreMes(mes)} ${anio}`}
        action={
          <Link href={`/?accion=nueva&cat=${categoria}`} className={claseBoton()}>
            <Plus width={18} height={18} />
            Nueva cita
          </Link>
        }
      />

      <nav aria-label="Categorías" className="mb-4 flex flex-wrap gap-1.5">
        {CATEGORIAS.map((c) => {
          const IconoCat = ICONO_CATEGORIA[c.slug];
          const activa = c.slug === categoria;
          return (
            <Link
              key={c.slug}
              href={`/calendario/${c.slug}/?mes=${aMesISO(anio, mes)}`}
              aria-current={activa ? "page" : undefined}
              className={claseFiltro(activa)}
            >
              <IconoCat width={14} height={14} />
              {c.label}
            </Link>
          );
        })}
      </nav>

      <Calendario categoria={categoria} anio={anio} mes={mes} conteo={conteo} />

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-texto-suave">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-marca-oro" aria-hidden="true" />
          Hoy
        </span>
        <span>El número en cada día son las citas agendadas. Elige un día para abrir su agenda.</span>
      </p>
    </div>
  );
}
