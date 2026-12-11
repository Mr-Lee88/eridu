import Link from "next/link";
import { Search, ShieldCheck, Upload } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Resultado = {
  id: string;
  registro_digital: string;
  rubro: string | null;
  clave: string | null;
  tipo: string | null;
  epoca: string | null;
  instancia: string | null;
  organo: string | null;
  materia: string | null;
  anio: number | null;
  localizacion: string | null;
  huella_digital: string | null;
  fragmento: string | null;
};

export default async function Knowledge({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  // Del despacho, no del cliente. Los criterios de la Corte son derecho
  // público, pero la biblioteca es herramienta de trabajo y el portal del
  // cliente no la ofrece: dejarla alcanzable por la dirección contradecía al
  // propio menú.
  await requerirDespacho();
  const { q } = await searchParams;
  const consulta = (q ?? "").trim();

  const supabase = await crearClienteServidor();
  const { count: total } = await supabase
    .from("criterio")
    .select("*", { count: "exact", head: true });

  let resultados: Resultado[] = [];
  if (consulta) {
    const { data } = await supabase.rpc("buscar_criterios", {
      consulta,
      limite: 25,
    });
    resultados = (data ?? []) as Resultado[];
  }

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-5xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Jurisprudencia y tesis</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Jurisprudencia y tesis</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          {total ?? 0} criterios de la Suprema Corte, descargados del Repositorio Institucional
          del Bicentenario. Cada uno conserva su <strong>registro digital</strong> y su
          certificado, que es lo que permite comprobarlo en la fuente.
        </p>
      </header>

      {/* La consulta viaja en la URL: así se puede compartir y volver a ella. */}
      <form method="get" className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-tenue" />
          <input
            name="q"
            defaultValue={consulta}
            placeholder="suspensión de oficio · notificación electrónica · plazo para promover"
            className="h-11 w-full rounded-sm border border-borde bg-superficie pl-10 pr-3
                       text-sm text-tinta outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro"
          />
        </div>
        <button
          type="submit"
          className="h-11 px-6 rounded-sm bg-abeto text-sm font-medium text-white
                     transition-colors hover:bg-abeto-claro"
        >
          Buscar
        </button>
      </form>

      <p className="mt-2 text-xs text-tenue">
        Los acentos no importan: <code className="text-abeto">suspension</code> encuentra
        «suspensión».
      </p>

      {!consulta ? (
        <Vacio />
      ) : resultados.length === 0 ? (
        <SinResultados consulta={consulta} />
      ) : (
        <>
          <p className="mt-8 text-sm text-tenue">
            {resultados.length} criterio(s) para «{consulta}»
          </p>
          <ul className="mt-3 space-y-3">
            {resultados.map((r) => (
              <li
                key={r.id}
                className="rounded-sm border border-borde bg-superficie px-5 py-4"
              >
                <p className="serif text-base leading-snug text-tinta">
                  {r.rubro ?? "(sin rubro)"}
                </p>

                {r.fragmento && (
                  <p
                    className="mt-2.5 text-sm text-tenue leading-relaxed"
                    // ts_headline marca el término con « » para no inyectar HTML.
                  >
                    …{r.fragmento}…
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-tenue">
                  <span className="rounded-sm bg-oro-tenue px-2 py-0.5 font-medium text-ambar tabular-nums">
                    Registro {r.registro_digital}
                  </span>
                  {r.clave && <span className="font-medium text-tinta">{r.clave}</span>}
                  {r.tipo && <span>{r.tipo}</span>}
                  {r.instancia && <span>{r.instancia}</span>}
                  {r.epoca && <span>{r.epoca}</span>}
                  {r.materia && <span className="capitalize">{r.materia}</span>}
                  {r.anio && <span className="tabular-nums">{r.anio}</span>}
                </div>

                {r.localizacion && (
                  <p className="mt-2 text-xs text-tenue italic">{r.localizacion}</p>
                )}

                {r.huella_digital && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-tenue">
                    <ShieldCheck className="size-3.5 text-verde" />
                    Certificado SHA-256 ·{" "}
                    <code className="tabular-nums">{r.huella_digital.slice(0, 16)}…</code>
                  </p>
                )}
              </li>
            ))}
          </ul>

          <p className="mt-6 rounded-sm border border-borde bg-oro-tenue px-5 py-4 text-xs text-ambar leading-relaxed">
            <strong>Vigencia por confirmar.</strong> Que un criterio esté en el acervo no significa
            que siga vigente ni que sea obligatorio. ERIDU entrega el registro digital y el
            certificado para que usted lo compruebe; el criterio es suyo.
          </p>
        </>
      )}
    </div>
  );
}

function Vacio() {
  const ejemplos = [
    "suspensión de oficio",
    "notificación electrónica",
    "plazo para promover amparo",
    "improcedencia",
  ];
  return (
    <div className="mt-10 rounded-sm border border-borde bg-superficie px-6 py-10 text-center">
      <p className="serif text-xl text-tinta">Busque un criterio</p>
      <p className="mt-2 text-sm text-tenue max-w-lg mx-auto leading-relaxed">
        Escriba el tema como lo diría en el foro. La búsqueda recorre el rubro y el texto
        completo de cada criterio.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {ejemplos.map((e) => (
          <Link
            key={e}
            href={`/knowledge?q=${encodeURIComponent(e)}`}
            className="rounded-sm border border-borde px-3 py-1.5 text-xs text-tenue
                       transition-colors hover:border-abeto-claro hover:text-tinta"
          >
            {e}
          </Link>
        ))}
      </div>
      <Link
        href="/knowledge/importar"
        className="mt-8 inline-flex items-center gap-2 text-sm text-abeto-claro hover:underline underline-offset-2"
      >
        <Upload className="size-4" />
        Traer más criterios del Repositorio de la SCJN
      </Link>
    </div>
  );
}

function SinResultados({ consulta }: { consulta: string }) {
  return (
    <div className="mt-10 rounded-sm border border-borde bg-superficie px-6 py-10 text-center">
      <p className="serif text-xl text-tinta">No está en el acervo</p>
      <p className="mt-2 text-sm text-tenue max-w-xl mx-auto leading-relaxed">
        Ningún criterio del acervo coincide con «{consulta}». Puede ser que el criterio exista y
        todavía no se haya importado esa parte del Semanario.
      </p>
      <p className="mt-3 text-sm text-tenue max-w-xl mx-auto leading-relaxed">
        <strong className="text-tinta">ERIDU no inventa criterios.</strong> Si no está, se le dice
        que no está: nunca se reconstruye un rubro ni se sugiere uno parecido como si fuera el que
        buscaba.
      </p>
      <Link
        href="/knowledge/importar"
        className="mt-6 inline-flex items-center gap-2 text-sm text-abeto-claro hover:underline underline-offset-2"
      >
        <Upload className="size-4" />
        Traer más criterios del Repositorio de la SCJN
      </Link>
    </div>
  );
}
