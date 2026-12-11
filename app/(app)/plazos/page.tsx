import { AlertTriangle } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Calculadora } from "./calculadora";

export const dynamic = "force-dynamic";

export default async function Plazos() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const [{ data: reglas }, { data: asuntos }] = await Promise.all([
    supabase
      .from("regla_plazo")
      .select("id, grupo, orden, actuacion, plazo_texto, plazo_dias, desde, fundamento, nota, discrepancia")
      .order("grupo")
      .order("orden"),
    supabase
      .from("asunto")
      .select("id, clave, caratula")
      .is("archivado_en", null)
      .order("clave", { ascending: false }),
  ]);

  const porGrupo = new Map<string, NonNullable<typeof reglas>>();
  for (const r of reglas ?? []) {
    const g = r.grupo ?? "Otras";
    if (!porGrupo.has(g)) porGrupo.set(g, []);
    porGrupo.get(g)!.push(r);
  }
  const discrepancias = (reglas ?? []).filter((r) => r.discrepancia);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-5xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Plazos</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Plazos de la Ley de Amparo</h1>
        <p className="mt-2 text-sm text-tenue max-w-3xl leading-relaxed">
          {reglas?.length ?? 0} reglas cotejadas contra el texto vigente (reforma DOF 16 de
          octubre de 2025). ERIDU <strong>cuenta y enseña cómo contó</strong>; la fecha nace como
          referencia y la confirma usted.
        </p>
      </header>

      <div className="mt-6">
        <Calculadora
          reglas={(reglas ?? []).map((r) => ({
            id: r.id as string,
            actuacion: r.actuacion as string,
            plazo_dias: r.plazo_dias as number | null,
            plazo_texto: r.plazo_texto as string | null,
            desde: r.desde as string,
            fundamento: r.fundamento as string,
            grupo: (r.grupo as string) ?? "",
          }))}
          asuntos={(asuntos ?? []) as { id: string; clave: string; caratula: string }[]}
        />
      </div>

      {discrepancias.length > 0 && (
        <section className="mt-8 rounded-sm border border-aviso-borde bg-aviso-fondo px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-medium text-ambar">
            <AlertTriangle className="size-4" />
            {discrepancias.length} supuestos donde las fuentes no coinciden
          </h2>
          <p className="mt-1 text-xs text-ambar leading-relaxed">
            No se eligió una interpretación por usted. Se dicen las dos y se deja la decisión
            donde corresponde: callarlo sería peor que no tener el dato.
          </p>
          <ul className="mt-3 space-y-2">
            {discrepancias.map((d) => (
              <li key={d.id} className="text-sm">
                <p className="font-medium text-tinta">{d.actuacion}</p>
                <p className="text-xs text-ambar leading-relaxed">{d.discrepancia}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="serif text-2xl text-tinta">Catálogo</h2>
        <div className="mt-4 space-y-6">
          {[...porGrupo.entries()].map(([grupo, filas]) => (
            <details key={grupo} open={grupo.startsWith("1.") || grupo.startsWith("2.")}>
              <summary className="cursor-pointer text-sm font-medium text-tinta py-1.5">
                {grupo} <span className="text-tenue font-normal">({filas.length})</span>
              </summary>
              <div className="mt-2 overflow-x-auto rounded-sm border border-borde bg-superficie">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-borde text-left">
                      <th className="px-3 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">
                        Actuación
                      </th>
                      <th className="px-3 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">
                        Plazo
                      </th>
                      <th className="px-3 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">
                        Desde cuándo
                      </th>
                      <th className="px-3 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">
                        Fundamento
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borde">
                    {filas.map((r) => (
                      <tr key={r.id} className="align-top">
                        <td className="px-3 py-2.5 text-tinta">
                          {r.actuacion}
                          {r.discrepancia && (
                            <span className="ml-1.5 text-ambar" title={r.discrepancia as string}>
                              ⚠
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-tinta font-medium">
                          {r.plazo_texto ?? "—"}
                        </td>
                        <td className="px-3 py-2.5 text-tenue leading-snug">{r.desde}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-abeto text-xs">
                          {r.fundamento}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
