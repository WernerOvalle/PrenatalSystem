import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-borde bg-superficie shadow-sm shadow-black/40",
        className,
      )}
    >
      {children}
    </div>
  );
}

export type VarianteBoton = "primary" | "secondary" | "ghost" | "danger";
export type TamanoBoton = "sm" | "md" | "grande";

const BOTON_BASE =
  "inline-flex cursor-pointer items-center justify-center rounded-xl font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-fondo disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const BOTON_VARIANTES: Record<VarianteBoton, string> = {
  primary:
    "bg-marca-600 text-white shadow-sm shadow-black/40 hover:bg-marca-700 focus-visible:ring-marca-400",
  secondary:
    "border border-borde bg-superficie-alta text-texto hover:border-marca-700 hover:bg-borde/60 focus-visible:ring-marca-400",
  ghost: "text-texto-suave hover:bg-superficie-alta hover:text-texto focus-visible:ring-marca-400",
  danger:
    "border border-marca-700 bg-marca-700/20 text-marca-300 hover:bg-marca-700/35 focus-visible:ring-marca-400",
};

const BOTON_TAMANOS: Record<TamanoBoton, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  /** Los dos botones grandes del prototipo (276×72 px). */
  grande: "h-[72px] w-full px-6 text-base gap-3",
};

/**
 * Clases del botón sin el elemento `<button>`, para dárselas a un `<Link>`.
 * Un `<button>` dentro de un `<a>` es HTML inválido.
 */
export function claseBoton(
  variant: VarianteBoton = "primary",
  size: TamanoBoton = "md",
  className?: string,
): string {
  return cn(BOTON_BASE, BOTON_VARIANTES[variant], BOTON_TAMANOS[size], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: VarianteBoton;
  size?: TamanoBoton;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={claseBoton(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export type Tono = "gris" | "rojo" | "oro" | "azul" | "verde" | "cancelado";

const TONOS: Record<Tono, string> = {
  gris: "bg-superficie-alta text-texto-suave ring-borde",
  rojo: "bg-marca-rojo/20 text-marca-300 ring-marca-rojo/50",
  oro: "bg-marca-oro/15 text-marca-oro ring-marca-oro/40",
  azul: "bg-marca-azul/25 text-marca-azul-claro ring-marca-azul/60",
  verde: "bg-marca-verde/20 text-marca-verde-claro ring-marca-verde/50",
  cancelado: "bg-superficie-alta text-texto-suave ring-marca-700/70 line-through",
};

export function Badge({
  children,
  tono = "gris",
  className,
}: {
  children: ReactNode;
  tono?: Tono;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONOS[tono],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-center gap-1 text-sm font-medium text-texto">
        {label}
        {required && (
          <span className="text-marca-400" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-medium text-marca-300">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-texto-suave">{hint}</span>
      ) : null}
    </label>
  );
}

const controlBase =
  "w-full rounded-xl border bg-superficie-alta px-3.5 text-sm text-texto shadow-sm shadow-black/20 transition-colors placeholder:text-texto-suave/70 focus:outline-none focus:ring-2 focus:ring-marca-400 focus:border-marca-400";

const borderIdle = "border-borde hover:border-texto-suave/40";
const borderError = "border-marca-400";

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(controlBase, "h-11", invalid ? borderError : borderIdle, className)}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        "h-11 appearance-none bg-[length:1.25rem] bg-[right_0.75rem_center] bg-no-repeat pr-9",
        invalid ? borderError : borderIdle,
        className,
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%239aa7b4' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
      {...props}
    >
      {children}
    </select>
  );
}

export type TonoIcono = "rojo" | "oro" | "azul" | "verde" | "gris";

export const TONOS_ICONO: Record<TonoIcono, string> = {
  rojo: "bg-marca-rojo/20 text-marca-300",
  oro: "bg-marca-oro/15 text-marca-oro",
  azul: "bg-marca-azul/25 text-marca-azul-claro",
  verde: "bg-marca-verde/20 text-marca-verde-claro",
  gris: "bg-superficie-alta text-texto-suave",
};

export const TONOS_BARRA: Record<TonoIcono, string> = {
  rojo: "bg-marca-rojo",
  oro: "bg-marca-oro",
  azul: "bg-marca-azul",
  verde: "bg-marca-verde",
  gris: "bg-texto-suave",
};

export function IconoTono({
  tono,
  children,
  className,
}: {
  tono: TonoIcono;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
        TONOS_ICONO[tono],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BarraProgreso({
  valor,
  tono = "verde",
  label,
}: {
  valor: number;
  tono?: TonoIcono;
  label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={valor}
      className="h-1.5 w-full overflow-hidden rounded-full bg-superficie-alta"
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", TONOS_BARRA[tono])}
        style={{ width: `${valor}%` }}
      />
    </div>
  );
}

export function Stat({
  icon,
  value,
  label,
  detalle,
  tono = "rojo",
  className,
  children,
}: {
  icon: ReactNode;
  value: ReactNode;
  label: string;
  detalle?: string;
  tono?: TonoIcono;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Card className={cn("flex h-full flex-col gap-3 p-4 sm:p-5", className)}>
      <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <div className="text-sm font-medium text-texto-suave">{label}</div>
          <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-texto">
            {value}
          </div>
        </div>
        <IconoTono tono={tono}>{icon}</IconoTono>
      </div>
      {detalle && <p className="text-xs text-texto-suave">{detalle}</p>}
      {children}
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-borde bg-superficie/50 px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-borde bg-superficie-alta text-texto-suave">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-texto">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-texto-suave">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  icon,
  action,
  tono,
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  tono?: TonoIcono;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        {icon && (
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
              tono ? TONOS_ICONO[tono] : "bg-marca-600 text-white shadow-sm shadow-black/40",
            )}
          >
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-texto">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-texto-suave">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function TituloSeccion({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-semibold tracking-tight text-texto">{children}</h2>
      {action}
    </div>
  );
}

export function claseFiltro(activo: boolean): string {
  return cn(
    "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors",
    activo
      ? "border-marca-600 bg-marca-600 text-white"
      : "border-borde bg-superficie-alta text-texto-suave hover:border-texto-suave/40 hover:text-texto",
  );
}

export function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="grid animate-pulse gap-4">
      <div className="h-12 w-64 max-w-full rounded-xl bg-superficie" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl border border-borde bg-superficie" />
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-borde bg-superficie" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
