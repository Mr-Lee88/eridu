import "server-only";

import { completar, MODELOS } from "./cliente";

/**
 * Etapa 1: transcribir. Nada más.
 *
 * La instrucción es deliberadamente obstinada, y hace falta que lo sea: con una
 * instrucción suave el modelo «corrige» las erratas aunque se le prohíba. Está
 * medido contra este mismo documento: pedirle «sin corregir» no bastó —cambió
 * DESTRUBLE por DESTRUIBLE—, y solo con los ejemplos de abajo lo respetó.
 *
 * Importa porque en un documento judicial la errata es dato: puede ser el
 * defecto que se combate.
 */
const INSTRUCCION = `Eres un transcriptor forense. Copias caracteres, no interpretas lenguaje.

PROHIBIDO ABSOLUTAMENTE corregir ortografía, acentos, concordancia o erratas.
Si el documento dice una palabra mal escrita, la copias MAL ESCRITA.
Ejemplos de lo que NO debes hacer:
  el documento dice "DESTRUBLE"  -> escribes "DESTRUBLE", NUNCA "DESTRUIBLE"
  el documento dice "resivido"   -> escribes "resivido",  NUNCA "recibido"
Si dudas entre lo que ves y lo que "debería decir", SIEMPRE gana lo que ves.

Transcribe TODO el texto visible en orden de lectura, incluidos encabezados,
números de oficio, montos, fechas y razones de notificación.
Lo ilegible: [ilegible]. Sellos y firmas, descritos entre corchetes: [sello], [firma].
Responde únicamente con la transcripción, sin comentarios.`;

export type ResultadoOcr = {
  texto: string;
  modelo: string;
  tokens?: number;
  /** Lo que informó el proveedor, para la bitácora. */
  uso?: Record<string, unknown>;
};

export async function transcribir(
  bytes: Uint8Array,
  mime: string,
  nombre: string,
): Promise<ResultadoOcr> {
  const b64 = Buffer.from(bytes).toString("base64");
  const esPdf = mime === "application/pdf" || nombre.toLowerCase().endsWith(".pdf");

  const contenido = esPdf
    ? ([
        { type: "text" as const, text: INSTRUCCION },
        {
          type: "file" as const,
          file: { filename: nombre, file_data: `data:application/pdf;base64,${b64}` },
        },
      ])
    : ([
        { type: "text" as const, text: INSTRUCCION },
        { type: "image_url" as const, image_url: { url: `data:${mime};base64,${b64}` } },
      ]);

  const r = await completar([{ role: "user", content: contenido }], {
    modelo: MODELOS.ocr(),
    temperatura: 0,
    maxTokens: 16000, // la transcripción es larga y además el modelo razona
    // En PDF el motor dedicado cobra por página y transcribe mejor que la visión
    // genérica. En imagen no aplica: va al modelo de visión directo.
    plugins: esPdf ? [{ id: "file-parser", pdf: { engine: "mistral-ocr" } }] : undefined,
  });

  return { texto: r.texto.trim(), modelo: r.modelo, tokens: r.uso?.total_tokens, uso: r.uso as Record<string, unknown> };
}
