import Link from "next/link";
import { AlertTriangle, Home } from "@/components/icons";
import { EmptyState, claseBoton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="sr-only">Página no encontrada</h1>
      <EmptyState
        icon={<AlertTriangle width={26} height={26} />}
        title="No encontramos esta página"
        description="El enlace puede estar incompleto o la sección ya no existe."
        action={
          <Link href="/" className={claseBoton()}>
            <Home width={18} height={18} />
            Volver al inicio
          </Link>
        }
      />
    </div>
  );
}
