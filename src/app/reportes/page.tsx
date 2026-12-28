"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { formatFechaLarga } from "@/lib/fecha";
import { fechaDeParametro } from "@/lib/presentacion";
import { useCitas } from "@/lib/store";
import { HojaLista } from "@/components/HojaLista";
import { HojaResumen } from "@/components/HojaResumen";
import { ClipboardList, FileText, Printer } from "@/components/icons";
import { SelectorFecha } from "@/components/SelectorFecha";
import { Button, Card, Cargando, PageHeader, claseFiltro } from "@/components/ui";

type Documento = "lista" | "resumen";

const DOCUMENTOS: { slug: Documento; label: string; descripcion: string }[] = [
  {
    slug: "lista",
    label: "Lista por categoría",
    descripcion: "Los pacientes del día divididos por categoría, uno por página.",
  },
  {
    slug: "resumen",
    label: "Resumen del día",
    descripcion: "Quién llegó y quién no, cruzado con la confirmación telefónica.",
  },
];

export default function ReportesPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Reportes />
    </Suspense>
  );
}

function Reportes() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const citas = useCitas();

  const fecha = fechaDeParametro(searchParams.get("fecha"));
  const docParam = searchParams.get("doc");
  const doc: Documento = docParam === "resumen" ? "resumen" : "lista";

  function irA(nuevaFecha: string, nuevoDoc: Documento) {
    router.replace(`/reportes/?fecha=${nuevaFecha}&doc=${nuevoDoc}`);
  }

  const meta = DOCUMENTOS.find((d) => d.slug === doc)!;

  return (
    <div>
      <div className="no-imprimir">
        <PageHeader
          icon={<FileText width={22} height={22} />}
          title="Reportes"
          subtitle={`${meta.label} · ${formatFechaLarga(fecha)}`}
          action={
            <Button onClick={() => window.print()}>
              <Printer width={18} height={18} />
              Imprimir / Guardar PDF
            </Button>
          }
        />

        <Card className="mb-4 flex flex-col gap-4 p-4 md:flex-row md:items-end md:justify-between">
          <SelectorFecha fecha={fecha} onCambiar={(f) => irA(f, doc)} />

          <div>
            <p className="mb-1.5 text-sm font-medium text-texto">Documento</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Documento">
              {DOCUMENTOS.map((d) => (
                <button
                  key={d.slug}
                  type="button"
                  onClick={() => irA(fecha, d.slug)}
                  aria-pressed={doc === d.slug}
                  title={d.descripcion}
                  className={claseFiltro(doc === d.slug)}
                >
                  {d.slug === "lista" ? (
                    <ClipboardList width={14} height={14} />
                  ) : (
                    <FileText width={14} height={14} />
                  )}
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <p className="mb-5 text-sm text-texto-suave">
          {meta.descripcion} Para guardar el PDF, elige «Guardar como PDF» en el destino del
          diálogo de impresión.
        </p>
      </div>

      {doc === "lista" ? (
        <HojaLista citas={citas} fecha={fecha} />
      ) : (
        <HojaResumen citas={citas} fecha={fecha} />
      )}
    </div>
  );
}
