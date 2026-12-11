"use server";

import { revalidatePath } from "next/cache";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { leerDescarga } from "@/lib/repositorio-scjn";

export type EstadoImportacion = {
  error?: string;
  ok?: { total: number; acuse: string | null; archivo: string | null; avisos: string[] };
};

const TOPE = 40 * 1024 * 1024;

/**
 * Importa una descarga del Repositorio Institucional de la SCJN.
 *
 * Importar es acto del despacho: la RLS solo lo permite a quien es del
 * despacho, y cada criterio queda con el archivo del que salio.
 */
export async function importarDescarga(
  _previo: EstadoImportacion,
  datos: FormData,
): Promise<EstadoImportacion> {
  const perfil = await requerirDespacho();

  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Elija el ZIP que descargó del repositorio" };
  }
  if (archivo.size > TOPE) {
    return { error: `El archivo pesa ${Math.round(archivo.size / 1048576)} MB y el tope son 40 MB` };
  }

  let lectura;
  try {
    const buffer = Buffer.from(await archivo.arrayBuffer());
    lectura = leerDescarga(buffer, archivo.name);
  } catch (e) {
    return { error: `No se pudo leer la descarga: ${(e as Error).message}` };
  }

  if (!lectura.criterios.length) {
    return { error: "La descarga no trae ningun criterio con registro digital." };
  }

  const supabase = await crearClienteServidor();
  const LOTE = 25;
  let guardados = 0;

  for (let i = 0; i < lectura.criterios.length; i += LOTE) {
    const lote = lectura.criterios
      .slice(i, i + LOTE)
      .map((c) => ({ ...c, importado_por: perfil.id, importado_en: new Date().toISOString() }));
    const { error } = await supabase
      .from("criterio")
      .upsert(lote, { onConflict: "registro_digital" });
    if (error) return { error: `Fallo al guardar: ${error.message}` };
    guardados += lote.length;
  }

  revalidatePath("/knowledge");
  return {
    ok: {
      total: guardados,
      acuse: lectura.acuse,
      archivo: lectura.archivoDatos,
      avisos: lectura.avisos,
    },
  };
}
