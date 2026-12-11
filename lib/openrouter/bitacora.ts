import "server-only";

import { crearClienteServidor } from "@/lib/supabase/server";
import type { Respuesta } from "./cliente";

/**
 * Deja constancia de cada llamada a un modelo.
 *
 * En un despacho, «lo dijo la inteligencia artificial» no es una respuesta. Si
 * un dato acabó en un escrito, hay que poder decir qué modelo lo propuso,
 * cuándo, sobre qué documento y a petición de quién.
 *
 * NO se guarda lo que se envió ni lo que contestó: solo el rastro. Guardar los
 * prompts duplicaría datos de expedientes en otra tabla sin ninguna necesidad.
 *
 * Y nunca interrumpe el trabajo: si la bitácora falla, se anota en consola y
 * se sigue. Perder el registro de una llamada es malo; perder la transcripción
 * de un documento porque no se pudo registrar sería peor.
 */

export type Tarea = "transcribir" | "extraer" | "redactar_demanda" | "otro";

export type Apunte = {
  tarea: Tarea;
  modelo: string;
  ms: number;
  documentoId?: string | null;
  demandaId?: string | null;
  uso?: Respuesta["uso"] & { completion_tokens_details?: { reasoning_tokens?: number } };
  exito?: boolean;
  error?: string | null;
  perfilId?: string | null;
};

export async function anotarLlamada(a: Apunte): Promise<void> {
  try {
    const supabase = await crearClienteServidor();
    await supabase.from("llamada_ia").insert({
      tarea: a.tarea,
      modelo: a.modelo,
      documento_id: a.documentoId ?? null,
      demanda_id: a.demandaId ?? null,
      ms: Math.round(a.ms),
      tokens_entrada: a.uso?.prompt_tokens ?? null,
      tokens_salida: a.uso?.completion_tokens ?? null,
      tokens_razonamiento: a.uso?.completion_tokens_details?.reasoning_tokens ?? null,
      exito: a.exito ?? true,
      error: a.error ?? null,
      solicitada_por: a.perfilId ?? null,
    });
  } catch (e) {
    console.error("[eridu] no se pudo anotar la llamada al modelo:", (e as Error).message);
  }
}

/** Mide una llamada y la anota, pase lo que pase. */
export async function medirYAnotar<T>(
  datos: Omit<Apunte, "ms" | "uso" | "exito" | "error">,
  trabajo: () => Promise<{ resultado: T; uso?: Apunte["uso"] }>,
): Promise<T> {
  const t0 = Date.now();
  try {
    const { resultado, uso } = await trabajo();
    await anotarLlamada({ ...datos, ms: Date.now() - t0, uso, exito: true });
    return resultado;
  } catch (e) {
    await anotarLlamada({
      ...datos,
      ms: Date.now() - t0,
      exito: false,
      error: (e as Error).message.slice(0, 300),
    });
    throw e;
  }
}
