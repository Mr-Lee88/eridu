import "server-only";

/**
 * Cliente de OpenRouter. REST a pelo, sin SDK ni dependencias.
 *
 * La llave vive en `OPENROUTER_API_KEY` y NUNCA lleva prefijo `NEXT_PUBLIC_`:
 * esas variables viajan al navegador, y publicar la llave es regalarla.
 */

const URL_BASE = "https://openrouter.ai/api/v1/chat/completions";

export const MODELOS = {
  /** Transcribir. Multimodal, un millón de contexto y sin costo. */
  ocr: () => process.env.OPENROUTER_MODELO_OCR ?? "meta/muse-ember-1.1:free",
  /**
   * Extraer campos del texto ya transcrito.
   *
   * El modelo gratuito funciona, pero razona unos 12,000 tokens para esta
   * tarea y eso son ~50 s. Medido de punta a punta, la subida de un documento
   * pasaba de 75 s, que en una demostración en vivo se siente eterno.
   */
  extraccion: () =>
    process.env.OPENROUTER_MODELO_EXTRACCION ?? "anthropic/claude-haiku-5.5",
  /**
   * Redactar la demanda. Aquí el modelo gratuito no conviene: razona el doble
   * y en un escrito entero eso se nota en pantalla. Medido sobre la misma
   * tarea: 7.1 s contra 7.7 s en un concepto suelto, y la diferencia crece con
   * la longitud. Cuesta menos de un centavo por demanda.
   */
  redaccion: () =>
    process.env.OPENROUTER_MODELO_REDACCION ?? "anthropic/claude-haiku-5.5",
};

/**
 * TRAMPA DEL PRESUPUESTO DE SALIDA, comprobada contra el modelo:
 *
 * muse-ember razona antes de contestar, y el razonamiento SALE DEL MISMO
 * `max_tokens` que la respuesta. Con `max_tokens: 20` devuelve HTTP 200 y
 * contenido VACÍO —gastó 138 tokens pensando y no le quedó ninguno para
 * hablar—. Hay que dejarle sitio: nunca menos de 2000, y para transcribir un
 * documento, mucho más.
 *
 * Tampoco admite `reasoning: { enabled: false }`: contesta 400. No se manda.
 */
const MINIMO_TOKENS = 2000;

export type ParteContenido =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

export type Mensaje = {
  role: "system" | "user" | "assistant";
  content: string | ParteContenido[];
};

export class ErrorOpenRouter extends Error {
  constructor(
    mensaje: string,
    readonly estado?: number,
  ) {
    super(mensaje);
    this.name = "ErrorOpenRouter";
  }
}

type Opciones = {
  modelo?: string;
  temperatura?: number;
  maxTokens?: number;
  plugins?: unknown[];
  formato?: unknown;
};

export type Respuesta = {
  texto: string;
  modelo: string;
  uso?: { total_tokens?: number; prompt_tokens?: number; completion_tokens?: number };
};

export async function completar(mensajes: Mensaje[], o: Opciones = {}): Promise<Respuesta> {
  const llave = process.env.OPENROUTER_API_KEY;
  if (!llave) throw new ErrorOpenRouter("Falta OPENROUTER_API_KEY en el entorno.");

  const cuerpo: Record<string, unknown> = {
    model: o.modelo ?? MODELOS.ocr(),
    messages: mensajes,
    // Cero creatividad: el mismo documento debe dar el mismo resultado.
    temperature: o.temperatura ?? 0,
    max_tokens: Math.max(o.maxTokens ?? 8000, MINIMO_TOKENS),
    // Los documentos llevan datos de expedientes: solo proveedores que no los guardan.
    provider: { data_collection: "deny" },
  };
  if (o.plugins) cuerpo.plugins = o.plugins;
  if (o.formato) cuerpo.response_format = o.formato;

  const r = await fetch(URL_BASE, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${llave}`,
      "Content-Type": "application/json",
      "X-Title": "ERIDU",
    },
    body: JSON.stringify(cuerpo),
  });

  if (!r.ok) {
    const detalle = await r.text().catch(() => "");
    throw new ErrorOpenRouter(
      `OpenRouter respondió ${r.status}: ${detalle.slice(0, 300)}`,
      r.status,
    );
  }

  const j = (await r.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
    usage?: Respuesta["uso"];
  };

  const texto = j.choices?.[0]?.message?.content;
  if (typeof texto !== "string") {
    throw new ErrorOpenRouter("OpenRouter no devolvió contenido.");
  }

  return { texto, modelo: j.model ?? String(cuerpo.model), uso: j.usage };
}

/** Igual, pero exigiendo JSON. Limpia las vallas ```json que algunos modelos ponen. */
export async function completarJson<T>(mensajes: Mensaje[], o: Opciones = {}): Promise<T> {
  const r = await completar(mensajes, o);
  let t = r.texto.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }
  try {
    return JSON.parse(t) as T;
  } catch {
    throw new ErrorOpenRouter(`La respuesta no era JSON válido: ${t.slice(0, 200)}`);
  }
}
