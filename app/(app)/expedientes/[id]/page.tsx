import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Scale, Users, Eye, EyeOff, ScanLine } from "lucide-react";
import { requerirSesion, esDelDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CARACTER: Record<string, string> = {
  quejoso: "Quejoso",
  autoridad_responsable: "Autoridad responsable",
  tercero_interesado: "Tercero interesado",
  ministerio_publico: "Ministerio Público",
  representante: "Representante",
  autorizado: "Autorizado",
};

const TIPO_ACT: Record<string, string> = {
  auto: "Auto",
  acuerdo: "Acuerdo",
  sentencia: "Sentencia",
  promocion: "Promoción",
  notificacion: "Notificación",
  audiencia: "Audiencia",
  oficio: "Oficio",
  nota: "Nota",
};

function fecha(iso: string | null): string {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-").map(Number);
  const meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  // El mes no se abrevia.
  return `${d} de ${meses[m - 1]} de ${a}`;
}

export default async function Expediente({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await requerirSesion();
  const { id } = await params;
  const supabase = await crearClienteServidor();

  const { data: a } = await supabase
    .from("asunto")
    .select("id, clave, caratula, tipo, numero_expediente, organo, materia, acto_reclamado, estado, fecha_presentacion, cliente_id, cliente(nombre, correo)")
    .eq("id", id)
    .maybeSingle();

  if (!a) notFound();

  const [{ data: partes }, { data: actuaciones }, { data: documentos }] = await Promise.all([
    supabase.from("parte").select("id, caracter, nombre, naturaleza").eq("asunto_id", id).order("caracter"),
    supabase.from("actuacion").select("id, tipo, titulo, descripcion, fecha, surte_efectos, visible_cliente")
      .eq("asunto_id", id).is("archivado_en", null).order("fecha", { ascending: false }),
    supabase.from("documento").select("id, nombre_original, tipo_documental, fecha_documento, texto_ocr, visible_cliente")
      .eq("asunto_id", id).is("archivado_en", null).order("creado_en", { ascending: false }),
  ]);

  const cliente = Array.isArray(a.cliente) ? a.cliente[0] : a.cliente;
  const clienteId = (a as { cliente_id?: string }).cliente_id;
  const despacho = esDelDespacho(perfil);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-5xl">
      <Link href="/expedientes" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
        <ArrowLeft className="size-4" />
        Expedientes
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="rounded-sm bg-oro-tenue px-2.5 py-0.5 text-xs font-medium text-ambar tabular-nums">
            {a.clave}
          </span>
          <span className="text-xs uppercase tracking-wider text-tenue">{a.estado}</span>
        </div>
        <h1 className="serif mt-2 text-3xl text-tinta leading-snug">{a.caratula}</h1>
        <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 text-sm">
          {cliente?.nombre && (
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-tenue">Cliente</dt>
              <dd className="mt-0.5">
                {despacho && clienteId ? (
                  <Link href={`/clientes/${clienteId}`}
                        className="text-abeto-claro hover:underline underline-offset-2">
                    {cliente.nombre}
                  </Link>
                ) : (
                  <span className="text-tinta">{cliente.nombre}</span>
                )}
              </dd>
            </div>
          )}
          <Dato etiqueta="Órgano" valor={a.organo} />
          <Dato etiqueta="Expediente" valor={a.numero_expediente ?? "Sin presentar"} />
          <Dato etiqueta="Materia" valor={a.materia} />
          <Dato etiqueta="Presentada" valor={a.fecha_presentacion ? fecha(a.fecha_presentacion) : "—"} />
        </dl>
        {a.acto_reclamado && (
          <div className="mt-4 rounded-sm border border-borde bg-superficie px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-tenue">Acto reclamado</p>
            <p className="mt-1 text-sm text-tinta leading-relaxed">{a.acto_reclamado}</p>
          </div>
        )}
      </header>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
        <section>
          <h2 className="serif text-2xl text-tinta">Línea de tiempo</h2>
          {!actuaciones?.length ? (
            <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-6 text-sm text-tenue">
              Sin actuaciones registradas.
            </p>
          ) : (
            <ol className="mt-4 relative border-l border-borde ml-2">
              {actuaciones.map((ac) => (
                <li key={ac.id} className="relative pl-6 pb-6 last:pb-0">
                  <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-oro" />
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xs uppercase tracking-wider text-tenue">
                      {TIPO_ACT[ac.tipo] ?? ac.tipo}
                    </span>
                    <span className="text-xs text-tinta tabular-nums">{fecha(ac.fecha)}</span>
                    {despacho && (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] text-tenue"
                        title={ac.visible_cliente ? "El cliente lo ve en su portal" : "Solo el despacho"}
                      >
                        {ac.visible_cliente ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                        {ac.visible_cliente ? "visible al cliente" : "interno"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-tinta">{ac.titulo}</p>
                  {ac.descripcion && (
                    <p className="mt-1 text-sm text-tenue leading-relaxed">{ac.descripcion}</p>
                  )}
                  {ac.surte_efectos && (
                    <p className="mt-1 text-xs text-tenue">
                      Surte efectos el {fecha(ac.surte_efectos)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-8">
          {despacho && (
          <section>
            <h2 className="serif text-2xl text-tinta flex items-center gap-2">
              <Users className="size-5 text-tenue" />
              Partes
            </h2>
            {!partes?.length ? (
              <p className="mt-3 text-sm text-tenue">Sin partes registradas.</p>
            ) : (
              <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
                {partes.map((p) => (
                  <li key={p.id} className="px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-tenue">
                      {CARACTER[p.caracter] ?? p.caracter}
                      {p.naturaleza && p.naturaleza !== "no_precisa" && ` · ${p.naturaleza}`}
                    </p>
                    <p className="mt-0.5 text-sm text-tinta leading-snug">{p.nombre}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          )}

          <section>
            <h2 className="serif text-2xl text-tinta flex items-center gap-2">
              <FileText className="size-5 text-tenue" />
              {despacho ? "Documentos" : "Documentos compartidos"}
            </h2>
            {!documentos?.length ? (
              <p className="mt-3 text-sm text-tenue">Sin documentos.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {documentos.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-sm border border-borde bg-superficie px-4 py-3"
                  >
                    <p className="text-sm text-tinta break-words">{d.nombre_original}</p>
                    <p className="mt-0.5 text-xs text-tenue">
                      {d.tipo_documental}
                      {d.fecha_documento && ` · ${fecha(d.fecha_documento)}`}
                    </p>
                    {!despacho && (
                      <a href={`/documento/${d.id}`} target="_blank" rel="noreferrer"
                         className="mt-2 inline-flex items-center gap-1 text-xs text-abeto-claro
                                    hover:underline underline-offset-2">
                        Abrir
                      </a>
                    )}
                    {despacho && d.texto_ocr && (
                      <div className="mt-2 flex gap-3">
                        <Link
                          href={`/ocr/${d.id}`}
                          className="inline-flex items-center gap-1 text-xs text-abeto-claro hover:underline underline-offset-2"
                        >
                          <ScanLine className="size-3" />
                          Revisar lectura
                        </Link>
                        <Link
                          href={`/amparo/${d.id}`}
                          className="inline-flex items-center gap-1 text-xs text-abeto-claro hover:underline underline-offset-2"
                        >
                          <Scale className="size-3" />
                          Armar demanda
                        </Link>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor?: string | null }) {
  if (!valor) return null;
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-tenue">{etiqueta}</dt>
      <dd className="mt-0.5 text-tinta capitalize-first">{valor}</dd>
    </div>
  );
}
