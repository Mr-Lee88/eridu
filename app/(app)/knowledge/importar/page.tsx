import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Subir } from "./subir";

export const dynamic = "force-dynamic";

export default async function Importar() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const { count } = await supabase.from("criterio").select("*", { count: "exact", head: true });
  const { data: origenes } = await supabase
    .from("criterio")
    .select("origen_archivo")
    .not("origen_archivo", "is", null)
    .limit(500);

  const porArchivo = new Map<string, number>();
  for (const o of origenes ?? []) {
    const k = o.origen_archivo as string;
    porArchivo.set(k, (porArchivo.get(k) ?? 0) + 1);
  }

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-3xl">
      <Link href="/knowledge" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
        <ArrowLeft className="size-4" />
        Jurisprudencia y tesis
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Jurisprudencia y tesis</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Traer criterios de la Corte</h1>
        <p className="mt-2 text-sm text-tenue leading-relaxed">
          Del Repositorio Institucional del Bicentenario. En el acervo hay{" "}
          <strong>{count ?? 0}</strong> criterios.
        </p>
      </header>

      <section className="mt-6 rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="text-sm font-medium text-tinta">Cómo se obtiene la descarga</h2>
        <ol className="mt-2.5 space-y-1.5 text-sm text-tenue leading-relaxed list-decimal pl-5">
          <li>
            Entre al{" "}
            <a
              href="https://bicentenario.scjn.gob.mx/repositorio-scjn/"
              target="_blank"
              rel="noreferrer"
              className="text-abeto-claro hover:underline underline-offset-2 inline-flex items-center gap-1"
            >
              Repositorio de la SCJN
              <ExternalLink className="size-3" />
            </a>{" "}
            y elija la fuente: tesis, precedentes, votos, acuerdos o sentencias.
          </li>
          <li>Filtre por época, año, instancia, órgano o materia.</li>
          <li>
            Descargue. El sitio entrega un <strong>ZIP</strong> con el CSV y un{" "}
            <strong>acuse en PDF que lleva el SHA-256</strong> del conjunto.
          </li>
          <li>Súbalo aquí tal cual, sin descomprimir.</li>
        </ol>
        <p className="mt-3 text-xs text-tenue leading-relaxed">
          El tope del sitio es de <strong>100 registros por descarga</strong>. Para volúmenes
          mayores, la propia Corte remite a solicitar una cita. ERIDU no consulta a la SCJN por su
          cuenta: sus servidores rechazan a cualquier cliente que no sea un navegador, y ese
          control no se rodea.
        </p>
      </section>

      <Subir />

      {porArchivo.size > 0 && (
        <section className="mt-10">
          <h2 className="serif text-2xl text-tinta">De dónde salió el acervo</h2>
          <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
            {[...porArchivo.entries()].map(([archivo, n]) => (
              <li key={archivo} className="flex items-center gap-3 px-5 py-3">
                <ShieldCheck className="size-4 text-verde shrink-0" />
                <span className="flex-1 min-w-0 truncate text-sm text-tinta">{archivo}</span>
                <span className="shrink-0 text-xs text-tenue tabular-nums">{n} criterio(s)</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-tenue">
            Cada criterio recuerda de qué archivo vino. Si alguien pregunta de dónde salió una
            cita, la respuesta está aquí.
          </p>
        </section>
      )}
    </div>
  );
}
