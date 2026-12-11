import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { Formulario } from "./formulario";

export default async function NuevoCliente() {
  await requerirDespacho();
  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-2xl">
      <Link href="/clientes" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
        <ArrowLeft className="size-4" />
        Clientes
      </Link>
      <header className="mt-3 pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Clientes</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Dar de alta un cliente</h1>
        <p className="mt-2 text-sm text-tenue leading-relaxed">
          Solo el nombre es obligatorio. Lo demás se puede completar después, y el acceso al
          portal se concede desde su ficha.
        </p>
      </header>
      <Formulario />
    </div>
  );
}
