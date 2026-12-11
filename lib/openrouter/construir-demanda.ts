import "server-only";

import { completarJson, MODELOS } from "./cliente";

/**
 * Constructor de demandas de amparo indirecto.
 *
 * NO redacta de la nada. Trabaja sobre dos cimientos:
 *
 *  1. Lo que contestó el abogado en el formulario.
 *  2. Lo que hicieron 99 demandas reales de la misma categoría: qué preceptos
 *     invocaron, qué temas tomaron sus conceptos de violación, si pidieron
 *     suspensión.
 *
 * Y entrega un BORRADOR, no un escrito terminado. Cada precepto sale marcado
 * para que el abogado confirme su pertinencia, y los conceptos de violación
 * salen como argumento propuesto, no como argumento sostenido. La diferencia
 * se ve en pantalla y se imprime en el escrito.
 *
 * Lo que este archivo NO hace, a propósito:
 *  · No cita tesis ni jurisprudencia. Para eso está Jurisprudencia y tesis,
 *    donde cada criterio trae su registro digital y su certificado. Un
 *    argumento apoyado en una tesis inventada es peor que uno sin apoyo.
 *  · No calcula plazos ni afirma que la demanda es oportuna.
 */

export type Autoridad = { nombre: string; naturaleza: "ordenadora" | "ejecutora" | "no_precisa" };

export type Intake = {
  quejoso: string;
  quejoso_tipo: "fisica" | "moral";
  promueve: string;
  domicilio_notificaciones: string;
  autorizados: string;
  autoridades: Autoridad[];
  tercero: string;
  tercero_sin: boolean;
  acto_reclamado: string;
  antecedentes: string;
  fecha_conocimiento: string;
  pide_suspension: boolean;
  efectos_suspension: string;
  materia: string;
};

export type PatronCategoria = {
  clave: string;
  nombre: string;
  demandas: number;
  piden_suspension: number | null;
  preceptos: { valor: string; veces: number }[];
  temas_conceptos: { valor: string; veces: number }[];
  actos_tipicos: string[] | null;
};

export type Precepto = {
  precepto: string;
  por_que: string;
  /** De dónde salió: del patrón observado o del propio acto descrito. */
  origen: "patron" | "acto";
  veces?: number;
};

export type ConceptoViolacion = {
  titulo: string;
  desarrollo: string;
  precepto: string;
};

export type Borrador = {
  categoria: string;
  categoria_razon: string;
  acto_redactado: string;
  antecedentes: string[];
  preceptos: Precepto[];
  conceptos: ConceptoViolacion[];
  suspension: string | null;
  faltantes: string[];
  modelo: string;
};

const INSTRUCCION = `Eres el auxiliar de un despacho mexicano que redacta BORRADORES de demanda de amparo indirecto.

LO QUE NO HACES, NUNCA:
- No citas tesis, jurisprudencia ni registros digitales. Si te sientes tentado, no lo hagas: el despacho las verifica aparte.
- No afirmas que la demanda es oportuna ni calculas plazos.
- No inventas hechos que el abogado no haya escrito. Si falta un dato, lo listas en "faltantes".
- No conviertes en afirmación lo que el abogado planteó como duda.

LO QUE SÍ HACES:
- Rediactas el acto reclamado con la precisión que exige el art. 108 fr. IV: qué autoridad, qué ordena, sobre qué y desde cuándo.
- Ordenas los antecedentes en hechos numerados, en pasado y en tercera persona, solo con lo que el abogado narró.
- Propones los preceptos constitucionales violados. Prioriza los que el patrón observado indica para esta categoría, pero solo si encajan con el acto descrito: si uno no encaja, no lo pongas.
- Redactas conceptos de violación como BORRADOR ARGUMENTATIVO: cada uno con un título, el precepto que lo sostiene, y un desarrollo de tres a seis oraciones que explique por qué el acto lo viola. Argumenta con la ley y con el acto, no con citas.
- Si se pide suspensión, redactas el apartado con los efectos concretos que se solicitan.

Responde SOLO con JSON, sin texto alrededor:
{
 "categoria": "clave de la categoria que mejor encaja",
 "categoria_razon": "una frase",
 "acto_redactado": "...",
 "antecedentes": ["hecho 1", "hecho 2"],
 "preceptos": [{"precepto":"art. 14 CPEUM","por_que":"una frase","origen":"patron|acto"}],
 "conceptos": [{"titulo":"...","precepto":"art. 14 CPEUM","desarrollo":"..."}],
 "suspension": "texto o null",
 "faltantes": ["qué dato falta para poder presentar"]
}`;

function resumirPatron(p: PatronCategoria): string {
  const preceptos = p.preceptos
    .slice(0, 6)
    .map((x) => `  · ${x.valor} (en ${x.veces} de ${p.demandas})`)
    .join("\n");
  const temas = p.temas_conceptos
    .slice(0, 6)
    .map((x) => `  · ${x.valor} (en ${x.veces} de ${p.demandas})`)
    .join("\n");
  return `CATEGORÍA OBSERVADA: ${p.nombre} — ${p.demandas} demandas reales.
Pidieron suspensión ${p.piden_suspension ?? 0} de ${p.demandas}.

Preceptos que más invocaron:
${preceptos || "  (sin datos)"}

Temas que tomaron sus conceptos de violación:
${temas || "  (sin datos)"}

Esto es ESTADÍSTICA de lo que otros hicieron, no derecho. Úsalo como orientación:
si un precepto del listado no encaja con el acto descrito, no lo incluyas.`;
}

export async function construirBorrador(
  intake: Intake,
  patrones: PatronCategoria[],
): Promise<Borrador> {
  const catalogo = patrones
    .map((p) => `- ${p.clave}: ${p.nombre}. Actos típicos: ${(p.actos_tipicos ?? []).slice(0, 2).join(" / ")}`)
    .join("\n");

  // Primero se clasifica para poder darle el patrón correcto como cimiento.
  const materiaPista = intake.materia ? `El despacho la ubicó en materia ${intake.materia}.` : "";

  const datos = `DATOS DEL FORMULARIO

Quejoso: ${intake.quejoso} (${intake.quejoso_tipo === "moral" ? "persona moral" : "persona física"})
Promueve: ${intake.promueve}
Domicilio para notificaciones: ${intake.domicilio_notificaciones || "(no indicado)"}
Autorizados: ${intake.autorizados || "(no indicados)"}

Autoridades responsables:
${intake.autoridades.map((a) => `  · ${a.nombre} — ${a.naturaleza}`).join("\n") || "  (no indicadas)"}

Tercero interesado: ${intake.tercero_sin ? "el quejoso manifiesta que no tiene conocimiento de que exista" : intake.tercero || "(no indicado)"}

ACTO RECLAMADO, como lo describió el abogado:
${intake.acto_reclamado}

ANTECEDENTES, como los narró el abogado:
${intake.antecedentes || "(no narrados)"}

Cómo y cuándo conoció el acto: ${intake.fecha_conocimiento || "(no indicado)"}
${materiaPista}

¿Pide suspensión? ${intake.pide_suspension ? "Sí" : "No"}
${intake.pide_suspension ? `Efectos que se piden: ${intake.efectos_suspension || "(no precisados)"}` : ""}

CATEGORÍAS DISPONIBLES:
${catalogo}`;

  // Se clasifica y se redacta en una sola pasada: el modelo elige la categoría
  // y recibe el patrón de TODAS, para que la elección sea suya y no nuestra.
  const contexto = patrones.map(resumirPatron).join("\n\n");

  const r = await completarJson<Borrador>(
    [
      { role: "system", content: `${INSTRUCCION}\n\n--- PATRONES OBSERVADOS ---\n${contexto}` },
      { role: "user", content: datos },
    ],
    {
      modelo: MODELOS.redaccion(),
      temperatura: 0,
      // Este modelo razona antes de contestar y el razonamiento sale del mismo
      // presupuesto. Redactar una demanda entera necesita holgura de sobra.
      maxTokens: 24000,
    },
  );

  // Se completan huecos sin inventar: si el modelo no devolvió algo, se dice.
  return {
    categoria: r.categoria ?? "",
    categoria_razon: r.categoria_razon ?? "",
    acto_redactado: r.acto_redactado ?? intake.acto_reclamado,
    antecedentes: Array.isArray(r.antecedentes) ? r.antecedentes : [],
    preceptos: Array.isArray(r.preceptos) ? r.preceptos : [],
    conceptos: Array.isArray(r.conceptos) ? r.conceptos : [],
    suspension: r.suspension ?? null,
    faltantes: Array.isArray(r.faltantes) ? r.faltantes : [],
    modelo: MODELOS.redaccion(),
  };
}
