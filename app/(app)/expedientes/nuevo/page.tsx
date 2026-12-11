import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Formulario } from "./formulario";

export const dynamic = "force-dynamic";

export default async function NuevoExpediente() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const { data: clientes } = await supabase
    .from("cliente")
    .select("id, nombre, perfil_id")
    .is("archivado_en", null)
    .order("nombre");

  return (
    <div className="px-4 sm:px-8 py-8 max-w-3xl">
      <Link
        href="/expedientes"
        className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta"
      >
        <ArrowLeft className="size-4" />
        Expedientes
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Expedientes</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Abrir un expediente</h1>
      </header>

      <Formulario
        clientes={(clientes ?? []).map((c) => ({
          id: c.id as string,
          nombre: c.nombre as string,
          tiene_portal: Boolean(c.perfil_id),
        }))}
      />
    </div>
  );
}
