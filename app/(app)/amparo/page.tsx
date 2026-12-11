import Link from "next/link";
import { Gavel, FilePlus2, ScanLine } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ESTADO: Record<string, string> = {
  borrador: "Borrador",
  revisada: "Revisada",
  presentada: "Presentada",
  descartada: "Descartada",
};

export default async function Amparo() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const { data: demandas } = await supabase
    .from("demanda")
    .select("id, titulo, estado, creado_en, secciones, asunto(clave)")
    .is("archivada_en", null)
    .order("creado_en", { ascending: false });

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Demandas de amparo</p>
          <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Constructor de demandas</h1>
          <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
            Arma el escrito de demanda de amparo indirecto para presentarlo. Siempre como
            <strong> borrador para revisión y firma de abogado</strong>.
          </p>
        </div>
        <Link href="/amparo/nueva"
              className="h-10 px-4 rounded-sm bg-abeto text-sm font-medium text-white
                         transition-colors hover:bg-abeto-claro inline-flex items-center gap-2">
          <FilePlus2 className="size-4" />
          Nueva demanda
        </Link>
      </header>

      {!demandas?.length ? (
        <div className="mt-8 rounded-sm border border-borde bg-superficie px-6 py-10 text-center">
          <Gavel className="size-7 mx-auto text-tenue" />
          <p className="serif mt-3 text-xl text-tinta">Todavía no hay demandas</p>
          <p className="mt-2 text-sm text-tenue max-w-lg mx-auto leading-relaxed">
            Puede empezar de cero contestando el formulario, o partir de un documento: si ya
            analizó el acto reclamado en Lectura de documentos, los datos aprobados se pueden
            aprovechar.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/amparo/nueva"
                  className="h-10 px-4 rounded-sm bg-abeto text-sm text-white inline-flex items-center gap-2">
              <FilePlus2 className="size-4" />
              Construir una demanda
            </Link>
            <Link href="/ocr"
                  className="h-10 px-4 rounded-sm border border-borde text-sm text-tenue
                             inline-flex items-center gap-2 hover:text-tinta">
              <ScanLine className="size-4" />
              Partir de un documento
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 space-y-2.5">
          {demandas.map((d) => {
            const s = (d.secciones ?? {}) as { faltantes?: string[]; categoria?: string };
            const asunto = Array.isArray(d.asunto) ? d.asunto[0] : d.asunto;
            return (
              <li key={d.id}>
                <Link href={`/amparo/demanda/${d.id}`}
                      className="block rounded-sm border border-borde bg-superficie px-5 py-4
                                 transition-colors hover:border-abeto-claro">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="rounded-sm bg-oro-tenue px-2 py-0.5 text-[11px] text-ambar">
                      {ESTADO[d.estado] ?? d.estado}
                    </span>
                    {asunto?.clave && <span className="text-xs text-tenue">{asunto.clave}</span>}
                    {s.categoria && <span className="text-xs text-tenue">{s.categoria}</span>}
                  </div>
                  <p className="serif mt-1.5 text-base text-tinta">{d.titulo}</p>
                  {s.faltantes?.length ? (
                    <p className="mt-1 text-xs text-ambar">
                      {s.faltantes.length} dato(s) por completar antes de presentar
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
