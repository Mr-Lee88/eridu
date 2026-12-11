import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { montoCompleto } from "@/lib/cantidades";
import { crearClienteServidor } from "@/lib/supabase/server";
import { PatronDemanda, type Patron } from "@/components/app/patron-demanda";
import { BotonImprimir } from "./imprimir";
import "./demanda.css";

export const dynamic = "force-dynamic";

/** Lo que falta se marca, nunca se rellena. */
const FALTA = "[POR CONFIRMAR]";

function fechaEnLetra(iso: string | null): string {
  if (!iso) return FALTA;
  const meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const letras = ["cero","uno","dos","tres","cuatro","cinco","seis","siete","ocho","nueve","diez",
    "once","doce","trece","catorce","quince","dieciséis","diecisiete","dieciocho","diecinueve","veinte",
    "veintiuno","veintidós","veintitrés","veinticuatro","veinticinco","veintiséis","veintisiete",
    "veintiocho","veintinueve","treinta","treinta y uno"];
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d) return iso;
  // El mes nunca se abrevia en un escrito del foro.
  return `${letras[d] ?? d} de ${meses[m - 1]} de ${a}`;
}

function pesos(v: string | null): string {
  if (!v) return FALTA;
  const n = Number(String(v).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n === 0) return v;
  // Cifra y letra, como se asienta en un escrito.
  return montoCompleto(n);
}

export default async function Demanda({ params }: { params: Promise<{ id: string }> }) {
  await requerirDespacho();
  const { id } = await params;
  const supabase = await crearClienteServidor();

  const { data: doc } = await supabase
    .from("documento")
    .select("id, nombre_original, asunto(clave, caratula, patron_clave)")
    .eq("id", id)
    .maybeSingle();
  if (!doc) notFound();

  // El patrón del tipo de demanda: lo que hicieron otras 99 reales.
  const asunto = Array.isArray(doc.asunto) ? doc.asunto[0] : doc.asunto;
  const clavePatron = asunto?.patron_clave ?? null;

  const [{ data: patron }, { data: global }, { data: avisos }] = await Promise.all([
    clavePatron
      ? supabase.from("patron_demanda").select("*").eq("clave", clavePatron).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("patron_demanda").select("demandas").eq("clave", "GLOBAL").maybeSingle(),
    supabase.from("aviso_patron").select("texto").eq("tipo", "advertencia").order("orden"),
  ]);

  const { data: datos } = await supabase
    .from("dato_extraido")
    .select("campo, valor, banda, estado")
    .eq("documento_id", id);

  // SOLO entran los datos que una persona aprobó. Lo propuesto y no revisado
  // no llega al escrito: ese es el punto de toda la arquitectura.
  const aprobados = new Map(
    (datos ?? []).filter((d) => d.estado === "APLICADO").map((d) => [d.campo, d.valor]),
  );
  const sinAprobar = (datos ?? []).filter((d) => d.estado === "PROPUESTO").length;

  const v = (k: string) => aprobados.get(k) ?? null;
  const o = (k: string) => v(k) ?? FALTA;

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8">
      <div className="no-imprimir max-w-5xl">
        <Link href={`/ocr/${id}`} className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
          <ArrowLeft className="size-4" />
          Volver a la revisión
        </Link>

        <header className="mt-3 pb-5 border-b border-borde flex items-end justify-between gap-6 flex-wrap">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Amparo</p>
            <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Demanda de amparo indirecto</h1>
            <p className="mt-2 text-sm text-tenue">
              Armada con los datos que usted aprobó de «{doc.nombre_original}».
            </p>
          </div>
          <BotonImprimir />
        </header>

        <div className="mt-5 space-y-3 max-w-3xl">
          {sinAprobar > 0 && (
            <p className="flex items-start gap-2 rounded-sm border border-aviso-borde bg-aviso-fondo px-4 py-3 text-sm text-ambar">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>
                Hay <strong>{sinAprobar}</strong> dato(s) propuestos sin revisar. No entran al
                escrito hasta que usted los apruebe.
              </span>
            </p>
          )}
          <p className="rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo leading-relaxed">
            <strong>Esto es un borrador para revisión y firma de abogado.</strong> Los conceptos de
            violación y la oportunidad de la demanda los redacta y verifica usted: ERIDU no los
            inventa. Todo lo que aparezca como {FALTA} debe completarse antes de presentar.
          </p>
        </div>
      </div>

      {/* Orientación estadística. Fuera de la impresión: ayuda a redactar,
          no forma parte del escrito que se presenta. */}
      {patron && (
        <div className="no-imprimir mt-6 max-w-3xl">
          <PatronDemanda
            patron={patron as unknown as Patron}
            totalCorpus={global?.demandas ?? 99}
            advertencias={(avisos ?? []).map((a) => a.texto as string)}
          />
        </div>
      )}

      {/* ───────────── El escrito, en tamaño oficio ───────────── */}
      <div className="hoja-oficio">
        <header className="membrete">
          {/* El logo ya trae el nombre y la leyenda: no se repiten. */}
          {/* `img` y no `next/image` a propósito: esto se imprime, y el
              optimizador sirve formatos que la impresión no siempre resuelve. */}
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
            <b>C. JUEZ DE DISTRITO EN MATERIA ADMINISTRATIVA EN TURNO</b>
            <br />
            P R E S E N T E .
          </p>

          <p className="proemio">
            <b>{o("quejoso")}</b>, por conducto de quien suscribe en su carácter de representante
            legal, señalando como domicilio para oír y recibir toda clase de notificaciones el
            ubicado en {FALTA}, y autorizando en los términos del artículo 12 de la Ley de Amparo a
            los profesionistas {FALTA}, ante usted con el debido respeto comparezco y expongo:
          </p>

          <p className="intro">
            Que por medio del presente escrito, y con fundamento en los artículos 103, fracción I,
            y 107, fracción IV, de la Constitución Política de los Estados Unidos Mexicanos, así
            como 1.º, fracción I, 107, fracción II, y 108 de la Ley de Amparo, vengo a solicitar el
            <b> AMPARO Y PROTECCIÓN DE LA JUSTICIA FEDERAL</b> contra los actos que más adelante se
            precisan, para lo cual, en cumplimiento del artículo 108 de la ley de la materia,
            manifiesto:
          </p>

          <h3>I. NOMBRE Y DOMICILIO DEL QUEJOSO</h3>
          <p>
            {o("quejoso")}, con domicilio en {o("domicilio_quejoso")}.
          </p>

          <h3>II. NOMBRE Y DOMICILIO DEL TERCERO INTERESADO</h3>
          <p>
            Bajo protesta de decir verdad, manifiesto que {FALTA} <span className="nota">(indicar
            si existe tercero interesado o manifestar que no se tiene conocimiento de su
            existencia).</span>
          </p>

          <h3>III. AUTORIDADES RESPONSABLES</h3>
          <p>
            <b>a) Ordenadora:</b> {o("autoridad_ordenadora")}.
            <br />
            <b>b) Ejecutora:</b>{" "}
            {v("autoridad_ejecutora") ?? (
              <>
                {FALTA} <span className="nota">(el documento analizado no la precisa).</span>
              </>
            )}
          </p>

          <h3>IV. ACTO RECLAMADO</h3>
          <p>
            Se reclama {o("acto_reclamado")}, contenido en el oficio número{" "}
            <b>{o("numero_oficio")}</b>, de fecha {fechaEnLetra(v("fecha_acto"))}, dictado dentro
            del expediente administrativo {o("expediente_administrativo")}, así como todas sus
            consecuencias de hecho y de derecho.
          </p>

          <h3>V. BAJO PROTESTA DE DECIR VERDAD, ANTECEDENTES</h3>
          <ol className="hechos">
            <li>
              Con fecha {fechaEnLetra(v("fecha_acto"))}, la autoridad señalada como ordenadora
              emitió el oficio {o("numero_oficio")}, mediante el cual {o("acto_reclamado")}.
            </li>
            <li>
              Dicho acto fue notificado a la quejosa el{" "}
              {fechaEnLetra(v("fecha_notificacion"))}, según consta en la razón asentada por el
              notificador adscrito a la autoridad responsable.
            </li>
            <li>
              En el propio acto se impuso sanción económica por la cantidad de{" "}
              <b>{pesos(v("monto_sancion"))}</b>, y se concedió a la quejosa un plazo de{" "}
              {o("plazo_concedido")}.
            </li>
            <li>
              {FALTA}{" "}
              <span className="nota">
                (relatar los demás antecedentes que consten a la quejosa).
              </span>
            </li>
          </ol>

          <h3>VI. PRECEPTOS CONSTITUCIONALES VIOLADOS</h3>
          <p>
            Se estiman violados en perjuicio de la quejosa los artículos 14 y 16 de la Constitución
            Política de los Estados Unidos Mexicanos, en sus vertientes de audiencia previa,
            legalidad y debida fundamentación y motivación.{" "}
            <span className="nota">
              (La autoridad invocó como fundamento: {o("preceptos_invocados")}. Verificar y ampliar
              los preceptos violados conforme al caso.)
            </span>
          </p>

          <h3>VII. CONCEPTOS DE VIOLACIÓN</h3>
          <p className="pendiente">
            {FALTA} — <span className="nota">
              Los conceptos de violación los redacta el abogado. ERIDU no los genera: argumentar es
              criterio profesional, y un concepto inventado por una máquina no se puede sostener en
              audiencia.
            </span>
          </p>

          <h3>SUSPENSIÓN DEL ACTO RECLAMADO</h3>
          <p>
            Con fundamento en los artículos 125, 128 y 138 de la Ley de Amparo, solicito se conceda
            la <b>suspensión provisional y en su momento la definitiva</b> del acto reclamado, para
            el efecto de que las cosas se mantengan en el estado que guardan y no se ejecute el
            retiro de la circulación ni la inmovilización del parque vehicular.
          </p>
          <p>
            Para el caso de que se estime que la suspensión puede ocasionar daños o perjuicios a
            tercero, se manifiesta la disposición de otorgar la garantía que ese H. Juzgado fije en
            términos del artículo 132 de la Ley de Amparo, tomando como referencia el monto de{" "}
            <b>{pesos(v("monto_sancion"))}</b> impuesto en el acto reclamado.{" "}
            <span className="nota">
              (El monto de la garantía lo fija el juzgador; esta cifra es solo la sanción que consta
              en el acto.)
            </span>
          </p>

          <h3>PRUEBAS</h3>
          <p>
            <b>1. DOCUMENTAL PÚBLICA.</b> Consistente en el original del oficio{" "}
            {o("numero_oficio")}, con la razón de notificación de fecha{" "}
            {fechaEnLetra(v("fecha_notificacion"))}.
            <br />
            <b>2. INSTRUMENTAL DE ACTUACIONES</b> y <b>3. PRESUNCIONAL LEGAL Y HUMANA</b>, en todo
            lo que favorezca a los intereses de la quejosa.
          </p>

          <h3>PUNTOS PETITORIOS</h3>
          <p>
            <b>PRIMERO.</b> Tenerme por presentado en los términos del presente escrito,
            promoviendo juicio de amparo indirecto.
            <br />
            <b>SEGUNDO.</b> Conceder la suspensión provisional y, en su oportunidad, la definitiva.
            <br />
            <b>TERCERO.</b> En su momento, conceder el amparo y protección de la Justicia Federal.
          </p>

          <p className="protesto">PROTESTO LO NECESARIO</p>
          <p className="lugar">
            {FALTA}, a {FALTA} <span className="nota">(lugar y fecha de presentación).</span>
          </p>

          <div className="firma">
            <span className="raya" />
            <p>
              <b>{o("quejoso")}</b>
            </p>
            <p>Por conducto de su representante legal</p>
          </div>

          <p className="pie-aviso">
            Borrador generado por ERIDU a partir del documento analizado. Requiere revisión y firma
            de abogado. Los datos marcados {FALTA} deben completarse antes de su presentación.
          </p>
        </div>
      </div>
    </div>
  );
}
