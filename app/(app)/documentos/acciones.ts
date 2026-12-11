"use server";

import { revalidatePath } from "next/cache";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoDoc = { error?: string; ok?: string };

const MIMES = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);
const TOPE = 25 * 1024 * 1024;

function nombreSeguro(n: string): string {
  return n
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

/**
 * Guarda un documento en el expediente. Aqui NO se llama al modelo: subir un
 * archivo y analizarlo son dos cosas distintas, y mezclarlas obliga a esperar
 * un minuto para guardar un acuse que nadie necesita transcribir.
 */
export async function guardarDocumento(
  _previo: EstadoDoc,
  datos: FormData,
): Promise<EstadoDoc> {
  const perfil = await requerirDespacho();

  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elija un archivo" };
  if (archivo.size > TOPE) {
    return { error: `El archivo pesa ${Math.round(archivo.size / 1048576)} MB y el tope son 25 MB` };
  }
  if (!MIMES.has(archivo.type)) {
    return { error: `No se admiten archivos de tipo «${archivo.type || "desconocido"}»` };
  }

  const asuntoId = String(datos.get("asunto_id") ?? "").trim();
  if (!asuntoId) return { error: "Elija el expediente al que pertenece" };

  const supabase = await crearClienteServidor();
  const ruta = `asuntos/${asuntoId}/${crypto.randomUUID()}-${nombreSeguro(archivo.name)}`;

  const { error: errSubida } = await supabase.storage
    .from("documentos")
    .upload(ruta, archivo, { contentType: archivo.type, upsert: false });
  if (errSubida) return { error: `No se pudo guardar: ${errSubida.message}` };

  const { error: errFicha } = await supabase.from("documento").insert({
    ruta,
    nombre_original: archivo.name,
    mime: archivo.type,
    tamano: archivo.size,
    tipo_documental: String(datos.get("tipo_documental") ?? "otro"),
    fecha_documento: String(datos.get("fecha_documento") ?? "") || null,
    descripcion: String(datos.get("descripcion") ?? "").trim() || null,
    visible_cliente: datos.get("visible_cliente") === "on",
    asunto_id: asuntoId,
    subido_por: perfil.id,
  });

  // Si la ficha falla, el archivo huerfano no sirve de nada: se retira.
  if (errFicha) {
    await supabase.storage.from("documentos").remove([ruta]);
    return { error: `No se pudo registrar: ${errFicha.message}` };
  }

  revalidatePath("/documentos");
  revalidatePath(`/expedientes/${asuntoId}`);
  return { ok: `«${archivo.name}» guardado en el expediente.` };
}

/** Abrir o cerrar un documento al portal del cliente. */
export async function cambiarVisibilidad(datos: FormData) {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  const visible = datos.get("visible") === "1";
  if (!id) return;

  const supabase = await crearClienteServidor();
  await supabase.from("documento").update({ visible_cliente: visible }).eq("id", id);
  revalidatePath("/documentos");
}

/** Nada se borra: se archiva. */
export async function archivarDocumento(datos: FormData) {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  if (!id) return;
  const supabase = await crearClienteServidor();
  await supabase.from("documento").update({ archivado_en: new Date().toISOString() }).eq("id", id);
  revalidatePath("/documentos");
}
