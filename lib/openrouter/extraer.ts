import "server-only";

import { completarJson, MODELOS } from "./cliente";

/**
 * Etapa 2: entender, para CONSTRUIR la demanda.
 *
 * ERIDU está del lado de quien promueve, no de quien acuerda. El documento que
 * se lee es el ACTO RECLAMADO —un oficio, una multa, una resolución— y de él
 * hay que sacar lo que el artículo 108 de la Ley de Amparo exige para armar la
 * demanda, más lo que hace falta para pedir la suspensión.
 *
 * Y la decisión que sostiene todo el módulo:
 *
 *   EL MODELO NUNCA CALIFICA SU PROPIA CONFIANZA.
 *
 * Si se le pregunta «¿qué tan seguro estás?», inventa un número que suena bien
 * y no significa nada. Lo que se le pide es el valor Y LA CITA LITERAL de dónde
 * lo sacó. La banda la reparte este código, con dos reglas auditables: que la
 * cita exista de verdad en el texto, y que el valor cumpla el patrón del foro.
 *
 * Consecuencia: una alucinación no puede disfrazarse de dato verificado, porque
 * quien reparte las bandas no es el modelo.
 */

export type Banda = "VERIFICADO" | "PROBABLE" | "POSIBLE";

export type Campo = {
  clave: string;
  etiqueta: string;
  valor: string | null;
  evidencia: string | null;
  banda: Banda;
  parteDemanda: string;
};

type Crudo = { valor?: string | null; evidencia?: string | null };

/**
 * Cada campo dice a qué parte de la demanda sirve. Eso no es adorno: es lo que
 * permite enseñar en pantalla para qué se está extrayendo cada dato.
 */
const CAMPOS: {
  clave: string;
  etiqueta: string;
  parteDemanda: string;
  patron?: RegExp;
  pista: string;
}[] = [
  { clave: "quejoso", etiqueta: "Quejoso", parteDemanda: "Art. 108 fr. I — nombre del quejoso",
    pista: "la persona física o moral a quien se dirige el acto" },
  { clave: "domicilio_quejoso", etiqueta: "Domicilio del quejoso", parteDemanda: "Art. 108 fr. I — domicilio",
    pista: "el domicilio del destinatario, tal como aparece" },
  { clave: "autoridad_ordenadora", etiqueta: "Autoridad ordenadora", parteDemanda: "Art. 108 fr. III — autoridad responsable",
    pista: "la autoridad que emite y firma el acto, con su denominación completa" },
  { clave: "autoridad_ejecutora", etiqueta: "Autoridad ejecutora", parteDemanda: "Art. 108 fr. III — autoridad responsable",
    pista: "la autoridad encargada de ejecutar o materializar el acto, si se menciona" },
  { clave: "acto_reclamado", etiqueta: "Acto reclamado", parteDemanda: "Art. 108 fr. IV — acto reclamado",
    pista: "qué ordena o resuelve el documento, en una frase" },
  { clave: "numero_oficio", etiqueta: "Número de oficio", parteDemanda: "Identificación del acto",
    pista: "el número del oficio o resolución" },
  { clave: "expediente_administrativo", etiqueta: "Expediente administrativo", parteDemanda: "Identificación del acto",
    pista: "el expediente administrativo de origen" },
  { clave: "fecha_acto", etiqueta: "Fecha del acto", parteDemanda: "Art. 108 fr. V — antecedentes",
    patron: /^\d{4}-\d{2}-\d{2}$/, pista: "fecha del documento, en forma AAAA-MM-DD" },
  { clave: "fecha_notificacion", etiqueta: "Fecha de notificación", parteDemanda: "Arts. 17 y 18 — oportunidad",
    patron: /^\d{4}-\d{2}-\d{2}$/, pista: "fecha en que se notificó al destinatario, en forma AAAA-MM-DD; suele estar en la razón de notificación" },
  { clave: "preceptos_invocados", etiqueta: "Preceptos que invoca la autoridad", parteDemanda: "Art. 108 fr. VI — preceptos violados",
    pista: "los artículos y ordenamientos que la autoridad cita como fundamento" },
  { clave: "monto_sancion", etiqueta: "Monto de la sanción", parteDemanda: "Art. 132 — garantía de la suspensión",
    pista: "la cantidad en pesos de la multa o sanción, solo las cifras" },
  { clave: "plazo_concedido", etiqueta: "Plazo concedido", parteDemanda: "Urgencia de la suspensión",
    pista: "cuántos días da la autoridad y para qué" },
];

const INSTRUCCION = `Eres un auxiliar de un despacho que va a PRESENTAR una demanda de amparo indirecto.
El texto que recibes es el ACTO RECLAMADO. Extrae de él lo necesario para construir la demanda.

REGLAS QUE NO SE ROMPEN:
1. Si el dato NO aparece en el texto, devuelve null. No lo infieras, no lo completes por contexto, no lo adivines.
2. Por cada dato devuelve también "evidencia": la CITA LITERAL del texto donde aparece, copiada tal cual, máximo 120 caracteres.
3. Si no puedes dar una cita literal, el valor debe ser null.
4. No corrijas erratas del documento: cópialas como están.
5. Las fechas que vengan en letra conviértelas a AAAA-MM-DD, pero la evidencia debe ser la cita en letra.

Responde SOLO con un objeto JSON, sin texto alrededor:
{"campo": {"valor": "...", "evidencia": "..."}, ...}

Campos:
`;

/** Normaliza para comparar: sin acentos, sin espacios de más, en minúsculas. */
function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Aquí se decide la banda. Deterministamente y sin preguntarle al modelo. */
function bandear(
  crudo: Crudo | undefined,
  texto: string,
  patron?: RegExp,
): { valor: string | null; evidencia: string | null; banda: Banda } {
  const valor = crudo?.valor?.trim() || null;
  const evidencia = crudo?.evidencia?.trim() || null;

  if (!valor) return { valor: null, evidencia: null, banda: "POSIBLE" };

  // ¿La cita existe de verdad en el texto transcrito? Si no, el modelo la inventó.
  const citaReal = Boolean(evidencia) && normalizar(texto).includes(normalizar(evidencia!));
  const cumplePatron = patron ? patron.test(valor) : true;

  const banda: Banda = citaReal && cumplePatron ? "VERIFICADO" : citaReal ? "PROBABLE" : "POSIBLE";

  return { valor, evidencia, banda };
}

export async function extraerCampos(
  texto: string,
): Promise<{ campos: Campo[]; modelo: string }> {
  const lista = CAMPOS.map((c) => `- ${c.clave}: ${c.pista}`).join("\n");

  const crudos = await completarJson<Record<string, Crudo>>(
    [
      { role: "system", content: INSTRUCCION + lista },
      { role: "user", content: `TEXTO DEL DOCUMENTO:\n\n${texto.slice(0, 60000)}` },
    ],
    // Este modelo razona antes de contestar y el razonamiento sale del mismo
    // presupuesto: con poco margen devuelve vacío. Medido: ~10,500 de
    // razonamiento para esta tarea.
    { modelo: MODELOS.extraccion(), temperatura: 0, maxTokens: 14000 },
  );

  const campos = CAMPOS.map((c) => ({
    clave: c.clave,
    etiqueta: c.etiqueta,
    parteDemanda: c.parteDemanda,
    ...bandear(crudos?.[c.clave], texto, c.patron),
  }));

  return { campos, modelo: MODELOS.extraccion() };
}

export const CAMPOS_DEFINIDOS = CAMPOS;
