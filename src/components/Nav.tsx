"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ComponentType, type SVGProps } from "react";
import { cn } from "./ui";
import {
  Bell,
  CalendarHeart,
  ChevronRight,
  ClipboardList,
  FileText,
  Home,
  LogoDemo,
  Menu,
  Users,
  X,
} from "./icons";
import { ICONO_CATEGORIA } from "./iconos-dominio";
import { CATEGORIAS, pendientesDeHoy } from "@/lib/citas";
import { hoyISO } from "@/lib/fecha";
import { esRutaActiva, plural } from "@/lib/presentacion";
import { useCitas } from "@/lib/store";

interface Enlace {
  href: string;
  label: string;
  icono: ComponentType<SVGProps<SVGSVGElement>>;
}

const CALENDARIOS: Enlace[] = CATEGORIAS.map((c) => ({
  href: `/calendario/${c.slug}/`,
  label: c.label,
  icono: ICONO_CATEGORIA[c.slug],
}));

function claseEnlace(activo: boolean) {
  return cn(
    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
    activo
      ? "bg-marca-rojo/20 text-marca-300"
      : "text-texto-suave hover:bg-superficie-alta hover:text-texto",
  );
}

export function Nav() {
  const pathname = usePathname();
  const citas = useCitas();
  const hoy = hoyISO();
  const pendientes = pendientesDeHoy(citas, hoy);

  const inicio: Enlace = { href: "/", label: "Inicio", icono: Home };
  const agenda: Enlace = { href: "/agenda/", label: "Agenda", icono: ClipboardList };
  const pacientes: Enlace = { href: "/totales/", label: "Pacientes", icono: Users };
  const reportes: Enlace = { href: "/reportes/", label: "Reportes", icono: FileText };
  const principales = [inicio, agenda, pacientes, reportes];

  const [abierto, setAbierto] = useState(false);
  const menuId = useId();
  const menuMovilId = useId();
  const contenedor = useRef<HTMLDivElement>(null);
  const contenedorMovil = useRef<HTMLDivElement>(null);

  /**
   * Al cambiar de pantalla el menú sobra. Se ajusta durante el render y no en
   * un efecto —incluido el botón «atrás» del navegador— para no encadenar un
   * render extra con el menú todavía abierto.
   */
  const [rutaDelMenu, setRutaDelMenu] = useState(pathname);
  if (rutaDelMenu !== pathname) {
    setRutaDelMenu(pathname);
    setAbierto(false);
  }

  useEffect(() => {
    if (!abierto) return;

    function alPulsarFuera(e: MouseEvent) {
      const t = e.target as Node;
      if (!contenedor.current?.contains(t) && !contenedorMovil.current?.contains(t)) {
        setAbierto(false);
      }
    }
    function alTeclear(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAbierto(false);
        const botones = [contenedor.current, contenedorMovil.current]
          .map((c) => c?.querySelector("button"))
          .filter((b): b is HTMLButtonElement => Boolean(b && b.offsetParent));
        botones[0]?.focus();
      }
    }

    document.addEventListener("mousedown", alPulsarFuera);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("mousedown", alPulsarFuera);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  const calendarioActivo = CALENDARIOS.find((e) => esRutaActiva(pathname, e.href));

  function enlace({ href, label, icono: Icono }: Enlace, className?: string) {
    const esta = esRutaActiva(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={esta ? "page" : undefined}
        onClick={() => setAbierto(false)}
        className={cn(claseEnlace(esta), className)}
      >
        <Icono width={17} height={17} className="shrink-0" />
        {label}
      </Link>
    );
  }

  const panel =
    "aparecer absolute top-full z-40 mt-2 w-64 overflow-y-auto rounded-2xl border border-borde bg-superficie p-1.5 shadow-xl shadow-black/60";

  return (
    <header className="sticky top-0 z-30 border-b border-borde bg-fondo/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2.5 rounded-xl">
          <LogoDemo width={38} height={38} className="shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-semibold tracking-tight text-texto">
              MediAgenda
            </span>
            <span className="block truncate text-xs text-texto-suave">Sistema de citas</span>
          </span>
        </Link>

        <nav aria-label="Principal" className="ml-4 hidden items-center gap-1 lg:flex">
          {enlace(inicio)}
          {enlace(agenda)}
          {enlace(pacientes)}
          <div className="relative" ref={contenedor}>
            <button
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              aria-controls={menuId}
              className={claseEnlace(Boolean(calendarioActivo))}
            >
              <CalendarHeart width={17} height={17} />
              {calendarioActivo?.label ?? "Calendarios"}
              <ChevronRight
                width={14}
                height={14}
                className={cn("transition-transform", abierto ? "-rotate-90" : "rotate-90")}
              />
            </button>
            {abierto && (
              <div id={menuId} className={cn(panel, "left-0")}>
                <p className="px-3 pt-1.5 pb-1 text-xs font-medium text-texto-suave">
                  Calendario por categoría
                </p>
                {CALENDARIOS.map((e) => enlace(e))}
              </div>
            )}
          </div>
          {enlace(reportes)}
        </nav>

        <Link
          href="/agenda/"
          aria-label={
            pendientes > 0
              ? `${plural(pendientes, "cita")} de hoy sin confirmar`
              : "Agenda de hoy, sin citas pendientes"
          }
          title={
            pendientes > 0
              ? `${plural(pendientes, "cita")} de hoy sin confirmar`
              : "Agenda de hoy"
          }
            className="relative ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-texto-suave transition-colors hover:bg-superficie-alta hover:text-texto"
        >
          <Bell width={20} height={20} />
          {pendientes > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-marca-600 px-1 text-[10px] font-semibold tabular-nums text-white ring-2 ring-fondo">
              {pendientes}
            </span>
          )}
        </Link>

        <div className="relative shrink-0 lg:hidden" ref={contenedorMovil}>
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls={menuMovilId}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
              abierto
                ? "border-marca-600 bg-marca-rojo/20 text-marca-300"
                : "border-borde bg-superficie-alta text-texto-suave hover:text-texto",
            )}
          >
            {abierto ? <X width={20} height={20} /> : <Menu width={20} height={20} />}
          </button>

          {abierto && (
            <nav
              id={menuMovilId}
              aria-label="Secciones"
              className={cn(panel, "right-0 max-h-[calc(100dvh-6rem)]")}
            >
              {principales.map((e) => enlace(e, "min-h-11"))}
              <p className="mt-1.5 border-t border-borde px-3 pt-3 pb-1 text-xs font-medium text-texto-suave">
                Calendarios
              </p>
              {CALENDARIOS.map((e) => enlace(e, "min-h-11"))}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
