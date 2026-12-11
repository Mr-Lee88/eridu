import Link from "next/link";
import { Sparkles, ShieldCheck, Ban, Clock, FileText, Gavel, ScanLine } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { MODELOS } from "@/lib/openrouter/cliente";

export const dynamic = "force-dynamic";

const TAREAS: Record<string, { nombre: string; icono: React.ComponentType<{ className?: string }>; donde: string }> = {
  transcribir: { nombre: "Transcribir un documento", icono: ScanLine, donde: "Lectura de documentos" },
  extraer: { nombre: "Extraer campos del texto", icono: FileText, donde: "Lectura de documentos" },
  redactar_demanda: { nombre: "Redactar el borrador de demanda", icono: Gavel, donde: "Demandas de amparo" },
  otro: { nombre: "Otra", icono: Sparkles, donde: "—" },
};

type Resumen = {
  tarea: string;
  modelo: string;
  veces: number;
  fallos: number;
  ms_promedio: number | null;
  tokens_totales: number | null;
};

export default async function Inteligencia() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const [{ data: resumen }, { data: ultimas }] = await Promise.all([
    supabase.rpc("resumen_ia", { dias: 30 }),
    supabase
      .from("llamada_ia")
      .select("id, tarea, modelo, ms, tokens_salida, tokens_razonamiento, exito, error, creado_en")
      .order("creado_en", { ascending: false })
      .limit(12),
  ]);

  const filas = (resumen ?? []) as Resumen[];
  const total = filas.reduce((a, f) => a + Number(f.veces), 0);
  const fallos = filas.reduce((a, f) => a + Number(f.fallos), 0);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Inteligencia artificial</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Qué hace la IA aquí</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          En un despacho, «lo dijo la inteligencia artificial» no es una respuesta. Esta pantalla
          dice qué modelo hace qué, bajo qué reglas, y deja constancia de cada llamada.
        </p>
      </header>

      {/* Las reglas. Son las que el código cumple, no un propósito. */}
      <section className="mt-6 rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="serif text-xl text-tinta">Las reglas que no se rompen</h2>
        <ul className="mt-3 space-y-2.5">
          <Regla icono={ShieldCheck} titulo="El modelo nunca califica su propia confianza">
            Devuelve el valor y la cita literal de dónde lo sacó. La banda VERIFICADO / PROBABLE /
            POSIBLE la asigna el código, comprobando que esa cita exista en el texto y que el
            valor cumpla el patrón del foro. Una alucinación no puede disfrazarse de dato
            verificado.
          </Regla>
          <Regla icono={ShieldCheck} titulo="Nada entra al expediente sin que una persona lo apruebe">
            Todo lo que propone nace como PROPUESTO. Quien aprueba y cuándo queda registrado.
          </Regla>
          <Regla icono={Ban} titulo="No cita tesis ni jurisprudencia">
            Para eso está{" "}
            <Link href="/knowledge" className="text-abeto-claro hover:underline underline-offset-2">
              Jurisprudencia y tesis
            </Link>
            , donde cada criterio trae su registro digital y su certificado. Un argumento apoyado
            en una tesis inventada es peor que uno sin apoyo.
          </Regla>
          <Regla icono={Ban} titulo="No calcula plazos ni afirma que algo está en tiempo">
            El cómputo vive en Plazos, se enseña paso a paso y lo confirma un abogado.
          </Regla>
          <Regla icono={ShieldCheck} titulo="Los documentos no se usan para entrenar">
            Cada llamada va con <code className="text-abeto">data_collection: deny</code>: solo
            proveedores que no guardan lo que se les manda. Llevan datos de expedientes.
          </Regla>
          <Regla icono={ShieldCheck} titulo="La llave nunca llega al navegador">
            Vive solo en el servidor. Una variable con prefijo público viajaría al navegador, y
            publicarla es regalarla.
          </Regla>
        </ul>
      </section>

      {/* Qué modelo hace qué. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Qué modelo hace qué</h2>
        <div className="mt-3 overflow-x-auto rounded-sm border border-borde bg-superficie">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-borde text-left">
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Tarea</th>
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Modelo</th>
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Dónde vive</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              <tr>
                <td className="px-4 py-2.5 text-tinta">Transcribir</td>
                <td className="px-4 py-2.5"><code className="text-xs text-abeto">{MODELOS.ocr()}</code></td>
                <td className="px-4 py-2.5 text-tenue">Lectura de documentos</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-tinta">Extraer campos</td>
                <td className="px-4 py-2.5"><code className="text-xs text-abeto">{MODELOS.extraccion()}</code></td>
                <td className="px-4 py-2.5 text-tenue">Lectura de documentos</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-tinta">Redactar demanda</td>
                <td className="px-4 py-2.5"><code className="text-xs text-abeto">{MODELOS.redaccion()}</code></td>
                <td className="px-4 py-2.5 text-tenue">Demandas de amparo</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-tenue leading-relaxed">
          Todo pasa por OpenRouter, con temperatura cero: el mismo documento debe dar el mismo
          resultado. Los modelos se cambian por variable de entorno, sin tocar código.
        </p>
      </section>

      {/* La bitácora. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Bitácora</h2>
        <p className="mt-1 text-sm text-tenue leading-relaxed">
          {total} llamada(s) en los últimos treinta días
          {fallos > 0 && `, ${fallos} con error`}. Se registra el rastro —qué, cuándo, cuánto
          tardó— <strong>no lo que se envió ni lo que contestó</strong>: guardar los textos
          duplicaría datos de expedientes sin necesidad.
        </p>

        {!filas.length ? (
          <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
            Todavía no hay llamadas registradas. Analice un documento o construya una demanda y
            aparecerán aquí.
          </p>
        ) : (
          <>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {filas.map((f) => {
                const t = TAREAS[f.tarea] ?? TAREAS.otro;
                const Icono = t.icono;
                return (
                  <div key={`${f.tarea}-${f.modelo}`} className="rounded-sm border border-borde bg-superficie px-4 py-3">
                    <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-tenue">
                      <Icono className="size-3.5" />
                      {t.nombre}
                    </p>
                    <p className="mt-1 text-2xl text-tinta tabular-nums">{f.veces}</p>
                    <p className="text-xs text-tenue">
                      {f.ms_promedio ? `${(Number(f.ms_promedio) / 1000).toFixed(1)} s de media` : ""}
                      {f.fallos > 0 && ` · ${f.fallos} con error`}
                    </p>
                    <p className="mt-1 text-[10px] text-tenue break-all">{f.modelo}</p>
                  </div>
                );
              })}
            </div>

            <ul className="mt-4 divide-y divide-borde rounded-sm border border-borde bg-superficie">
              {(ultimas ?? []).map((l) => (
                <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className={"shrink-0 size-1.5 rounded-full " + (l.exito ? "bg-verde" : "bg-rojo")} />
                  <span className="min-w-0 flex-1 truncate text-tinta">
                    {(TAREAS[l.tarea] ?? TAREAS.otro).nombre}
                    {!l.exito && l.error && (
                      <span className="text-rojo"> — {String(l.error).slice(0, 60)}</span>
                    )}
                  </span>
                  <span className="shrink-0 inline-flex items-center gap-1 text-xs text-tenue tabular-nums">
                    <Clock className="size-3" />
                    {l.ms ? `${(l.ms / 1000).toFixed(1)} s` : "—"}
                  </span>
                  {l.tokens_razonamiento ? (
                    <span className="shrink-0 text-[10px] text-tenue tabular-nums" title="Tokens que el modelo gastó razonando">
                      {l.tokens_razonamiento} razonando
                    </span>
                  ) : null}
                  <span className="shrink-0 text-xs text-tenue tabular-nums">
                    {new Date(l.creado_en).toLocaleString("es-MX", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function Regla({
  icono: Icono,
  titulo,
  children,
}: {
  icono: React.ComponentType<{ className?: string }>;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Icono className="size-4 shrink-0 mt-0.5 text-oro-texto" />
      <div>
        <p className="text-sm font-medium text-tinta leading-snug">{titulo}</p>
        <p className="mt-0.5 text-xs text-tenue leading-relaxed">{children}</p>
      </div>
    </li>
  );
}
