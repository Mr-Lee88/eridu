import Link from "next/link";
import { AlertTriangle, Search } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { Calculadora } from "./calculadora";
import { CRITERIOS, CONTRADICCIONES, PENDIENTES } from "@/lib/garantia";

export const dynamic = "force-dynamic";

export default async function Suspension() {
  await requerirDespacho();

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Suspensión</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Garantía de la suspensión</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          Estima lo que costaría garantizar la suspensión del acto reclamado, con la fórmula del
          criterio obligatorio. <strong>Es un insumo de cálculo</strong>: la determinación del
          monto y su motivación son del juzgador.
        </p>
      </header>

      <div className="mt-6">
        <Calculadora />
      </div>

      <section className="mt-10">
        <h2 className="serif text-2xl text-tinta">En qué se apoya</h2>

        <p className="mt-3 text-[11px] uppercase tracking-wider text-tenue">Criterios obligatorios</p>
        <ul className="mt-1.5 space-y-2">
          {CRITERIOS.obligatorios.map((c) => (
            <li key={c.tesis} className="rounded-sm border border-borde bg-superficie px-4 py-2.5">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-sm font-medium text-tinta">{c.tesis}</span>
                {c.registro ? (
                  <Link
                    href={`/knowledge?q=${c.registro}`}
                    className="inline-flex items-center gap-1 rounded-sm bg-oro-tenue px-1.5 py-0.5
                               text-[11px] text-ambar hover:underline underline-offset-2"
                  >
                    <Search className="size-3" />
                    registro {c.registro}
                  </Link>
                ) : (
                  <span className="rounded-sm referencia px-1.5 py-0.5 text-[11px] text-ambar">
                    registro pendiente de verificar
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-tenue leading-relaxed">{c.regla}</p>
            </li>
          ))}
        </ul>

        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-abeto-claro hover:underline underline-offset-2">
            Ver los {CRITERIOS.orientadores.length} criterios orientadores
          </summary>
          <ul className="mt-2 divide-y divide-borde rounded-sm border border-borde bg-superficie">
            {CRITERIOS.orientadores.map((c) => (
              <li key={c.registro} className="flex items-start gap-3 px-4 py-2.5">
                <Link
                  href={`/knowledge?q=${c.registro}`}
                  className="shrink-0 rounded-sm bg-oro-tenue px-1.5 py-0.5 text-[11px] text-ambar tabular-nums
                             hover:underline underline-offset-2"
                >
                  {c.registro}
                </Link>
                <span className="text-sm text-tenue leading-relaxed">{c.regla}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="mt-8 rounded-sm border border-aviso-borde bg-aviso-fondo px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-ambar">
          <AlertTriangle className="size-4" />
          Lo que esta herramienta no resuelve
        </h2>

        <p className="mt-2.5 text-[11px] uppercase tracking-wider text-ambar">
          Dos contradicciones entre fuentes
        </p>
        <ul className="mt-1 space-y-1.5">
          {CONTRADICCIONES.map((c) => (
            <li key={c} className="text-xs text-ambar leading-relaxed">· {c}</li>
          ))}
        </ul>

        <p className="mt-3 text-[11px] uppercase tracking-wider text-ambar">Pendientes de verificar</p>
        <ul className="mt-1 space-y-1">
          {PENDIENTES.map((p) => (
            <li key={p} className="text-xs text-ambar leading-relaxed">· {p}</li>
          ))}
        </ul>

        <p className="mt-3 text-xs text-ambar leading-relaxed">
          No se eligió una interpretación por usted. Se dicen las dos y la decisión queda donde
          corresponde.
        </p>
      </section>
    </div>
  );
}
