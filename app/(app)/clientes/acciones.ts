"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoCliente = { error?: string; ok?: string };

const esquema = z.object({
  nombre: z.string().trim().min(3, "Escriba el nombre o la razón social"),
  tipo: z.enum(["fisica", "moral"]),
  rfc: z.string().trim().optional(),
  correo: z.string().trim().optional(),
  telefono: z.string().trim().optional(),
});

function limpiar(datos: FormData) {
  return {
    nombre: datos.get("nombre"),
    tipo: datos.get("tipo"),
    rfc: String(datos.get("rfc") ?? "").trim() || undefined,
    correo: String(datos.get("correo") ?? "").trim() || undefined,
    telefono: String(datos.get("telefono") ?? "").trim() || undefined,
  };
}

export async function crearCliente(
  _previo: EstadoCliente,
  datos: FormData,
): Promise<EstadoCliente> {
  await requerirDespacho();
  const r = esquema.safeParse(limpiar(datos));
  if (!r.success) return { error: r.error.issues[0].message };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("cliente")
    .insert({
      nombre: r.data.nombre,
      tipo: r.data.tipo,
      rfc: r.data.rfc ?? null,
      correo: r.data.correo ?? null,
      telefono: r.data.telefono ?? null,
    })
    .select("id")
    .single();

  if (error || !data) return { error: `No se pudo dar de alta: ${error?.message}` };

  revalidatePath("/clientes");
  redirect(`/clientes/${data.id}`);
}

export async function actualizarCliente(
  _previo: EstadoCliente,
  datos: FormData,
): Promise<EstadoCliente> {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  if (!id) return { error: "Falta el cliente" };

  const r = esquema.safeParse(limpiar(datos));
  if (!r.success) return { error: r.error.issues[0].message };

  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("cliente")
    .update({
      nombre: r.data.nombre,
      tipo: r.data.tipo,
      rfc: r.data.rfc ?? null,
      correo: r.data.correo ?? null,
      telefono: r.data.telefono ?? null,
    })
    .eq("id", id);

  if (error) return { error: `No se pudo guardar: ${error.message}` };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  return { ok: "Datos actualizados." };
}

/**
 * Da o quita acceso al portal.
 *
 * El acceso se concede enlazando el cliente con una cuenta que YA existe: ERIDU
 * no crea cuentas ni asigna contraseñas. Quien entra debe haberse dado de alta
 * por su cuenta, y así el despacho nunca conoce la contraseña de su cliente.
 */
export async function cambiarPortal(datos: FormData) {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  const perfilId = String(datos.get("perfil_id") ?? "").trim() || null;
  if (!id) return;

  const supabase = await crearClienteServidor();
  await supabase.from("cliente").update({ perfil_id: perfilId }).eq("id", id);
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
}

/** Nada se borra: se archiva. */
export async function archivarCliente(datos: FormData) {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  if (!id) return;
  const supabase = await crearClienteServidor();
  await supabase.from("cliente").update({ archivado_en: new Date().toISOString() }).eq("id", id);
  revalidatePath("/clientes");
  redirect("/clientes");
}
