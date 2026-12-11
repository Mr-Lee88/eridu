import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, X, Quote } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { decidirDato } from "../acciones";

export const dynamic = "force-dynamic";

const ETIQUETAS: Record<string, string> = {
  tipo_documento: "Tipo de documento",
  organo: "Órgano",
  tipo_expediente: "Tipo de expediente",
  numero_expediente: "Número de expediente",
  fecha_auto: "Fecha del auto",
  quejoso: "Quejoso",
  autoridad_responsable: "Autoridad responsable",
  acto_reclamado: "Acto reclamado",
  plazo_mencionado: "Plazo mencionado",
};

const EXPLICACION: Record<string, string> = {
  VERIFICADO: "La cita existe en el texto y el valor tiene la forma esperada.",
  PROBABLE: "La cita existe en el texto, pero el valor no tiene la forma esperada.",
  POSIBLE: "No se pudo confirmar la cita en el texto. Revíselo con cuidado.",
};

export default async function Revisar({ params }: { params: Promise<{ id: string }> }) {
  await requerirDespacho();
  const { id } = await params;
  const supabase = await crearClienteServidor();

  const { data: doc } = await supabase
    .from("documento")
    .select("id, nombre_original, texto_ocr, modelo_ocr, creado_en, mime")
    .eq("id", id)
    .maybeSingle();

  if (!doc) notFound();

  const { data: datos } = await supabase
    .from("dato_extraido")
    .select("id, campo, valor, evidencia, banda, estado, modelo")
    .eq("documento_id", id)
    .order("campo");

  const pendientes = (datos ?? []).filter((d) => d.estado === "PROPUESTO");
  const resueltos = (datos ?? []).filter((d) => d.estado !== "PROPUESTO");

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-6xl">
      <Link
        href="/ocr"
        className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta"
      >
        <ArrowLeft className="size-4" />
        Documentos
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Revisión</p>
        <h1 className="serif mt-1 text-2xl sm:text-3xl text-tinta break-words">{doc.nombre_original}</h1>
        <p className="mt-2 text-xs text-tenue">
          Transcrito por <code>{doc.modelo_ocr}</code> ·{" "}
          {new Date(doc.creado_en).toLocaleString("es-MX")}
        </p>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        {/* Lo que la IA propone. Nada de esto es del expediente todavía. */}
        <section>
          <div className="flex items-baseline justify-between gap-4">
          <h2 className="serif text-2xl text-tinta">Datos propuestos</h2>
          <Link
            href={`/amparo/${id}`}
            className="text-sm text-abeto-claro hover:underline underline-offset-2 shrink-0"
          >
            Armar la demanda →
          </Link>
        </div>
          <p className="mt-1 text-xs text-tenue leading-relaxed">
            El modelo no califica su propia confianza. Devuelve el valor y la cita literal de dónde
            lo sacó; la banda la asigna ERIDU comprobando que esa cita exista de verdad en el texto.
          </p>
          <p className="mt-1.5 text-xs text-ambar leading-relaxed">
            <strong>VERIFICADO quiere decir «coherente con la transcripción», no «correcto».</strong>{" "}
            Si el escaneo se leyó mal, el dato heredará ese error y aun así saldrá verificado.
            Contraste contra el documento, que está a la derecha.
          </p>

          {!datos?.length ? (
            <p className="mt-4 rounded-sm border border-borde bg-superficie px-5 py-6 text-sm text-tenue">
              No se extrajo ningún campo de este documento.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {[...pendientes, ...resueltos].map((d) => (
                <li
                  key={d.id}
                  className={
                    "rounded-sm border px-4 py-3 " +
                    (d.estado === "APLICADO"
                      ? "border-exito-borde bg-exito-fondo"
                      : d.estado === "DESCARTADO"
                        ? "border-borde bg-superficie opacity-60"
                        : "border-borde bg-superficie")
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] uppercase tracking-wider text-tenue">
                        {ETIQUETAS[d.campo] ?? d.campo}
                      </p>
                      <p className="mt-0.5 text-sm text-tinta break-words">
                        {d.valor ?? <span className="text-tenue italic">no aparece</span>}
                      </p>
                    </div>
                    <span
                      className={
                        "shrink-0 rounded-sm px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide banda-" +
                        d.banda.toLowerCase()
                      }
                      title={EXPLICACION[d.banda]}
                    >
                      {d.banda}
                    </span>
                  </div>

                  {d.evidencia && (
                    <p className="mt-2 flex gap-1.5 text-xs text-tenue italic leading-relaxed">
                      <Quote className="size-3 shrink-0 mt-0.5" />
                      «{d.evidencia}»
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] text-tenue">{EXPLICACION[d.banda]}</p>

                  {d.estado === "PROPUESTO" ? (
                    <div className="mt-3 flex gap-2">
                      <form action={decidirDato}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="documento_id" value={id} />
                        <input type="hidden" name="estado" value="APLICADO" />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-sm bg-abeto px-3 py-1.5
                                     text-xs text-white transition-colors hover:bg-abeto-claro"
                        >
                          <Check className="size-3" />
                          Aprobar
                        </button>
                      </form>
                      <form action={decidirDato}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="documento_id" value={id} />
                        <input type="hidden" name="estado" value="DESCARTADO" />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-sm border border-borde px-3 py-1.5
                                     text-xs text-tenue transition-colors hover:text-tinta"
                        >
                          <X className="size-3" />
                          Descartar
                        </button>
                      </form>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-tenue">
                      {d.estado === "APLICADO" ? "Aprobado por usted" : "Descartado"}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* La transcripción literal. */}
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="serif text-2xl text-tinta">Transcripción</h2>
            <a href={`/documento/${id}`} target="_blank" rel="noreferrer"
               className="shrink-0 text-sm text-abeto-claro hover:underline underline-offset-2">
              Abrir el original →
            </a>
          </div>
          <p className="mt-1 text-xs text-tenue">
            Literal, con las erratas del original. Es contra este texto que se comprueban las citas.
          </p>
          <pre className="mt-4 max-h-[36rem] overflow-auto whitespace-pre-wrap rounded-sm border
                          border-borde bg-superficie px-5 py-4 text-xs leading-relaxed text-tinta
                          font-sans">
            {doc.texto_ocr}
          </pre>
        </section>
      </div>
    </div>
  );
}
