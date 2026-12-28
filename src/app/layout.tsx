import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Avisos } from "@/components/Avisos";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "MediAgenda Demo · Sistema de citas",
  description:
    "Demo de agendamiento de citas de consulta general, pediatría, prenatal y oftalmología con confirmación telefónica. Todos los datos son ficticios.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0d1117",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="no-imprimir sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-marca-600 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Saltar al contenido
        </a>
        <DemoBanner />
        <Nav />
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 outline-none sm:px-6 sm:pt-8"
        >
          {children}
        </main>
        <Footer />
        <Avisos />
      </body>
    </html>
  );
}
