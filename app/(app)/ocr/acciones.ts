"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { transcribir } from "@/lib/openrouter/ocr";
import { extraerCampos } from "@/lib/openrouter/extraer";
import { anotarLlamada } from "@/lib/openrouter/bitacora";

export type EstadoOcr = { error?: string };

const MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const TOPE = 20 * 1024 * 1024;

/** Quita acentos y espacios raros del nombre, para que la ruta sea sana. */
function nombreSeguro(n: string): string {
  return n
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

/**
 * Sube un documento, lo transcribe y propone los campos.
 *
 * Nada de lo que propone la IA toca el expediente: todo nace como PROPUESTO y
 * espera a que una persona lo apruebe en la pantalla de revisión.
 */
export async function analizarDocumento(
  _previo: EstadoOcr,
  datos: FormData,
): Promise<EstadoOcr> {
  const perfil = await requerirDespacho();

  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Elija un archivo" };
  }
  if (archivo.size > TOPE) {
    return { error: `El archivo pesa ${Math.round(archivo.size / 1048576)} MB y el tope son 20 MB` };
  }
  if (!MIMES.has(archivo.type)) {
    return { error: `No se admiten archivos de tipo «${archivo.type || "desconocido"}». Use PDF, JPG, PNG o WEBP.` };
  }

  const supabase = await crearClienteServidor();
  const bytes = new Uint8Array(await archivo.arrayBuffer());

  const hoy = new Date().toISOString().slice(0, 10);
  const ruta = `ocr/${hoy}/${crypto.randomUUID()}-${nombreSeguro(archivo.name)}`;

  // El archivo se guarda ANTES de llamar al modelo: si el OCR falla, no se
  // pierde lo que el usuario subió.
  const { error: errorSubida } = await supabase.storage
    .from("documentos")
    .upload(ruta, archivo, { contentType: archivo.type, upsert: false });
  if (errorSubida) return { error: `No se pudo guardar el archivo: ${errorSubida.message}` };

  let texto: string;
  let modeloOcr: string;
  const t0 = Date.now();
  try {
    const r = await transcribir(bytes, archivo.type, archivo.name);
    texto = r.texto;
    modeloOcr = r.modelo;
    await anotarLlamada({
      tarea: "transcribir", modelo: r.modelo, ms: Date.now() - t0,
      uso: r.uso as never, perfilId: perfil.id,
    });
  } catch (e) {
    await anotarLlamada({
      tarea: "transcribir", modelo: "(sin respuesta)", ms: Date.now() - t0,
      exito: false, error: (e as Error).message.slice(0, 300), perfilId: perfil.id,
    });
    await supabase.storage.from("documentos").remove([ruta]);
    return { error: `No se pudo leer el documento: ${(e as Error).message}` };
  }

  if (!texto.trim()) {
    await supabase.storage.from("documentos").remove([ruta]);
    return { error: "El documento no tiene texto legible. ¿Está en blanco o muy borroso?" };
  }

  const { data: doc, error: errorFicha } = await supabase
    .from("documento")
    .insert({
      ruta,
      nombre_original: archivo.name,
      mime: archivo.type,
      tamano: archivo.size,
      tipo_documental: "otro",
      texto_ocr: texto,
      modelo_ocr: modeloOcr,
      ocr_en: new Date().toISOString(),
      subido_por: perfil.id,
    })
    .select("id")
    .single();

  if (errorFicha || !doc) {
    await supabase.storage.from("documentos").remove([ruta]);
    return { error: `No se pudo registrar el documento: ${errorFicha?.message}` };
  }

  // La extracción puede fallar sin que se pierda la transcripción: el documento
  // ya está guardado y se puede reintentar.
  const t1 = Date.now();
  try {
    const { campos, modelo } = await extraerCampos(texto);
    await anotarLlamada({
      tarea: "extraer", modelo, ms: Date.now() - t1,
      documentoId: doc.id, perfilId: perfil.id,
    });
    const filas = campos.map((c) => ({
      documento_id: doc.id,
      campo: c.clave,
      valor: c.valor,
      evidencia: c.evidencia,
      banda: c.banda,
      estado: "PROPUESTO",
      modelo,
    }));
    await supabase.from("dato_extraido").insert(filas);
  } catch (e) {
    await anotarLlamada({
      tarea: "extraer", modelo: "(sin respuesta)", ms: Date.now() - t1,
      documentoId: doc.id, exito: false,
      error: (e as Error).message.slice(0, 300), perfilId: perfil.id,
    });
    // Se sigue: la revisión mostrará el texto aunque no haya campos.
  }

  revalidatePath("/ocr");
  redirect(`/ocr/${doc.id}`);
}

/** Aprobar o descartar un dato propuesto. Aquí es donde decide la persona. */
export async function decidirDato(formulario: FormData) {
  const perfil = await requerirDespacho();
  const id = String(formulario.get("id"));
  const estado = String(formulario.get("estado"));
  const documentoId = String(formulario.get("documento_id"));

  if (!["APLICADO", "DESCARTADO"].includes(estado)) return;

  const supabase = await crearClienteServidor();
  await supabase
    .from("dato_extraido")
    .update({
      estado,
      decidido_por: perfil.id,
      decidido_en: new Date().toISOString(),
    })
    .eq("id", id);

  revalidatePath(`/ocr/${documentoId}`);
}
