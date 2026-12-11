import Link from "next/link";
import { FolderOpen, FileText, CalendarDays, Info, ShieldCheck } from "lucide-react";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Perfil } from "@/lib/sesion";
import { enLetra } from "@/lib/plazos";

/**
 * El portal del cliente.
 *
 * No filtra nada por su cuenta: hace las mismas consultas que el despacho y la
 * RLS devuelve únicamente lo suyo. Por eso aquí no hay un solo `where` sobre
 * el cliente, y por eso no se puede equivocar.
 *
 * Lo que sí hace es DECIR qué está viendo y qué no. Un portal que enseña tres
 * cosas sin explicar por qué son tres deja al cliente con la sospecha de que
 * le ocultan algo; decirle que su abogado decide qué compartir es más honesto
 * y además es verdad.
 */
export async function PortalCliente({ perfil }: { perfil: Perfil }) {
  const supabase = await crearClienteServidor();

  const [{ data: asuntos }, { data: avisos }, { data: documentos }] = await Promise.all([
    supabase
      .from("asunto")
      .select("id, clave, caratula, tipo, numero_expediente, organo, estado")
      .is("archivado_en", null)
      .order("clave", { ascending: false }),
    supabase.rpc("proximos_avisos", { dias_adelante: 90 }),
    supabase
      .from("documento")
      .select("id, nombre_original, tipo_documental, fecha_documento")
      .is("archivado_en", null)
      .order("creado_en", { ascending: false })
      .limit(5),
  ]);

  const proximos = ((avisos ?? []) as { titulo: string; fecha: string; dias_faltan: number }[])
    .filter((a) => a.dias_faltan >= 0)
    .slice(0, 4);

  const nombreCorto = perfil.nombre.split(",")[0].split(" ").slice(0, 3).join(" ");

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Su portal</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta leading-snug">
          Buenas, {nombreCorto}
        </h1>
        <p className="mt-2 text-sm text-tenue leading-relaxed max-w-2xl">
          Aquí puede seguir sus asuntos. Lo que ve es lo que su despacho decidió compartirle:
          si algo falta, pregúnteselo a su abogado.
        </p>
      </header>

      <section className="mt-7">
        <h2 className="serif text-2xl text-tinta flex items-center gap-2">
          <FolderOpen className="size-5 text-tenue" />
          Sus asuntos
        </h2>

        {!asuntos?.length ? (
          <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
            Todavía no hay asuntos a su nombre.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {asuntos.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/expedientes/${a.id}`}
                  className="block rounded-sm border border-borde bg-superficie px-5 py-4
                             transition-colors hover:border-abeto-claro"
                >
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="rounded-sm bg-oro-tenue px-2 py-0.5 text-[11px] text-ambar">
                      {a.estado === "activo" ? "En trámite" : "Concluido"}
                    </span>
                    {a.numero_expediente ? (
                      <span className="text-xs text-tinta tabular-nums">{a.numero_expediente}</span>
                    ) : (
                      <span className="text-xs text-tenue italic">aún no se presenta</span>
                    )}
                  </div>
                  <p className="serif mt-1.5 text-base text-tinta leading-snug">{a.caratula}</p>
                  {a.organo && <p className="mt-1 text-xs text-tenue">{a.organo}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 grid gap-7 sm:grid-cols-2">
        <section>
          <h2 className="serif text-xl text-tinta flex items-center gap-2">
            <CalendarDays className="size-5 text-tenue" />
            Qué sigue
          </h2>
          {!proximos.length ? (
            <p className="mt-3 text-sm text-tenue">Nada agendado por ahora.</p>
          ) : (
            <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
              {proximos.map((p, i) => (
                <li key={i} className="px-4 py-3">
                  <p className="text-sm text-tinta leading-snug">{p.titulo}</p>
                  <p className="mt-0.5 text-xs text-tenue">
                    {enLetra(p.fecha)}
                    {p.dias_faltan === 0 ? " · hoy" : ` · en ${p.dias_faltan} días`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="serif text-xl text-tinta flex items-center gap-2">
            <FileText className="size-5 text-tenue" />
            Sus documentos
          </h2>
          {!documentos?.length ? (
            <p className="mt-3 text-sm text-tenue">Su despacho aún no le ha compartido documentos.</p>
          ) : (
            <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
              {documentos.map((d) => (
                <li key={d.id} className="px-4 py-3">
                  <a
                    href={`/documento/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-abeto-claro hover:underline underline-offset-2 break-words"
                  >
                    {d.nombre_original}
                  </a>
                  <p className="mt-0.5 text-xs text-tenue capitalize">{d.tipo_documental}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-9 rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-tinta">
          <Info className="size-4 text-oro-texto" />
          Qué ve y qué no ve aquí
        </h2>
        <ul className="mt-2 space-y-1.5 text-xs text-tenue leading-relaxed">
          <li>
            · Ve <strong>sus asuntos</strong>, y únicamente los suyos. Ningún otro cliente del
            despacho aparece aquí, ni usted aparece en el de ellos.
          </li>
          <li>
            · Ve las <strong>actuaciones y documentos que su abogado marcó como compartidos</strong>.
            El trabajo en curso —borradores, notas internas, análisis— no se comparte hasta que
            está listo.
          </li>
          <li>
            · <strong>No puede modificar nada</strong>: el portal es de consulta.
          </li>
        </ul>
        <p className="mt-3 flex items-start gap-2 text-xs text-tenue leading-relaxed">
          <ShieldCheck className="size-3.5 shrink-0 mt-0.5 text-verde" />
          Quien decide qué ve cada quien no es esta pantalla: es una política de la base de datos.
          Aunque alguien escribiera la dirección de un asunto ajeno, no obtendría nada.
        </p>
      </section>
    </div>
  );
}
