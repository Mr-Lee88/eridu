import Link from "next/link";
import { FolderOpen, Timer, Scale, Library } from "lucide-react";
import { requerirSesion, esDelDespacho } from "@/lib/sesion";
import { PortalCliente } from "@/components/app/portal-cliente";
import { crearClienteServidor } from "@/lib/supabase/server";

export default async function Panel() {
  const perfil = await requerirSesion();

  // El cliente no ve el tablero del despacho: ve su portal. Son dos públicos
  // distintos y un tablero de trabajo no le sirve a quien solo quiere saber
  // cómo va lo suyo.
  if (!esDelDespacho(perfil)) return <PortalCliente perfil={perfil} />;

  const supabase = await crearClienteServidor();

  // Cada consulta pasa por la RLS: un cliente que entre aquí verá solo lo suyo,
  // sin que esta pantalla tenga que filtrar nada.
  const [{ count: asuntos }, { count: criterios }, { count: demandas }, { data: proximos }] = await Promise.all([
    supabase.from("asunto").select("*", { count: "exact", head: true }).is("archivado_en", null),
    supabase.from("criterio").select("*", { count: "exact", head: true }),
    supabase.from("demanda").select("*", { count: "exact", head: true }).is("archivada_en", null),
    supabase
      .from("plazo")
      .select("id, descripcion, vence_referencia, vence_confirmado, confirmado_en, asunto(clave, caratula)")
      .is("archivado_en", null)
      .is("cumplido_en", null)
      .order("vence_referencia", { ascending: true })
      .limit(5),
  ]);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-6xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-xs uppercase tracking-[0.2em] text-oro-texto">Panel del despacho</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">
          {/* Se corta a dos palabras y se limpia la puntuación suelta:
              «Jurado · Legal AI Hackathon» saludaba como «Jurado ·». */}
          Buenas, {perfil.nombre.split(" ").slice(0, 2).join(" ").replace(/[\s·,.-]+$/, "")}
        </h1>
      </header>

      <section className="grid gap-4 sm:grid-cols-3 mt-6">
        <Tarjeta icono={FolderOpen} etiqueta="Asuntos activos" valor={asuntos ?? 0} ruta="/expedientes" />
        <Tarjeta icono={Library} etiqueta="Tesis y criterios" valor={criterios ?? 0} ruta="/knowledge" />
        <Tarjeta icono={Scale} etiqueta="Demandas armadas" valor={demandas ?? 0} ruta="/amparo" />
      </section>

      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="serif text-2xl text-tinta">Próximos vencimientos</h2>
          
        </div>

        {!proximos?.length ? (
          <p className="mt-4 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
            No hay plazos registrados todavía. Se crean desde el expediente, a partir de la
            actuación que los hace correr.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-borde rounded-sm border border-borde bg-superficie">
            {proximos.map((p) => {
              const confirmado = Boolean(p.confirmado_en && p.vence_confirmado);
              const fecha = confirmado ? p.vence_confirmado : p.vence_referencia;
              return (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                  <Timer className="size-4 text-tenue shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-tinta truncate">{p.descripcion}</p>
                  </div>
                  <span
                    className={
                      "shrink-0 rounded-sm px-2.5 py-1 text-xs tabular-nums " +
                      (confirmado ? "bg-abeto-tenue text-abeto" : "referencia text-ambar")
                    }
                  >
                    {fecha ?? "sin fecha"}
                    {!confirmado && " · referencia"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-3 text-xs text-tenue leading-relaxed max-w-2xl">
          Las fechas marcadas <strong>referencia</strong> las calculó el sistema a partir de la
          regla aplicable y <strong>no han sido confirmadas</strong>. El cómputo lo valida el
          abogado: ERIDU muestra la regla y su fundamento, no sustituye el criterio.
        </p>
      </section>
    </div>
  );
}

function Tarjeta({
  icono: Icono,
  etiqueta,
  valor,
  ruta,
}: {
  icono: React.ComponentType<{ className?: string }>;
  etiqueta: string;
  valor: number | string;
  ruta: React.ComponentProps<typeof Link>["href"];
}) {
  return (
    <Link
      href={ruta}
      className="rounded-sm border border-borde bg-superficie px-5 py-4 transition-colors hover:border-abeto-claro"
    >
      <div className="flex items-center gap-2 text-tenue">
        <Icono className="size-4" />
        <span className="text-xs uppercase tracking-wider">{etiqueta}</span>
      </div>
      <p className="mt-2 text-3xl font-light text-tinta tabular-nums">{valor}</p>
    </Link>
  );
}
