/**
 * Cómputo de plazos del juicio de amparo.
 *
 * CÓMO ENTIENDE ERIDU «CONTAR UN PLAZO»: cuenta y **enseña cómo contó**, día
 * por día, con el fundamento de cada paso. El resultado nace como
 * **referencia** y solo vale cuando un abogado lo confirma.
 *
 * No es cautela de adorno. Las fuentes discrepan en cuatro supuestos de la
 * propia Ley de Amparo, los órganos suspenden labores por causas que ningún
 * calendario conoce, y una fecha equivocada en amparo no es un error de
 * software: es un término perdido. Por eso el sistema muestra la cuenta en vez
 * de limitarse a dar un día.
 *
 * Reglas aplicadas, todas del texto vigente (reforma DOF 16-oct-2025):
 *  · Art. 31 — cuándo surte efectos la notificación.
 *  · Art. 22 — el plazo corre desde el día siguiente al que surte efectos,
 *    y el día del vencimiento se incluye.
 *  · Art. 19 — qué días son inhábiles.
 */

/** Días inhábiles fijos del art. 19, como mes-día. */
const INHABILES_FIJOS = [
  "01-01",
  "02-05",
  "03-21",
  "05-01",
  "05-05",
  "09-14",
  "09-16",
  "10-12",
  "11-20",
  "12-25",
] as const;

/**
 * Tres de esos días son inhábiles pero laborables: no se dictan resoluciones,
 * pero el órgano trabaja (P./J. 14/2017, registro 2015471). Se cuentan como
 * inhábiles y se advierte, porque es de los puntos donde la práctica varía.
 */
const INHABILES_PERO_LABORABLES = ["02-05", "03-21", "11-20"] as const;

export type Paso = {
  fecha: string;
  etiqueta: string;
  fundamento?: string;
  cuenta?: number;
  habil: boolean;
};

export type Computo = {
  vence: string | null;
  pasos: Paso[];
  advertencias: string[];
};

function aIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function masUnDia(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return aIso(d);
}

function diaSemana(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 domingo, 6 sábado
}

/** ¿Es inhábil? Devuelve también por qué, para poder enseñarlo. */
export function porQueInhabil(iso: string, extra: string[] = []): string | null {
  const dow = diaSemana(iso);
  if (dow === 0) return "domingo";
  if (dow === 6) return "sábado";
  const md = iso.slice(5);
  if (INHABILES_FIJOS.includes(md as (typeof INHABILES_FIJOS)[number])) {
    return INHABILES_PERO_LABORABLES.includes(md as (typeof INHABILES_PERO_LABORABLES)[number])
      ? "inhábil del art. 19 (laborable, pero no se dictan resoluciones)"
      : "inhábil del art. 19";
  }
  if (extra.includes(iso)) return "el órgano suspendió labores";
  return null;
}

/**
 * Cuenta el plazo y devuelve la cuenta completa.
 *
 * @param notificacion fecha de la notificación, AAAA-MM-DD
 * @param dias         días hábiles del plazo
 * @param esAutoridad  las autoridades surten efectos desde que la notificación
 *                     queda legalmente hecha; las demás partes, al día
 *                     siguiente (art. 31)
 * @param inhabilesExtra días en que el órgano suspendió labores
 */
export function contarPlazo(
  notificacion: string,
  dias: number,
  esAutoridad = false,
  inhabilesExtra: string[] = [],
): Computo {
  const pasos: Paso[] = [];
  const advertencias: string[] = [];

  if (!/^\d{4}-\d{2}-\d{2}$/.test(notificacion) || !dias || dias < 1) {
    return { vence: null, pasos, advertencias: ["Falta la fecha de notificación o el plazo."] };
  }

  pasos.push({
    fecha: notificacion,
    etiqueta: "Notificación",
    fundamento: "Fecha en que se practicó",
    habil: !porQueInhabil(notificacion, inhabilesExtra),
  });

  // Art. 31: cuándo surte efectos.
  const surte = esAutoridad ? notificacion : masUnDia(notificacion);
  pasos.push({
    fecha: surte,
    etiqueta: esAutoridad
      ? "Surte efectos (autoridad: desde que queda legalmente hecha)"
      : "Surte efectos (día siguiente a la notificación)",
    fundamento: "Art. 31",
    habil: !porQueInhabil(surte, inhabilesExtra),
  });

  // Art. 22: el plazo corre desde el día siguiente al que surte efectos.
  let cursor = masUnDia(surte);
  let contados = 0;
  let guarda = 0;

  while (contados < dias && guarda < 400) {
    guarda++;
    const razon = porQueInhabil(cursor, inhabilesExtra);
    if (razon) {
      pasos.push({ fecha: cursor, etiqueta: `No corre: ${razon}`, habil: false });
    } else {
      contados++;
      pasos.push({
        fecha: cursor,
        etiqueta: contados === dias ? "Último día del plazo" : "Día hábil",
        cuenta: contados,
        fundamento: contados === 1 ? "Art. 22: corre desde el día siguiente" : undefined,
        habil: true,
      });
    }
    if (contados < dias) cursor = masUnDia(cursor);
  }

  advertencias.push(
    "El órgano puede haber suspendido labores en días que este cálculo no conoce (art. 19).",
  );
  advertencias.push(
    "Las promociones de término se pueden presentar hasta las 24:00 h del último día (art. 21).",
  );
  if (pasos.some((p) => p.etiqueta.includes("laborable"))) {
    advertencias.push(
      "El cómputo incluye un día inhábil pero laborable (5-feb, 21-mar o 20-nov): la práctica varía.",
    );
  }

  return { vence: contados === dias ? cursor : null, pasos, advertencias };
}

/** Fecha larga, con el mes sin abreviar, como se escribe en el foro. */
export function enLetra(iso: string | null): string {
  if (!iso) return "—";
  const meses = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${meses[m - 1]} de ${a}`;
}
