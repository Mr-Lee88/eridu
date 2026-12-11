import Link from "next/link";
import { FileText, Eye, EyeOff, ScanLine, Download, Archive, Filter } from "lucide-react";
import { requerirSesion, esDelDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Subir } from "./subir";
import { cambiarVisibilidad, archivarDocumento } from "./acciones";

export const dynamic = "force-dynamic";

const TIPOS: Record<string, string> = {
  demanda: "Demanda",
  auto: "Auto",
  acuerdo: "Acuerdo",
  sentencia: "Sentencia",
  oficio: "Oficio",
  acuse: "Acuse",
  prueba: "Prueba",
  anexo: "Anexo",
  identificacion: "Identificación",
  otro: "Otro",
};

function tamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function fecha(iso: string | null): string {
  if (!iso) return "";
  const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${meses[m - 1]} ${a}`;
}

export default async function Documentos({
  searchParams,
}: {
  searchParams: Promise<{ asunto?: string; tipo?: string }>;
}) {
  const perfil = await requerirSesion();
  const despacho = esDelDespacho(perfil);
  const { asunto: filtroAsunto, tipo: filtroTipo } = await searchParams;
  const supabase = await crearClienteServidor();

  let consulta = supabase
    .from("documento")
    .select("id, nombre_original, mime, tamano, tipo_documental, fecha_documento, descripcion, visible_cliente, texto_ocr, creado_en, asunto(id, clave, caratula)")
    .is("archivado_en", null)
    .order("creado_en", { ascending: false });

  if (filtroAsunto) consulta = consulta.eq("asunto_id", filtroAsunto);
  if (filtroTipo) consulta = consulta.eq("tipo_documental", filtroTipo);

  const [{ data: documentos }, { data: asuntos }] = await Promise.all([
    consulta,
    supabase.from("asunto").select("id, clave, caratula").is("archivado_en", null).order("clave", { ascending: false }),
  ]);

  const conOcr = (documentos ?? []).filter((d) => d.texto_ocr).length;

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-5xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Documentos</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Documentos y pruebas</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          {documentos?.length ?? 0} documento(s), {conOcr} con lectura hecha. Guardados en
          almacenamiento privado: no tienen dirección pública, y cada vez que se abre uno se firma
          un enlace que caduca en dos minutos.
        </p>
      </header>

      {despacho && (
        <div className="mt-6">
          <Subir asuntos={(asuntos ?? []) as { id: string; clave: string; caratula: string }[]} />
        </div>
      )}

      {/* Filtros en la URL: se pueden compartir y volver a ellos. */}
      {(asuntos?.length ?? 0) > 0 && (
        <form method="get" className="mt-6 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="fa" className="block text-[11px] uppercase tracking-wider text-tenue mb-1">
              Expediente
            </label>
            <select id="fa" name="asunto" defaultValue={filtroAsunto ?? ""}
                    className="h-10 rounded-sm border border-borde bg-white px-3 text-sm text-tinta">
              <option value="">Todos</option>
              {asuntos!.map((a) => (
                <option key={a.id} value={a.id}>{a.clave}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ft" className="block text-[11px] uppercase tracking-wider text-tenue mb-1">
              Tipo
            </label>
            <select id="ft" name="tipo" defaultValue={filtroTipo ?? ""}
                    className="h-10 rounded-sm border border-borde bg-white px-3 text-sm text-tinta">
              <option value="">Todos</option>
              {Object.entries(TIPOS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <button className="h-10 px-4 rounded-sm border border-borde text-sm text-tenue
                             hover:text-tinta inline-flex items-center gap-1.5">
            <Filter className="size-4" />
            Filtrar
          </button>
          {(filtroAsunto || filtroTipo) && (
            <Link href="/documentos" className="h-10 px-3 text-sm text-abeto-claro
                                                inline-flex items-center hover:underline underline-offset-2">
              Quitar filtros
            </Link>
          )}
        </form>
      )}

      {!documentos?.length ? (
        <p className="mt-8 rounded-sm border border-borde bg-superficie px-5 py-10 text-center text-sm text-tenue">
          No hay documentos{filtroAsunto || filtroTipo ? " con esos filtros" : " todavía"}.
        </p>
      ) : (
        <ul className="mt-6 space-y-2.5">
          {documentos.map((d) => {
            const a = Array.isArray(d.asunto) ? d.asunto[0] : d.asunto;
            return (
              <li key={d.id} className="rounded-sm border border-borde bg-superficie px-5 py-4">
                <div className="flex items-start gap-3">
                  <FileText className="size-4 text-tenue shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-tinta break-words">{d.nombre_original}</p>
                    <p className="mt-0.5 text-xs text-tenue">
                      {TIPOS[d.tipo_documental] ?? d.tipo_documental}
                      {d.fecha_documento && ` · ${fecha(d.fecha_documento)}`}
                      {" · "}{tamano(d.tamano)}
                      {a?.clave && (
                        <>
                          {" · "}
                          <Link href={`/expedientes/${a.id}`}
                                className="text-abeto-claro hover:underline underline-offset-2">
                            {a.clave}
                          </Link>
                        </>
                      )}
                    </p>
                    {d.descripcion && (
                      <p className="mt-1 text-xs text-tenue leading-relaxed">{d.descripcion}</p>
                    )}
                  </div>

                  {despacho && (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] text-tenue"
                          title={d.visible_cliente ? "El cliente lo ve en su portal" : "Solo el despacho"}>
                      {d.visible_cliente ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      {d.visible_cliente ? "visible" : "interno"}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a href={`/documento/${d.id}`} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1.5 text-xs text-abeto-claro
                                hover:underline underline-offset-2">
                    <Download className="size-3.5" />
                    Abrir el original
                  </a>

                  {d.texto_ocr ? (
                    <Link href={`/ocr/${d.id}`}
                          className="inline-flex items-center gap-1.5 text-xs text-abeto-claro
                                     hover:underline underline-offset-2">
                      <ScanLine className="size-3.5" />
                      Ver la lectura
                    </Link>
                  ) : despacho ? (
                    <span className="text-xs text-tenue">
                      Sin lectura — se hace desde Lectura de documentos
                    </span>
                  ) : null}

                  {despacho && (
                    <>
                      <form action={cambiarVisibilidad}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="visible" value={d.visible_cliente ? "0" : "1"} />
                        <button className="inline-flex items-center gap-1.5 text-xs text-tenue hover:text-tinta">
                          {d.visible_cliente ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          {d.visible_cliente ? "Ocultar al cliente" : "Mostrar al cliente"}
                        </button>
                      </form>
                      <form action={archivarDocumento}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="inline-flex items-center gap-1.5 text-xs text-tenue hover:text-tinta">
                          <Archive className="size-3.5" />
                          Archivar
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {despacho && (
        <p className="mt-6 text-xs text-tenue leading-relaxed max-w-2xl">
          <strong>Nada se borra, se archiva.</strong> Un documento archivado deja de verse pero
          sigue existiendo: en un expediente, perder una constancia es peor que tener de más.
        </p>
      )}
    </div>
  );
}
