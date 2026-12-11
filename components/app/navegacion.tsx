"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2, FolderOpen, CalendarDays, Timer, Scale, FileText,
  ScanLine, Sparkles, Gavel, Library, ShieldCheck, Menu, X, Users,
} from "lucide-react";
import { salir } from "@/app/auth/acciones";
import type { Perfil } from "@/lib/sesion";

/**
 * La navegación, en sus tres tamaños.
 *
 * En computadora es una columna fija. En tablet y celular desaparece y deja una
 * barra superior con el sello y un botón; al tocarlo, el menú entra desde la
 * izquierda. Esto no es decoración: un abogado consulta un plazo desde el
 * teléfono en el pasillo del juzgado, y una columna fija de 15rem ahí no cabe.
 *
 * Solo lleva `ruta` lo que de verdad abre. Lo demás se marca «en obra» y no es
 * enlace: un menú que promete pantallas que no existen se descubre al primer
 * toque.
 */

type Modulo = {
  clave: string;
  nombre: string;
  icono: React.ComponentType<{ className?: string }>;
  ruta?: React.ComponentProps<typeof Link>["href"];
};

/**
 * Lo que ve el cliente en su portal. No es una versión recortada del menú del
 * despacho: es otro menú. Un cliente no necesita el constructor de demandas ni
 * el cómputo de plazos, y enseñarle puertas que no puede abrir es decirle que
 * hay algo que se le oculta.
 */
const MODULOS_CLIENTE: Modulo[] = [
  { clave: "mis-asuntos", nombre: "Mis asuntos", icono: FolderOpen, ruta: "/expedientes" },
  { clave: "mis-docs", nombre: "Mis documentos", icono: FileText, ruta: "/documentos" },
  { clave: "mi-agenda", nombre: "Mi agenda", icono: CalendarDays, ruta: "/agenda" },
];

const MODULOS: Modulo[] = [
  { clave: "core", nombre: "Próximos vencimientos", icono: Building2, ruta: "/" },
  { clave: "cases", nombre: "Expedientes", icono: FolderOpen, ruta: "/expedientes" },
  { clave: "clientes", nombre: "Clientes", icono: Users, ruta: "/clientes" },
  { clave: "agenda", nombre: "Agenda", icono: CalendarDays, ruta: "/agenda" },
  { clave: "plazos", nombre: "Plazos", icono: Timer, ruta: "/plazos" },
  { clave: "knowledge", nombre: "Jurisprudencia y tesis", icono: Library, ruta: "/knowledge" },
  { clave: "ocr", nombre: "Lectura de documentos", icono: ScanLine, ruta: "/ocr" },
  { clave: "amparo", nombre: "Demandas de amparo", icono: Gavel, ruta: "/amparo" },
  { clave: "suspension", nombre: "Suspensión", icono: Scale, ruta: "/suspension" },
  { clave: "docs", nombre: "Documentos", icono: FileText, ruta: "/documentos" },
  { clave: "intelligence", nombre: "Inteligencia artificial", icono: Sparkles, ruta: "/inteligencia" },
  { clave: "shield", nombre: "Seguridad y auditoría", icono: ShieldCheck, ruta: "/seguridad" },
];

function Menu_({ perfil, alNavegar }: { perfil: Perfil; alNavegar?: () => void }) {
  const ruta = usePathname();
  const esCliente = perfil.rol === "cliente";
  const modulos = esCliente ? MODULOS_CLIENTE : MODULOS;
  return (
    <>
      <div className="px-5 py-6 border-b border-white/10 flex justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/eridu-sello.png"
          alt="ERIDU Consultores Jurídicos"
          className="h-32 w-auto lg:h-36"
        />
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {modulos.map((m) => {
          const Icono = m.icono;
          const activo = m.ruta === ruta || (m.ruta !== "/" && ruta.startsWith(String(m.ruta)));
          const contenido = (
            <>
              <Icono className="size-4 shrink-0" />
              <span className="flex-1">{m.nombre}</span>
              {!m.ruta && (
                <span className="text-[10px] uppercase tracking-wide text-white/35">en obra</span>
              )}
            </>
          );

          return m.ruta ? (
            <Link
              key={m.clave}
              href={m.ruta}
              onClick={alNavegar}
              className={
                "flex items-center gap-3 px-5 py-3 text-sm transition-colors " +
                (activo
                  ? "bg-white/10 text-white border-l-2 border-oro"
                  : "text-white/85 hover:bg-white/10 hover:text-white border-l-2 border-transparent")
              }
            >
              {contenido}
            </Link>
          ) : (
            <div
              key={m.clave}
              className="flex items-center gap-3 px-5 py-3 text-sm text-white/35 cursor-default border-l-2 border-transparent"
              title="Módulo del plan, todavía no construido"
            >
              {contenido}
            </div>
          );
        })}
      </nav>

      {esCliente && (
        <p className="px-5 pb-3 text-[11px] text-white/45 leading-relaxed">
          Está viendo su portal. Aquí solo aparecen sus asuntos y lo que su despacho decidió
          compartirle.
        </p>
      )}

      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-sm text-white/90 truncate">{perfil.nombre}</p>
        <p className="text-[11px] uppercase tracking-wide text-white/40 mt-0.5">
          {esCliente ? "cliente" : perfil.rol}
        </p>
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
    </>
  );
}

export function Navegacion({ perfil }: { perfil: Perfil }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      {/* Computadora */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-abeto text-white flex-col min-h-screen">
        <Menu_ perfil={perfil} />
      </aside>

      {/* Tablet y celular: barra superior */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center gap-3 bg-abeto px-4 h-16">
        <button
          onClick={() => setAbierto(true)}
          aria-label="Abrir el menú"
          className="text-white/90 p-1.5 -ml-1.5"
        >
          <Menu className="size-6" />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/eridu-sello.png" alt="ERIDU" className="h-11 w-auto" />
        <span className="ml-auto text-[10px] uppercase tracking-[0.2em] text-white/45 truncate max-w-[9rem]">
          {perfil.rol}
        </span>
      </header>
      <div className="lg:hidden h-16" aria-hidden />

      {/* El menú que entra */}
      {abierto && (
        <>
          <button
            aria-label="Cerrar el menú"
            onClick={() => setAbierto(false)}
            className="lg:hidden fixed inset-0 z-40 bg-black/45"
          />
          <div className="lg:hidden fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-abeto text-white flex flex-col overflow-y-auto">
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar el menú"
              className="absolute right-3 top-3 text-white/70 p-1.5"
            >
              <X className="size-5" />
            </button>
            <Menu_ perfil={perfil} alNavegar={() => setAbierto(false)} />
          </div>
        </>
      )}
    </>
  );
}
