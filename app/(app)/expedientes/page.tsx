import Link from "next/link";
import { FolderOpen, FolderPlus } from "lucide-react";
import { requerirSesion, esDelDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TIPOS: Record<string, string> = {
  JA: "Juicio de amparo",
  INC: "Incidente de suspensión",
  AR: "Amparo en revisión",
  AD: "Amparo directo",
  ADR: "Amparo directo en revisión",
  CV: "Cuaderno varios",
  QUEJA: "Queja",
  OTRO: "Otro",
};

export default async function Expedientes() {
  const perfil = await requerirSesion();
  const supabase = await crearClienteServidor();

  // Sin filtrar por cliente: la RLS ya lo hace. Si entra un cliente, esta misma
  // consulta le devuelve solo los suyos.
  const { data: asuntos } = await supabase
    .from("asunto")
    .select("id, clave, caratula, tipo, numero_expediente, organo, materia, estado, fecha_presentacion, cliente(nombre)")
    .is("archivado_en", null)
    .order("clave", { ascending: false });

  const activos = (asuntos ?? []).filter((a) => a.estado === "activo");
  const otros = (asuntos ?? []).filter((a) => a.estado !== "activo");

  return (
    <div className="px-4 sm:px-8 py-8 max-w-5xl">
      <header className="pb-6 border-b border-borde flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Expedientes</p>
          <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Asuntos del despacho</h1>
          <p className="mt-2 text-sm text-tenue">
            {activos.length} activo(s) · {otros.length} concluido(s)
            {!esDelDespacho(perfil) && " · mostrando solo sus asuntos"}
          </p>
        </div>
        {esDelDespacho(perfil) && (
          <Link
            href="/expedientes/nuevo"
            className="h-10 px-4 rounded-sm bg-abeto text-sm font-medium text-white
                       transition-colors hover:bg-abeto-claro inline-flex items-center gap-2"
          >
            <FolderPlus className="size-4" />
            Abrir expediente
          </Link>
        )}
      </header>

      {!asuntos?.length ? (
        <p className="mt-8 rounded-sm border border-borde bg-superficie px-5 py-10 text-center text-sm text-tenue">
          No hay asuntos registrados.
        </p>
      ) : (
        <>
          <Lista titulo="Activos" asuntos={activos} tipos={TIPOS} />
          {otros.length > 0 && <Lista titulo="Concluidos" asuntos={otros} tipos={TIPOS} />}
        </>
      )}
    </div>
  );
}

type Fila = {
  id: string;
  clave: string;
  caratula: string;
  tipo: string;
  numero_expediente: string | null;
  organo: string | null;
  materia: string | null;
  estado: string;
  fecha_presentacion: string | null;
  cliente: { nombre: string } | { nombre: string }[] | null;
};

function nombreCliente(c: Fila["cliente"]): string {
  if (!c) return "—";
  return Array.isArray(c) ? (c[0]?.nombre ?? "—") : c.nombre;
}

function Lista({
  titulo,
  asuntos,
  tipos,
}: {
  titulo: string;
  asuntos: Fila[];
  tipos: Record<string, string>;
}) {
  if (!asuntos.length) return null;
  return (
    <section className="mt-8">
      <h2 className="serif text-2xl text-tinta">{titulo}</h2>
      <ul className="mt-3 space-y-2.5">
        {asuntos.map((a) => (
          <li key={a.id}>
            <Link
              href={`/expedientes/${a.id}`}
              className="block rounded-sm border border-borde bg-superficie px-5 py-4
                         transition-colors hover:border-abeto-claro"
            >
              <div className="flex items-start gap-3">
                <FolderOpen className="size-4 text-tenue shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="rounded-sm bg-oro-tenue px-2 py-0.5 text-xs font-medium text-ambar tabular-nums">
                      {a.clave}
                    </span>
                    <span className="text-xs text-tenue">{tipos[a.tipo] ?? a.tipo}</span>
                    {a.numero_expediente && (
                      <span className="text-xs text-tinta font-medium tabular-nums">
                        {a.numero_expediente}
                      </span>
                    )}
                    {!a.numero_expediente && a.estado === "activo" && (
                      <span className="text-xs text-tenue italic">sin presentar</span>
                    )}
                  </div>
                  <p className="serif mt-1.5 text-base text-tinta leading-snug">{a.caratula}</p>
                  <p className="mt-1 text-xs text-tenue">
                    {nombreCliente(a.cliente)}
                    {a.organo && ` · ${a.organo}`}
                  </p>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
