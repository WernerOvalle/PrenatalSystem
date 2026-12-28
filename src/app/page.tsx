"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, type ReactNode } from "react";
import type { Categoria, Cita } from "@/types";
import { avisar } from "@/lib/avisos";
import {
  CATEGORIAS,
  esCategoria,
  metaAsistencia,
  metaCategoria,
  metaEstado,
  nombresConocidos,
  totalesDeFecha,
} from "@/lib/citas";
import {
  formatFechaCorta,
  formatFechaLarga,
  formatHora,
  horaActual,
  hoyISO,
} from "@/lib/fecha";
import {
  citasParaReprogramar,
  datosDePaciente,
  diaDeLaSemana,
  etiquetaRelativa,
  fechaDeParametro,
  indicadoresDeFecha,
  porcentaje,
  plural,
  validarFormulario,
  validarReprogramacion,
  vistaPreviaAgenda,
  type DatosFormulario,
  type ErroresFormulario,
} from "@/lib/presentacion";
import { crearCita, reprogramarCita, useCitas } from "@/lib/store";
import {
  AlertTriangle,
  Bell,
  CalendarHeart,
  Check,
  ChevronRight,
  ClipboardList,
  DoorOpen,
  Plus,
  UserCheck,
} from "@/components/icons";
import { ICONO_ASISTENCIA, ICONO_CATEGORIA, ICONO_ESTADO } from "@/components/iconos-dominio";
import {
  Badge,
  BarraProgreso,
  Button,
  Card,
  Cargando,
  EmptyState,
  Field,
  IconoTono,
  Input,
  Select,
  Stat,
  TituloSeccion,
  claseBoton,
  cn,
  type TonoIcono,
} from "@/components/ui";

type Accion = "nueva" | "reprogramar" | "ingreso";

const ACCIONES: readonly {
  slug: Accion;
  titulo: string;
  descripcion: string;
  icono: typeof Plus;
  tono: TonoIcono;
}[] = [
  {
    slug: "nueva",
    titulo: "Nueva cita",
    descripcion: "Agenda una consulta",
    icono: Plus,
    tono: "rojo",
  },
  {
    slug: "reprogramar",
    titulo: "Reprogramar",
    descripcion: "Cambia fecha u hora",
    icono: CalendarHeart,
    tono: "azul",
  },
  {
    slug: "ingreso",
    titulo: "Nuevo ingreso",
    descripcion: "Paciente sin cita previa",
    icono: DoorOpen,
    tono: "verde",
  },
];

export default function InicioPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Inicio />
    </Suspense>
  );
}

function Inicio() {
  const searchParams = useSearchParams();
  const accionParam = searchParams.get("accion");
  const accion = ACCIONES.find((a) => a.slug === accionParam)?.slug ?? null;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside aria-label="Acciones rápidas" className="lg:sticky lg:top-24">
        <p className="mb-3 hidden text-xs font-semibold tracking-wider text-texto-suave uppercase lg:block">
          Acciones rápidas
        </p>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-3">
          {ACCIONES.map(({ slug, titulo, descripcion, icono: Icono, tono }) => {
            const activa = accion === slug;
            return (
              <Link
                key={slug}
                href={`/?accion=${slug}`}
                aria-current={activa ? "page" : undefined}
                className={cn(
                  "group flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-colors lg:flex-row lg:gap-3 lg:p-4 lg:text-left",
                  activa
                    ? "border-marca-600 bg-marca-rojo/15"
                    : "border-borde bg-superficie hover:border-texto-suave/40 hover:bg-superficie-alta",
                )}
              >
                <IconoTono tono={tono}>
                  <Icono width={20} height={20} />
                </IconoTono>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-texto sm:text-sm">{titulo}</span>
                  <span className="mt-0.5 hidden text-xs text-texto-suave sm:block">
                    {descripcion}
                  </span>
                </span>
                <ChevronRight
                  width={16}
                  height={16}
                  className="hidden shrink-0 text-texto-suave transition-transform group-hover:translate-x-0.5 lg:block"
                />
              </Link>
            );
          })}
        </div>
      </aside>

      <div key={accion ?? "inicio"} className="aparecer min-w-0">
        {accion === "nueva" ? (
          <FormNuevaCita />
        ) : accion === "reprogramar" ? (
          <FormReprogramar />
        ) : accion === "ingreso" ? (
          <FormNuevoIngreso />
        ) : (
          <Bienvenida />
        )}
      </div>
    </div>
  );
}

const enlaceSeccion =
  "inline-flex items-center gap-1 rounded-md text-sm font-medium text-texto-suave transition-colors hover:text-marca-300";

function Bienvenida() {
  const citas = useCitas();
  const hoy = hoyISO();
  const { porCategoria } = totalesDeFecha(citas, hoy);
  const ind = indicadoresDeFecha(citas, hoy);
  const vista = vistaPreviaAgenda(citas, hoy);
  const agendaHoy = `/agenda/?fecha=${hoy}`;

  return (
    <div className="flex flex-col gap-8">
      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-marca-rojo/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-marca-300">
              {diaDeLaSemana(hoy)}, {formatFechaLarga(hoy)}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-texto sm:text-3xl">
              Resumen de hoy
            </h1>
            <p className="mt-1.5 text-sm text-texto-suave">
              {ind.activas === 0
                ? "Todavía no hay citas para hoy."
                : ind.pendientes > 0
                  ? `${plural(ind.pendientes, "cita")} por confirmar de ${plural(ind.activas, "cita")} programada${ind.activas === 1 ? "" : "s"}.`
                  : "Todas las citas de hoy ya tienen respuesta."}
            </p>
          </div>
          <Link href={agendaHoy} className={claseBoton("primary", "md", "self-start sm:self-auto")}>
            <ClipboardList width={18} height={18} />
            Abrir agenda de hoy
          </Link>
        </div>
        {ind.activas > 0 && (
          <div className="relative mt-6">
            <div className="mb-2 flex justify-between text-xs text-texto-suave">
              <span>Asistencia del día</span>
              <span className="tabular-nums text-texto">
                {ind.llegaron} de {ind.activas} · {ind.asistencia}%
              </span>
            </div>
            <BarraProgreso valor={ind.asistencia} label="Asistencia del día" />
          </div>
        )}
      </Card>

      <section>
        <TituloSeccion
          action={
            <Link href={`/reportes/?fecha=${hoy}&doc=resumen`} className={enlaceSeccion}>
              Ver reporte del día
              <ChevronRight width={16} height={16} />
            </Link>
          }
        >
          Indicadores
        </TituloSeccion>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            {
              label: "Agendadas",
              value: ind.activas,
              detalle: ind.canceladas ? `${plural(ind.canceladas, "cancelada")} aparte` : "Sin cancelaciones",
              icon: <ClipboardList width={20} height={20} />,
              tono: "azul" as const,
            },
            {
              label: "Sin confirmar",
              value: ind.pendientes,
              detalle: ind.pendientes ? "Pendientes de llamada" : "Todo al día",
              icon: <Bell width={20} height={20} />,
              tono: "oro" as const,
            },
            {
              label: "Confirmadas",
              value: ind.confirmadas,
              detalle: `${porcentaje(ind.confirmadas, ind.activas)}% de las citas`,
              icon: <Check width={20} height={20} />,
              tono: "verde" as const,
            },
            {
              label: "Llegaron",
              value: ind.llegaron,
              detalle: ind.noLlegaron
                ? `${ind.noLlegaron} ${ind.noLlegaron === 1 ? "no llegó" : "no llegaron"}`
                : "Sin ausencias",
              icon: <UserCheck width={20} height={20} />,
              tono: "gris" as const,
            },
          ].map((s) => (
            <Link key={s.label} href={agendaHoy} className="rounded-2xl">
              <Stat
                {...s}
                className="transition-colors hover:border-texto-suave/40 hover:bg-superficie-alta"
              />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <TituloSeccion>Categorías</TituloSeccion>
        <div className="grid gap-3 sm:grid-cols-2">
          {CATEGORIAS.map((c) => {
            const Icono = ICONO_CATEGORIA[c.slug];
            return (
              <Link key={c.slug} href={`/calendario/${c.slug}/`} className="group rounded-2xl">
                <Card className="flex items-center gap-3 p-4 transition-colors group-hover:border-texto-suave/40 group-hover:bg-superficie-alta">
                  <IconoTono tono={c.tono}>
                    <Icono width={20} height={20} />
                  </IconoTono>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-texto">{c.label}</span>
                    <span className="block text-xs text-texto-suave">
                      {plural(porCategoria[c.slug], "cita")} hoy · Ver calendario
                    </span>
                  </span>
                  <ChevronRight
                    width={16}
                    height={16}
                    className="shrink-0 text-texto-suave transition-transform group-hover:translate-x-0.5"
                  />
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <TituloSeccion
          action={
            <Link href={agendaHoy} className={enlaceSeccion}>
              Ver agenda completa
              <ChevronRight width={16} height={16} />
            </Link>
          }
        >
          Agenda del día
        </TituloSeccion>
        {vista.length === 0 ? (
          <EmptyState
            icon={<ClipboardList width={26} height={26} />}
            title="No hay citas para hoy"
            description="Agenda una cita o registra a un paciente que llegó sin cita previa."
            action={
              <Link href="/?accion=nueva" className={claseBoton()}>
                <Plus width={18} height={18} />
                Nueva cita
              </Link>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-borde">
              {vista.map((c) => {
                const cat = metaCategoria(c.categoria);
                const estado = metaEstado(c.estado);
                const asistencia = metaAsistencia(c.asistencia);
                const IconoEstado = ICONO_ESTADO[c.estado];
                const IconoAsistencia = ICONO_ASISTENCIA[c.asistencia];
                return (
                  <li key={c.id}>
                    <Link
                      href={`${agendaHoy}&cat=${c.categoria}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-superficie-alta sm:flex-nowrap sm:px-5"
                    >
                      <span className="w-18 shrink-0 text-sm font-semibold tabular-nums text-texto">
                        {formatHora(c.hora)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-texto">
                          {c.nombrePaciente || "Sin nombre"}
                        </span>
                        <span className="block truncate text-xs text-texto-suave">{cat.label}</span>
                      </span>
                      <span className="flex w-full flex-wrap gap-1.5 sm:w-auto sm:justify-end">
                        <Badge tono={estado.tono}>
                          <IconoEstado width={12} height={12} />
                          {estado.label}
                        </Badge>
                        <Badge tono={asistencia.tono}>
                          <IconoAsistencia width={12} height={12} />
                          {asistencia.label}
                        </Badge>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

function EncabezadoFormulario({
  icono,
  tono,
  titulo,
  children,
}: {
  icono: ReactNode;
  tono: TonoIcono;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 border-b border-borde px-5 py-5 sm:px-7">
      <IconoTono tono={tono}>{icono}</IconoTono>
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-texto">{titulo}</h1>
        <p className="mt-0.5 text-sm text-texto-suave">{children}</p>
      </div>
    </div>
  );
}

function SeccionFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-xs font-semibold tracking-wider text-texto-suave uppercase">
        {titulo}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function PieFormulario({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-borde bg-superficie-alta/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
      <p className="text-xs text-texto-suave">
        <span className="text-marca-400">*</span> Campos obligatorios
      </p>
      <div className="flex justify-end gap-2">
        <Link href="/" className={claseBoton("ghost")}>
          Cancelar
        </Link>
        {children}
      </div>
    </div>
  );
}

function OpcionesCategoria() {
  return (
    <>
      {CATEGORIAS.map((c) => (
        <option key={c.slug} value={c.slug}>
          {c.label}
        </option>
      ))}
    </>
  );
}

function ListaNombres({ id, citas }: { id: string; citas: Cita[] }) {
  const nombres = useMemo(() => nombresConocidos(citas), [citas]);
  return (
    <datalist id={id}>
      {nombres.map((n) => (
        <option key={n} value={n} />
      ))}
    </datalist>
  );
}

function enfocarPrimerError(form: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}

type ValoresPaciente = Required<DatosFormulario> & { expediente: string };

function FormPaciente({
  tipo,
  inicial,
  encabezado,
  textoBoton,
  iconoBoton,
  onGuardar,
}: {
  tipo: "cita" | "ingreso";
  inicial: Partial<ValoresPaciente>;
  encabezado: ReactNode;
  textoBoton: string;
  iconoBoton: ReactNode;
  onGuardar: (v: ValoresPaciente) => void;
}) {
  const citas = useCitas();
  const form = useRef<HTMLFormElement>(null);
  const [valores, setValores] = useState<ValoresPaciente>({
    nombrePaciente: "",
    expediente: "",
    fecha: hoyISO(),
    hora: "",
    telefonoPaciente: "",
    telefonoFamiliar: "",
    categoria: "",
    ...inicial,
  });
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [autocompletado, setAutocompletado] = useState(false);

  const errores: ErroresFormulario = intentado ? validarFormulario(valores, tipo) : {};
  const listaId = `nombres-conocidos-${tipo}`;

  function cambiar(campo: keyof ValoresPaciente, valor: string) {
    setValores((v) => ({ ...v, [campo]: valor }));
  }

  function cambiarNombre(nombre: string) {
    const previos = datosDePaciente(citas, nombre);
    const vacios = previos
      ? (["expediente", "telefonoPaciente", "telefonoFamiliar"] as const).filter(
          (k) => !valores[k].trim() && previos[k],
        )
      : [];
    setAutocompletado(vacios.length > 0);
    setValores((v) => {
      const siguiente = { ...v, nombrePaciente: nombre };
      for (const k of vacios) siguiente[k] = previos![k];
      return siguiente;
    });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (guardando) return;
    setIntentado(true);
    if (Object.keys(validarFormulario(valores, tipo)).length > 0) {
      enfocarPrimerError(form.current);
      return;
    }
    setGuardando(true);
    onGuardar({
      ...valores,
      nombrePaciente: valores.nombrePaciente.trim(),
      expediente: valores.expediente.trim(),
      telefonoPaciente: valores.telefonoPaciente.trim(),
      telefonoFamiliar: valores.telefonoFamiliar.trim(),
    });
  }

  const campoCategoria = (
    <Field label="Categoría" required error={errores.categoria} className={tipo === "cita" ? "sm:col-span-2" : undefined}>
      <Select
        value={valores.categoria}
        onChange={(e) => cambiar("categoria", e.target.value)}
        invalid={Boolean(errores.categoria)}
        aria-required="true"
      >
        <option value="">Selecciona una categoría</option>
        <OpcionesCategoria />
      </Select>
    </Field>
  );

  return (
    <Card className="overflow-hidden">
      {encabezado}
      <form ref={form} onSubmit={enviar} noValidate>
        <div className="grid gap-7 px-5 py-6 sm:px-7">
          <SeccionFormulario titulo="Paciente">
            <Field
              label="Nombre del paciente"
              required
              error={errores.nombrePaciente}
              hint={
                autocompletado
                  ? "Completamos los datos con su última visita."
                  : "Empieza a escribir para buscar pacientes registrados."
              }
            >
              <Input
                value={valores.nombrePaciente}
                onChange={(e) => cambiarNombre(e.target.value)}
                list={listaId}
                autoComplete="off"
                placeholder="Nombre y apellidos"
                invalid={Boolean(errores.nombrePaciente)}
                aria-required="true"
              />
              <ListaNombres id={listaId} citas={citas} />
            </Field>
            <Field label="Expediente" hint="Opcional">
              <Input
                value={valores.expediente}
                onChange={(e) => cambiar("expediente", e.target.value)}
                placeholder="Ej. 2026-0184"
              />
            </Field>
          </SeccionFormulario>

          <SeccionFormulario titulo={tipo === "cita" ? "Cita" : "Ingreso"}>
            {tipo === "cita" && (
              <Field
                label="Fecha de la cita"
                required
                hint={valores.fecha ? `${diaDeLaSemana(valores.fecha)}, ${formatFechaLarga(valores.fecha)}` : undefined}
                error={errores.fecha}
              >
                <Input
                  type="date"
                  value={valores.fecha}
                  onChange={(e) => cambiar("fecha", e.target.value)}
                  invalid={Boolean(errores.fecha)}
                  aria-required="true"
                />
              </Field>
            )}
            <Field
              label={tipo === "cita" ? "Hora de la cita" : "Hora de llegada"}
              required
              hint={valores.hora ? formatHora(valores.hora) : undefined}
              error={errores.hora}
            >
              <Input
                type="time"
                value={valores.hora}
                onChange={(e) => cambiar("hora", e.target.value)}
                invalid={Boolean(errores.hora)}
                aria-required="true"
              />
            </Field>
            {campoCategoria}
          </SeccionFormulario>

          <SeccionFormulario titulo="Contacto">
            <Field
              label="Teléfono del paciente"
              hint={tipo === "cita" ? "Para confirmar la cita." : "Teléfono de contacto."}
              error={errores.telefonoPaciente}
            >
              <Input
                type="tel"
                value={valores.telefonoPaciente}
                onChange={(e) => cambiar("telefonoPaciente", e.target.value)}
                placeholder="0000 0000"
                invalid={Boolean(errores.telefonoPaciente)}
              />
            </Field>
            <Field
              label="Teléfono de un familiar"
              hint="Número alterno."
              error={errores.telefonoFamiliar}
            >
              <Input
                type="tel"
                value={valores.telefonoFamiliar}
                onChange={(e) => cambiar("telefonoFamiliar", e.target.value)}
                placeholder="0000 0000"
                invalid={Boolean(errores.telefonoFamiliar)}
              />
            </Field>
          </SeccionFormulario>
        </div>

        <PieFormulario>
          <Button type="submit" disabled={guardando}>
            {iconoBoton}
            {guardando ? "Guardando…" : textoBoton}
          </Button>
        </PieFormulario>
      </form>
    </Card>
  );
}

function FormNuevaCita() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const catInicial = searchParams.get("cat");

  return (
    <FormPaciente
      tipo="cita"
      inicial={{
        fecha: fechaDeParametro(searchParams.get("fecha")),
        categoria: esCategoria(catInicial) ? catInicial : "",
      }}
      encabezado={
        <EncabezadoFormulario icono={<Plus />} tono="rojo" titulo="Nueva cita">
          Registra al paciente y elige cuándo será la consulta.
        </EncabezadoFormulario>
      }
      textoBoton="Guardar cita"
      iconoBoton={<Plus width={18} height={18} />}
      onGuardar={(v) => {
        const categoria = v.categoria as Categoria;
        crearCita({ ...v, categoria });
        avisar(`Cita de ${v.nombrePaciente} guardada para el ${formatFechaCorta(v.fecha)} a las ${formatHora(v.hora)}.`);
        router.push(`/agenda/?fecha=${v.fecha}&cat=${categoria}`);
      }}
    />
  );
}

function FormReprogramar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const citas = useCitas();
  const form = useRef<HTMLFormElement>(null);

  const [seleccionada, setSeleccionada] = useState<string | null>(searchParams.get("cita"));
  const [nombre, setNombre] = useState("");
  const [expediente, setExpediente] = useState("");
  const [categoria, setCategoria] = useState<Categoria | "">("");
  const [nuevaFecha, setNuevaFecha] = useState("");
  const [nuevaHora, setNuevaHora] = useState("");
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cita = seleccionada ? citas.find((c) => c.id === seleccionada) : undefined;
  const { visibles, total } = useMemo(
    () => citasParaReprogramar(citas, { nombre, expediente, categoria, seleccionada }),
    [citas, nombre, expediente, categoria, seleccionada],
  );
  const errores = intentado ? validarReprogramacion(cita, nuevaFecha, nuevaHora) : {};

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (guardando) return;
    setIntentado(true);
    if (!cita || Object.keys(validarReprogramacion(cita, nuevaFecha, nuevaHora)).length > 0) {
      enfocarPrimerError(form.current);
      return;
    }
    setGuardando(true);
    reprogramarCita(cita.id, nuevaFecha, nuevaHora);
    avisar(`Cita de ${cita.nombrePaciente} movida al ${formatFechaCorta(nuevaFecha)} a las ${formatHora(nuevaHora)}.`);
    router.push(`/agenda/?fecha=${nuevaFecha}&cat=${cita.categoria}`);
  }

  return (
    <Card className="overflow-hidden">
      <EncabezadoFormulario icono={<CalendarHeart />} tono="azul" titulo="Reprogramar cita">
        Busca la cita, elígela y asígnale una nueva fecha y hora.
      </EncabezadoFormulario>

      <form ref={form} onSubmit={enviar} noValidate>
        <div className="grid gap-7 px-5 py-6 sm:px-7">
          <SeccionFormulario titulo="1. Buscar cita">
            <Field label="Nombre del paciente" className="sm:col-span-2">
              <Input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                list="nombres-conocidos-repro"
                autoComplete="off"
                placeholder="Nombre y apellidos"
              />
              <ListaNombres id="nombres-conocidos-repro" citas={citas} />
            </Field>
            <Field label="Expediente">
              <Input
                value={expediente}
                onChange={(e) => setExpediente(e.target.value)}
                placeholder="Ej. 2026-0184"
              />
            </Field>
            <Field label="Categoría">
              <Select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as Categoria | "")}
              >
                <option value="">Todas las categorías</option>
                <OpcionesCategoria />
              </Select>
            </Field>
          </SeccionFormulario>

          <fieldset className="min-w-0">
            <legend className="mb-3 text-xs font-semibold tracking-wider text-texto-suave uppercase">
              2. Elegir cita <span className="text-marca-400">*</span>
            </legend>
            {visibles.length === 0 ? (
              <EmptyState
                icon={<AlertTriangle width={24} height={24} />}
                title="No hay citas que coincidan"
                description="Ajusta el nombre, el expediente o la categoría."
              />
            ) : (
              <>
                <ul className="grid gap-2">
                  {visibles.map((c) => (
                    <li key={c.id}>
                      <OpcionCita
                        cita={c}
                        activa={c.id === seleccionada}
                        onElegir={() => setSeleccionada(c.id)}
                      />
                    </li>
                  ))}
                </ul>
                {total > visibles.length && (
                  <p className="mt-2 text-xs text-texto-suave">
                    Mostrando {visibles.length} de {total}. Usa los filtros para encontrar otra cita.
                  </p>
                )}
              </>
            )}
            {errores.cita && (
              <p role="alert" className="mt-2 text-xs font-medium text-marca-300">
                {errores.cita}
              </p>
            )}
          </fieldset>

          <SeccionFormulario titulo="3. Nueva fecha y hora">
            <Field
              label="Nueva fecha"
              required
              hint={nuevaFecha ? `${diaDeLaSemana(nuevaFecha)}, ${formatFechaLarga(nuevaFecha)}` : undefined}
              error={errores.fecha}
            >
              <Input
                type="date"
                value={nuevaFecha}
                onChange={(e) => setNuevaFecha(e.target.value)}
                invalid={Boolean(errores.fecha)}
                aria-required="true"
              />
            </Field>
            <Field
              label="Nueva hora"
              required
              hint={nuevaHora ? formatHora(nuevaHora) : undefined}
              error={errores.hora}
            >
              <Input
                type="time"
                value={nuevaHora}
                onChange={(e) => setNuevaHora(e.target.value)}
                invalid={Boolean(errores.hora)}
                aria-required="true"
              />
            </Field>
            {cita && (
              <p className="rounded-xl border border-borde bg-superficie-alta px-3.5 py-3 text-sm text-texto-suave sm:col-span-2">
                <span className="font-medium text-texto">{cita.nombrePaciente}</span>:{" "}
                {formatFechaCorta(cita.fecha)} {cita.hora && formatHora(cita.hora)} →{" "}
                <span className="font-medium text-texto">
                  {nuevaFecha ? formatFechaCorta(nuevaFecha) : "nueva fecha"}{" "}
                  {nuevaHora ? formatHora(nuevaHora) : "nueva hora"}
                </span>
              </p>
            )}
          </SeccionFormulario>
        </div>

        <PieFormulario>
          <Button type="submit" disabled={guardando}>
            <CalendarHeart width={18} height={18} />
            {guardando ? "Guardando…" : "Mover cita"}
          </Button>
        </PieFormulario>
      </form>
    </Card>
  );
}

/**
 * Punto 5 del pedido: el paciente que llega sin cita previa. Se registra sobre
 * la fecha de hoy y nace ya marcado como presente (lo hace `crearCita` a partir
 * del origen), porque llegar es justamente el motivo de anotarlo.
 */
function FormNuevoIngreso() {
  const router = useRouter();
  const hoy = hoyISO();

  return (
    <FormPaciente
      tipo="ingreso"
      inicial={{ fecha: hoy, hora: horaActual() }}
      encabezado={
        <EncabezadoFormulario icono={<DoorOpen />} tono="verde" titulo="Nuevo ingreso">
          Paciente que llegó sin cita previa. Queda registrado el{" "}
          <span className="font-medium text-texto">{formatFechaLarga(hoy)}</span> como presente.
        </EncabezadoFormulario>
      }
      textoBoton="Registrar ingreso"
      iconoBoton={<DoorOpen width={18} height={18} />}
      onGuardar={(v) => {
        crearCita({
          ...v,
          categoria: v.categoria as Categoria,
          fecha: hoy,
          origen: "nuevo-ingreso",
        });
        avisar(`Ingreso de ${v.nombrePaciente} registrado.`);
        router.push(`/agenda/?fecha=${hoy}`);
      }}
    />
  );
}

function OpcionCita({
  cita,
  activa,
  onElegir,
}: {
  cita: Cita;
  activa: boolean;
  onElegir: () => void;
}) {
  const meta = metaCategoria(cita.categoria);
  const Icono = ICONO_CATEGORIA[cita.categoria];
  const relativa = etiquetaRelativa(cita.fecha);
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={activa}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
        activa
          ? "border-marca-600 bg-marca-rojo/15"
          : "border-borde bg-superficie-alta hover:border-texto-suave/40",
      )}
    >
      <Icono width={18} height={18} className="shrink-0 text-texto-suave" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-texto">
          {cita.nombrePaciente || "Sin nombre"}
        </span>
        <span className="block text-xs text-texto-suave">
          {relativa ? `${relativa} · ` : ""}
          {formatFechaCorta(cita.fecha)}
          {cita.hora && ` · ${formatHora(cita.hora)}`} · {meta.label}
          {cita.expediente.trim() && ` · Exp. ${cita.expediente}`}
        </span>
      </span>
      {activa && <Check width={16} height={16} className="shrink-0 text-marca-300" />}
    </button>
  );
}
