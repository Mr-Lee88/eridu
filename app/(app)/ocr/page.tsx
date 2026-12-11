import Link from "next/link";
import { FileText, ScanLine } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Subir } from "./subir";

export const dynamic = "force-dynamic";

export default async function Ocr() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const { data: recientes } = await supabase
    .from("documento")
    .select("id, nombre_original, creado_en, modelo_ocr")
    .not("texto_ocr", "is", null)
    .is("archivado_en", null)
    .order("creado_en", { ascending: false })
    .limit(8);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">OCR</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Lectura de documentos</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          Transcribe el documento tal cual —sin corregir erratas— y después propone los campos del
          expediente. <strong>Nada se guarda en el expediente sin que usted lo apruebe.</strong>
        </p>
      </header>

      <Subir />

      <section className="mt-10">
        <h2 className="serif text-2xl text-tinta">Documentos leídos</h2>
        {!recientes?.length ? (
          <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
            Todavía no hay documentos. Suba el primero arriba.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
            {recientes.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/ocr/${d.id}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-abeto-tenue"
                >
                  <FileText className="size-4 text-tenue shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-sm text-tinta">
                    {d.nombre_original}
                  </span>
                  <span className="shrink-0 text-xs text-tenue tabular-nums">
                    {new Date(d.creado_en).toLocaleString("es-MX", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-8 flex items-start gap-2 text-xs text-tenue leading-relaxed max-w-2xl">
        <ScanLine className="size-4 shrink-0 mt-0.5" />
        <span>
          La transcripción se guarda literal, con las erratas del original. Si el escaneo dice
          «DESTRUBLE», ERIDU guarda «DESTRUBLE»: corregirlo en silencio ocultaría que el documento
          venía así.
        </span>
      </p>
    </div>
  );
}
