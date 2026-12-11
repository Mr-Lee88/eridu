import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FolderOpen, KeyRound, Building2, User, FolderPlus } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Editar } from "./editar";
import { cambiarPortal } from "../acciones";

export const dynamic = "force-dynamic";

export default async function Cliente({ params }: { params: Promise<{ id: string }> }) {
  await requerirDespacho();
  const { id } = await params;
  const supabase = await crearClienteServidor();

  const { data: c } = await supabase
    .from("cliente")
    .select("id, nombre, tipo, rfc, correo, telefono, perfil_id, creado_en")
    .eq("id", id)
    .is("archivado_en", null)
    .maybeSingle();

  if (!c) notFound();

  const [{ data: asuntos }, { data: cuentas }] = await Promise.all([
    supabase
      .from("asunto")
      .select("id, clave, caratula, tipo, numero_expediente, estado, organo")
      .eq("cliente_id", id)
      .is("archivado_en", null)
      .order("clave", { ascending: false }),
    // Cuentas de rol cliente que aún no están enlazadas a nadie, más la suya.
    supabase.from("perfil").select("id, nombre, correo").eq("rol", "cliente"),
  ]);

  const Icono = c.tipo === "moral" ? Building2 : User;
  const activos = (asuntos ?? []).filter((a) => a.estado === "activo");
  const otros = (asuntos ?? []).filter((a) => a.estado !== "activo");

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <Link href="/clientes" className="inline-flex items-center gap-1.5 text-sm text-tenue hover:text-tinta">
        <ArrowLeft className="size-4" />
        Clientes
      </Link>

      <header className="mt-3 pb-6 border-b border-borde">
        <div className="flex items-start gap-3">
          <Icono className="size-6 text-tenue shrink-0 mt-1" />
          <div className="min-w-0">
            <h1 className="serif text-2xl sm:text-3xl text-tinta leading-snug">{c.nombre}</h1>
            <p className="mt-1 text-sm text-tenue">
              {c.tipo === "moral" ? "Persona moral" : "Persona física"}
              {c.rfc && ` · ${c.rfc}`}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 text-sm">
          {c.correo && (
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-tenue">Correo</dt>
              <dd className="mt-0.5 text-tinta break-all">{c.correo}</dd>
            </div>
          )}
          {c.telefono && (
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-tenue">Teléfono</dt>
              <dd className="mt-0.5 text-tinta">{c.telefono}</dd>
            </div>
          )}
        </dl>
      </header>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="serif text-2xl text-tinta flex items-center gap-2">
              <FolderOpen className="size-5 text-tenue" />
              Sus asuntos
            </h2>
            <Link href="/expedientes/nuevo"
                  className="shrink-0 inline-flex items-center gap-1.5 text-sm text-abeto-claro
                             hover:underline underline-offset-2">
              <FolderPlus className="size-4" />
              Abrir otro
            </Link>
          </div>

          {!asuntos?.length ? (
            <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
              Este cliente todavía no tiene asuntos.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {[...activos, ...otros].map((a) => (
                <li key={a.id}>
                  <Link href={`/expedientes/${a.id}`}
                        className="block rounded-sm border border-borde bg-superficie px-4 py-3
                                   transition-colors hover:border-abeto-claro">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="rounded-sm bg-oro-tenue px-2 py-0.5 text-[11px] text-ambar tabular-nums">
                        {a.clave}
                      </span>
                      <span className="text-xs text-tenue">
                        {a.estado === "activo" ? "en trámite" : a.estado}
                      </span>
                      {a.numero_expediente && (
                        <span className="text-xs text-tinta tabular-nums">{a.numero_expediente}</span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-tinta leading-snug">{a.caratula}</p>
                    {a.organo && <p className="mt-0.5 text-xs text-tenue">{a.organo}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-7">
          {/* Portal */}
          <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-medium text-tinta">
              <KeyRound className="size-4 text-oro-texto" />
              Acceso al portal
            </h2>

            {c.perfil_id ? (
              <>
                <p className="mt-2 text-sm text-verde">Activo.</p>
                <p className="mt-1 text-xs text-tenue leading-relaxed">
                  Este cliente puede entrar y ver sus asuntos, más las actuaciones y documentos
                  que el despacho marcó como compartidos.
                </p>
                <form action={cambiarPortal} className="mt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="perfil_id" value="" />
                  <button className="text-xs text-tenue hover:text-rojo underline-offset-2 hover:underline">
                    Quitar el acceso
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-tenue">Sin acceso.</p>
                <p className="mt-1 text-xs text-tenue leading-relaxed">
                  Se concede enlazando una cuenta que ya exista. <strong>ERIDU no crea cuentas ni
                  asigna contraseñas</strong>: el cliente se da de alta por su cuenta, y así el
                  despacho nunca conoce su contraseña.
                </p>
                {(cuentas ?? []).length > 0 && (
                  <form action={cambiarPortal} className="mt-3 flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <select name="perfil_id" required
                            className="h-9 flex-1 rounded-sm border border-borde bg-white px-2 text-sm text-tinta">
                      <option value="">Elija la cuenta…</option>
                      {cuentas!.map((p) => (
                        <option key={p.id as string} value={p.id as string}>
                          {p.correo as string}
                        </option>
                      ))}
                    </select>
                    <button className="h-9 px-3 rounded-sm bg-abeto text-xs text-white hover:bg-abeto-claro">
                      Enlazar
                    </button>
                  </form>
                )}
              </>
            )}
          </section>

          {/* Editar */}
          <Editar
            cliente={{
              id: c.id as string,
              nombre: c.nombre as string,
              tipo: c.tipo as string,
              rfc: (c.rfc as string) ?? "",
              correo: (c.correo as string) ?? "",
              telefono: (c.telefono as string) ?? "",
            }}
          />
        </div>
      </div>
    </div>
  );
}
