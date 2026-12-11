"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoExpediente = { error?: string };

const esquema = z.object({
  caratula: z.string().trim().min(6, "La carátula dice de qué es el asunto: escríbala completa"),
  tipo: z.enum(["JA", "INC", "AR", "AD", "ADR", "CV", "QUEJA", "OTRO"]),
  materia: z.string().optional(),
  numero_expediente: z.string().trim().optional(),
  organo: z.string().trim().optional(),
  acto_reclamado: z.string().trim().optional(),
  fecha_presentacion: z.string().optional(),
});

/** Clave interna del despacho: ER-AAAA-NNN, consecutiva por año. */
async function siguienteClave(
  supabase: Awaited<ReturnType<typeof crearClienteServidor>>,
): Promise<string> {
  const anio = new Date().getFullYear();
  const { data } = await supabase
    .from("asunto")
    .select("clave")
    .like("clave", `ER-${anio}-%`)
    .order("clave", { ascending: false })
    .limit(1);

  const ultimo = data?.[0]?.clave as string | undefined;
  const n = ultimo ? Number(ultimo.split("-")[2]) + 1 : 1;
  return `ER-${anio}-${String(n).padStart(3, "0")}`;
}

export async function crearExpediente(
  _previo: EstadoExpediente,
  datos: FormData,
): Promise<EstadoExpediente> {
  const perfil = await requerirDespacho();

  // El cliente: uno existente, o uno nuevo que se crea aquí mismo.
  let clienteId = String(datos.get("cliente_id") ?? "").trim();
  const nombreNuevo = String(datos.get("cliente_nuevo") ?? "").trim();

  if (!clienteId && !nombreNuevo) {
    return { error: "Elija un cliente o escriba el nombre de uno nuevo" };
  }

  const r = esquema.safeParse({
    caratula: datos.get("caratula"),
    tipo: datos.get("tipo"),
    materia: datos.get("materia") || undefined,
    numero_expediente: datos.get("numero_expediente") || undefined,
    organo: datos.get("organo") || undefined,
    acto_reclamado: datos.get("acto_reclamado") || undefined,
    fecha_presentacion: datos.get("fecha_presentacion") || undefined,
  });
  if (!r.success) return { error: r.error.issues[0].message };
  const d = r.data;

  const supabase = await crearClienteServidor();

  if (!clienteId) {
    const { data: nuevo, error } = await supabase
      .from("cliente")
      .insert({
        nombre: nombreNuevo,
        tipo: String(datos.get("cliente_tipo") ?? "fisica"),
        rfc: String(datos.get("cliente_rfc") ?? "").trim() || null,
        correo: String(datos.get("cliente_correo") ?? "").trim() || null,
        telefono: String(datos.get("cliente_telefono") ?? "").trim() || null,
      })
      .select("id")
      .single();
    if (error || !nuevo) return { error: `No se pudo crear el cliente: ${error?.message}` };
    clienteId = nuevo.id;
  }

  const clave = await siguienteClave(supabase);

  const { data: asunto, error } = await supabase
    .from("asunto")
    .insert({
      clave,
      caratula: d.caratula,
      tipo: d.tipo,
      materia: d.materia || null,
      numero_expediente: d.numero_expediente || null,
      organo: d.organo || null,
      acto_reclamado: d.acto_reclamado || null,
      fecha_presentacion: d.fecha_presentacion || null,
      cliente_id: clienteId,
      responsable_id: perfil.id,
      estado: "activo",
    })
    .select("id")
    .single();

  if (error || !asunto) return { error: `No se pudo crear el expediente: ${error?.message}` };

  // Las partes que ya se conocen al abrir el asunto.
  const quejoso = String(datos.get("quejoso") ?? "").trim();
  const ordenadora = String(datos.get("autoridad_ordenadora") ?? "").trim();
  const ejecutora = String(datos.get("autoridad_ejecutora") ?? "").trim();
  const partes = [
    quejoso && { asunto_id: asunto.id, caracter: "quejoso", nombre: quejoso, naturaleza: null },
    ordenadora && {
      asunto_id: asunto.id, caracter: "autoridad_responsable",
      nombre: ordenadora, naturaleza: "ordenadora",
    },
    ejecutora && {
      asunto_id: asunto.id, caracter: "autoridad_responsable",
      nombre: ejecutora, naturaleza: "ejecutora",
    },
  ].filter(Boolean);
  if (partes.length) await supabase.from("parte").insert(partes);

  revalidatePath("/expedientes");
  revalidatePath("/");
  redirect(`/expedientes/${asunto.id}`);
}

/** Da acceso al portal a un cliente que ya existe. */
export async function enlazarPortal(datos: FormData) {
  await requerirDespacho();
  const clienteId = String(datos.get("cliente_id") ?? "");
  const perfilId = String(datos.get("perfil_id") ?? "") || null;
  if (!clienteId) return;

  const supabase = await crearClienteServidor();
  await supabase.from("cliente").update({ perfil_id: perfilId }).eq("id", clienteId);
  revalidatePath("/expedientes");
}
