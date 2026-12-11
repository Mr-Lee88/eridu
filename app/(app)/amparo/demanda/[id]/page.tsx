import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle, Check, Search, TrendingUp } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { BotonImprimir } from "../../[id]/imprimir";
import { marcarRevisada } from "../../acciones";
import "../../[id]/demanda.css";

export const dynamic = "force-dynamic";

const FALTA = "[POR CONFIRMAR]";

type Precepto = { precepto: string; por_que: string; origen: string };
type Concepto = { titulo: string; precepto: string; desarrollo: string };

export default async function VerDemanda({ params }: { params: Promise<{ id: string }> }) {
  await requerirDespacho();
  const { id } = await params;
  const supabase = await crearClienteServidor();

  const { data: d } = await supabase
    .from("demanda")
    .select("*, asunto(clave, caratula)")
    .eq("id", id)
    .maybeSingle();
  if (!d) notFound();

  const intake = (d.intake ?? {}) as Record<string, unknown>;
  const s = (d.secciones ?? {}) as {
    acto_redactado?: string;
    antecedentes?: string[];
    conceptos?: Concepto[];
    suspension?: string | null;
    categoria?: string;
    categoria_razon?: string;
    faltantes?: string[];
  };
  const preceptos = (d.preceptos ?? []) as Precepto[];
  const autoridades = (intake.autoridades ?? []) as { nombre: string; naturaleza: string }[];
  const ordenadoras = autoridades.filter((a) => a.naturaleza === "ordenadora");
  const ejecutoras = autoridades.filter((a) => a.naturaleza === "ejecutora");
  const otras = autoridades.filter((a) => !["ordenadora", "ejecutora"].includes(a.naturaleza));
  const v = (k: string) => (intake[k] ? String(intake[k]) : null);
  const pideSuspension = Boolean(intake.pide_suspension);
  const sinTercero = Boolean(intake.tercero_sin);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8">
      <div className="no-imprimir max-w-5xl">
        <Link href="/amparo" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
          <ArrowLeft className="size-4" />
          Demandas de amparo
        </Link>

        <header className="mt-3 pb-5 border-b border-borde flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">
              {d.estado === "revisada" ? "Revisada" : "Borrador"}
            </p>
            <h1 className="serif mt-1 text-2xl sm:text-3xl text-tinta">{d.titulo}</h1>
            {s.categoria && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-tenue">
                <TrendingUp className="size-3.5 text-oro-texto" />
                Clasificada como <strong>{s.categoria}</strong>
                {s.categoria_razon && ` — ${s.categoria_razon}`}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {d.estado !== "revisada" && (
              <form action={marcarRevisada}>
                <input type="hidden" name="id" value={id} />
                <button className="h-11 px-4 rounded-sm border border-abeto text-sm text-abeto
                                   hover:bg-abeto-tenue inline-flex items-center gap-2">
                  <Check className="size-4" />
                  Marcar revisada
                </button>
              </form>
            )}
            <BotonImprimir />
          </div>
        </header>

        <div className="mt-5 space-y-3 max-w-3xl">
          <p className="rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo leading-relaxed">
            <strong>Borrador para revisión y firma de abogado.</strong> Los preceptos que siguen
            son <strong>propuestas</strong>, no fundamentos verificados: confirme que cada uno
            encaja antes de presentar. ERIDU no cita tesis ni calcula la oportunidad.
          </p>

          {s.faltantes?.length ? (
            <div className="rounded-sm border border-aviso-borde bg-aviso-fondo px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ambar">
                <AlertTriangle className="size-4" />
                Falta esto para poder presentar
              </p>
              <ul className="mt-1.5 space-y-1">
                {s.faltantes.map((f) => (
                  <li key={f} className="text-xs text-ambar leading-relaxed">· {f}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {preceptos.length > 0 && (
            <div className="rounded-sm border border-borde bg-superficie px-4 py-3">
              <p className="text-sm font-medium text-tinta">
                Preceptos propuestos — confirme cada uno
              </p>
              <ul className="mt-2 space-y-2">
                {preceptos.map((p) => (
                  <li key={p.precepto} className="flex items-start gap-2.5 text-sm">
                    <span className={
                      "shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] uppercase tracking-wide " +
                      (p.origen === "patron" ? "bg-oro-tenue text-ambar" : "bg-abeto-tenue text-abeto")
                    }>
                      {p.origen === "patron" ? "del patrón" : "del acto"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-tinta font-medium">{p.precepto}</span>
                      <span className="text-tenue"> — {p.por_que}</span>
                      <Link href={`/knowledge?q=${encodeURIComponent(p.precepto)}`}
                            className="ml-1.5 inline-flex items-center gap-1 whitespace-nowrap text-xs
                                       text-abeto-claro hover:underline underline-offset-2">
                        <Search className="size-3" />
                        buscar criterios
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ───────── El escrito ───────── */}
      <div className="hoja-oficio">
        <header className="membrete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eridu-sello.png" alt="ERIDU Consultores Jurídicos" className="membrete-logo" />
          <div className="membrete-datos">
            <p>Litigio estratégico y amparo</p>
            <p>contacto@eridu.mx</p>
          </div>
        </header>
        <div className="membrete-regla" />

        <div className="escrito">
          <p className="destinatario">
            <b>C. JUEZ DE DISTRITO EN TURNO</b>
            <br />P R E S E N T E .
          </p>

          <p className="proemio">
            <b>{v("quejoso") ?? FALTA}</b>, {v("promueve") ?? "por propio derecho"}, señalando como
            domicilio para oír y recibir notificaciones el ubicado en{" "}
            {v("domicilio_notificaciones") ?? FALTA}
            {v("autorizados") ? `, y autorizando en términos del artículo 12 de la Ley de Amparo a ${v("autorizados")}` : `, y autorizando en términos del artículo 12 de la Ley de Amparo a ${FALTA}`}
            , ante usted con el debido respeto comparezco y expongo:
          </p>

          <p className="intro">
            Que con fundamento en los artículos 103, fracción I, y 107, fracción IV, de la
            Constitución Política de los Estados Unidos Mexicanos, así como 1.º, fracción I, 107,
            fracción II, y 108 de la Ley de Amparo, vengo a solicitar el{" "}
            <b>AMPARO Y PROTECCIÓN DE LA JUSTICIA FEDERAL</b>, para lo cual manifiesto:
          </p>

          <h3>I. NOMBRE Y DOMICILIO DEL QUEJOSO</h3>
          <p>
            {v("quejoso") ?? FALTA}, con domicilio para oír notificaciones en{" "}
            {v("domicilio_notificaciones") ?? FALTA}.
          </p>

          <h3>II. NOMBRE Y DOMICILIO DEL TERCERO INTERESADO</h3>
          <p>
            {sinTercero
              ? "Bajo protesta de decir verdad, manifiesto que no tengo conocimiento de que exista tercero interesado en el presente juicio."
              : (v("tercero") ?? FALTA)}
          </p>

          <h3>III. AUTORIDADES RESPONSABLES</h3>
          <p>
            {ordenadoras.length > 0 && (<><b>a) Ordenadoras:</b> {ordenadoras.map((a) => a.nombre).join("; ")}.<br /></>)}
            {ejecutoras.length > 0 && (<><b>b) Ejecutoras:</b> {ejecutoras.map((a) => a.nombre).join("; ")}.<br /></>)}
            {otras.length > 0 && (<>{otras.map((a) => a.nombre).join("; ")}.</>)}
            {autoridades.length === 0 && FALTA}
          </p>

          <h3>IV. ACTO RECLAMADO</h3>
          <p>{s.acto_redactado ?? FALTA}</p>

          <h3>V. BAJO PROTESTA DE DECIR VERDAD, ANTECEDENTES</h3>
          {s.antecedentes?.length ? (
            <ol className="hechos">
              {s.antecedentes.map((h, i) => <li key={i}>{h}</li>)}
            </ol>
          ) : (
            <p className="pendiente">{FALTA} — narrar los antecedentes.</p>
          )}

          <h3>VI. PRECEPTOS CONSTITUCIONALES Y LEGALES VIOLADOS</h3>
          {preceptos.length ? (
            <p>
              Se estiman violados en perjuicio del quejoso los siguientes preceptos:{" "}
              {preceptos.map((p) => p.precepto).join("; ")}.{" "}
              <span className="nota">
                (Propuestos por ERIDU a partir del acto descrito y de lo invocado en demandas
                semejantes. Confirme su pertinencia antes de presentar.)
              </span>
            </p>
          ) : (
            <p className="pendiente">{FALTA}</p>
          )}

          <h3>VII. CONCEPTOS DE VIOLACIÓN</h3>
          {s.conceptos?.length ? (
            s.conceptos.map((c, i) => (
              <div key={i}>
                <p>
                  <b>
                    {["PRIMERO", "SEGUNDO", "TERCERO", "CUARTO", "QUINTO", "SEXTO"][i] ?? `${i + 1}.`}
                    . {c.titulo}
                  </b>
                  {c.precepto && <span className="nota"> ({c.precepto})</span>}
                </p>
                <p>{c.desarrollo}</p>
              </div>
            ))
          ) : (
            <p className="pendiente">{FALTA}</p>
          )}
          <p className="nota">
            Los conceptos de violación anteriores son un <b>borrador argumentativo</b>. No se
            apoyan en tesis ni jurisprudencia: para sostenerlos con criterios verificados, consulte
            Jurisprudencia y tesis, donde cada criterio trae su registro digital.
          </p>

          {pideSuspension ? (
            <>
              <h3>SUSPENSIÓN DEL ACTO RECLAMADO</h3>
              <p>
                {s.suspension ??
                  "Con fundamento en los artículos 125, 128 y 138 de la Ley de Amparo, se solicita la suspensión provisional y, en su momento, la definitiva del acto reclamado."}
              </p>
            </>
          ) : null}

          <h3>PUNTOS PETITORIOS</h3>
          <p>
            <b>PRIMERO.</b> Tenerme por presentado promoviendo juicio de amparo indirecto.
            <br />
            {pideSuspension && (
              <>
                <b>SEGUNDO.</b> Conceder la suspensión provisional y, en su oportunidad, la
                definitiva.
                <br />
              </>
            )}
            <b>{pideSuspension ? "TERCERO" : "SEGUNDO"}.</b> En su momento, conceder el
            amparo y protección de la Justicia Federal.
          </p>

          <p className="protesto">PROTESTO LO NECESARIO</p>
          <p className="lugar">
            {FALTA}, a {FALTA} <span className="nota">(lugar y fecha de presentación).</span>
          </p>

          <div className="firma">
            <span className="raya" />
            <p><b>{v("quejoso") ?? FALTA}</b></p>
          </div>

          <p className="pie-aviso">
            Borrador generado por ERIDU. Requiere revisión y firma de abogado. Los preceptos son
            propuestas sin verificar y lo marcado {FALTA} debe completarse antes de presentar.
          </p>
        </div>
      </div>
    </div>
  );
}
