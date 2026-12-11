import Link from "next/link";
import { Users, UserPlus, Building2, User, KeyRound, Search } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Fila = {
  id: string;
  nombre: string;
  tipo: string;
  rfc: string | null;
  correo: string | null;
  telefono: string | null;
  perfil_id: string | null;
  asunto: { id: string; estado: string }[] | null;
};

export default async function Clientes({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requerirDespacho();
  const { q } = await searchParams;
  const busqueda = (q ?? "").trim();
  const supabase = await crearClienteServidor();

  let consulta = supabase
    .from("cliente")
    .select("id, nombre, tipo, rfc, correo, telefono, perfil_id, asunto(id, estado)")
    .is("archivado_en", null)
    .order("nombre");

  // Busca por nombre, RFC o correo: lo que uno recuerda de un cliente.
  if (busqueda) {
    consulta = consulta.or(
      `nombre.ilike.%${busqueda}%,rfc.ilike.%${busqueda}%,correo.ilike.%${busqueda}%`,
    );
  }

  const { data } = await consulta;
  const clientes = (data ?? []) as unknown as Fila[];
  const conPortal = clientes.filter((c) => c.perfil_id).length;

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Clientes</p>
          <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Clientes del despacho</h1>
          <p className="mt-2 text-sm text-tenue">
            {clientes.length} cliente(s) · {conPortal} con portal activo
          </p>
        </div>
        <Link
          href="/clientes/nuevo"
          className="h-10 px-4 rounded-sm bg-abeto text-sm font-medium text-white
                     transition-colors hover:bg-abeto-claro inline-flex items-center gap-2"
        >
          <UserPlus className="size-4" />
          Dar de alta
        </Link>
      </header>

      <form method="get" className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-tenue" />
          <input
            name="q"
            aria-label="Buscar cliente por nombre, RFC o correo"
            defaultValue={busqueda}
            placeholder="Nombre, RFC o correo"
            className="h-10 w-full rounded-sm border border-borde bg-superficie pl-10 pr-3
                       text-sm text-tinta outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro"
          />
        </div>
        <button className="h-10 px-5 rounded-sm border border-borde text-sm text-tenue hover:text-tinta">
          Buscar
        </button>
        {busqueda && (
          <Link href="/clientes" className="h-10 px-3 inline-flex items-center text-sm text-abeto-claro
                                            hover:underline underline-offset-2">
            Ver todos
          </Link>
        )}
      </form>

      {!clientes.length ? (
        <div className="mt-8 rounded-sm border border-borde bg-superficie px-6 py-10 text-center">
          <Users className="size-7 mx-auto text-tenue" />
          <p className="serif mt-3 text-xl text-tinta">
            {busqueda ? "Ningún cliente coincide" : "Todavía no hay clientes"}
          </p>
          <p className="mt-2 text-sm text-tenue">
            {busqueda
              ? `No se encontró nada con «${busqueda}».`
              : "Se dan de alta aquí, o al abrir un expediente."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-2.5">
          {clientes.map((c) => {
            const asuntos = c.asunto ?? [];
            const activos = asuntos.filter((a) => a.estado === "activo").length;
            const Icono = c.tipo === "moral" ? Building2 : User;
            return (
              <li key={c.id}>
                <Link
                  href={`/clientes/${c.id}`}
                  className="block rounded-sm border border-borde bg-superficie px-5 py-4
                             transition-colors hover:border-abeto-claro"
                >
                  <div className="flex items-start gap-3">
                    <Icono className="size-4 text-tenue shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="serif text-base text-tinta leading-snug">{c.nombre}</p>
                      <p className="mt-0.5 text-xs text-tenue">
                        {c.tipo === "moral" ? "Persona moral" : "Persona física"}
                        {c.rfc && ` · ${c.rfc}`}
                        {c.correo && ` · ${c.correo}`}
                      </p>
                      <p className="mt-1 text-xs text-tenue">
                        {asuntos.length === 0
                          ? "Sin asuntos"
                          : `${asuntos.length} asunto(s)${activos ? ` · ${activos} en trámite` : ""}`}
                      </p>
                    </div>
                    {c.perfil_id && (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-sm
                                       bg-abeto-tenue px-2 py-0.5 text-[10px] text-abeto"
                            title="Puede entrar a su portal">
                        <KeyRound className="size-3" />
                        portal
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
