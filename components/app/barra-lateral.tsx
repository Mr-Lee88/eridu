import Link from "next/link";
import {
  Building2, FolderOpen, CalendarDays, Timer, Scale, FileText,
  ScanLine, Users, Sparkles, Gavel, Library, ShieldCheck,
} from "lucide-react";
import { salir } from "@/app/auth/acciones";
import type { Perfil } from "@/lib/sesion";

/**
 * Los doce módulos, siempre visibles.
 *
 * Los que todavía no existen se marcan «en construcción» y no son enlaces. Es a
 * propósito: enseñar el plan completo da la medida del sistema, y marcar lo que
 * falta es lo que hace creíble lo que sí está. Un menú que promete pantallas que
 * no abren se descubre en el primer clic.
 */

type Modulo = {
  clave: string;
  nombre: string;
  icono: React.ComponentType<{ className?: string }>;
  ruta?: React.ComponentProps<typeof Link>["href"];
};

// Solo lleva `ruta` lo que de verdad abre. Lo demás se marca «en obra» y no
// es enlace: un menú que promete pantallas que no existen se descubre en el
// primer clic, y ante un jurado eso cuesta más que no tenerlas.
const MODULOS: Modulo[] = [
  { clave: "core", nombre: "Próximos vencimientos", icono: Building2, ruta: "/" },
  { clave: "cases", nombre: "Expedientes", icono: FolderOpen, ruta: "/expedientes" },
  { clave: "knowledge", nombre: "Jurisprudencia y tesis", icono: Library, ruta: "/knowledge" },
  { clave: "ocr", nombre: "Lectura de documentos", icono: ScanLine, ruta: "/ocr" },
  { clave: "amparo", nombre: "Demandas de amparo", icono: Gavel, ruta: "/ocr" },

  { clave: "agenda", nombre: "Agenda", icono: CalendarDays, ruta: "/agenda" },
  { clave: "plazos", nombre: "Plazos", icono: Timer, ruta: "/plazos" },
  { clave: "suspension", nombre: "Suspensión", icono: Scale },
  { clave: "docs", nombre: "Documentos", icono: FileText },
  { clave: "portal", nombre: "Portal del cliente", icono: Users },
  { clave: "intelligence", nombre: "Inteligencia artificial", icono: Sparkles },
  { clave: "shield", nombre: "Seguridad y auditoría", icono: ShieldCheck },
];

export function BarraLateral({ perfil }: { perfil: Perfil }) {
  return (
    <aside className="w-60 shrink-0 bg-abeto text-white flex flex-col min-h-screen">
      <div className="px-5 py-6 border-b border-white/10 flex justify-center">
        {/* El logo trae el nombre y la leyenda. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/eridu-sello.png" alt="ERIDU Consultores Jurídicos" className="h-24 w-auto" />
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {MODULOS.map((m) => {
          const Icono = m.icono;
          const contenido = (
            <>
              <Icono className="size-4 shrink-0" />
              <span className="flex-1">{m.nombre}</span>
              {!m.ruta && (
                <span className="text-[10px] uppercase tracking-wide text-white/35">
                  en obra
                </span>
              )}
            </>
          );

          return m.ruta ? (
            <Link
              key={m.clave}
              href={m.ruta}
              className="flex items-center gap-3 px-5 py-2.5 text-sm text-white/85
                         transition-colors hover:bg-white/10 hover:text-white"
            >
              {contenido}
            </Link>
          ) : (
            <div
              key={m.clave}
              className="flex items-center gap-3 px-5 py-2.5 text-sm text-white/35 cursor-default"
              title="Módulo del plan, todavía no construido"
            >
              {contenido}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-sm text-white/90 truncate">{perfil.nombre}</p>
        <p className="text-[11px] uppercase tracking-wide text-white/40 mt-0.5">{perfil.rol}</p>
        {/* Salir es POST. Nunca un enlace: Next precarga los enlaces visibles. */}
        <form action={salir} className="mt-3">
          <button
            type="submit"
            className="text-xs text-white/50 transition-colors hover:text-white underline-offset-2 hover:underline"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  );
}
