import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Formulario } from "./formulario";

export const dynamic = "force-dynamic";

export default async function NuevaDemanda() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const [{ data: asuntos }, { data: global }] = await Promise.all([
    supabase.from("asunto").select("id, clave, caratula").is("archivado_en", null).order("clave", { ascending: false }),
    supabase.from("patron_demanda").select("demandas").eq("clave", "GLOBAL").maybeSingle(),
  ]);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-3xl">
      <Link href="/amparo" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
        <ArrowLeft className="size-4" />
        Demandas de amparo
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Demandas de amparo</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Construir una demanda</h1>
        <p className="mt-2 text-sm text-tenue leading-relaxed">
          Conteste lo que sepa. ERIDU redacta el borrador apoyándose en lo que hicieron{" "}
          <strong>{global?.demandas ?? 99} demandas de amparo indirecto reales</strong> del mismo
          tipo: qué preceptos invocaron y qué temas tomaron sus conceptos de violación.
        </p>
      </header>

      <Formulario asuntos={(asuntos ?? []) as { id: string; clave: string; caratula: string }[]} />
    </div>
  );
}
