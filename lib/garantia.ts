/**
 * Estimación de la garantía de la suspensión del acto reclamado.
 *
 * QUÉ ES Y QUÉ NO ES. Esto es un INSUMO DE CÁLCULO. La determinación del monto
 * y su motivación son del juzgador, no de este programa. ERIDU hace la
 * aritmética y la deja asentada para que el abogado la revise y, si procede,
 * la plantee; nunca afirma cuánto fijará el juzgado.
 *
 * Fórmula del criterio obligatorio P./J. 71/2014 (10a.), registro 2008219:
 *   daños      = monto_base × inflación_anual × (meses / 12)   ← INPC
 *   perjuicios = monto_base × TIIE_28_anual   × (meses / 12)
 *   garantía   = daños + perjuicios
 *
 * Los dos índices NO vienen dentro: se consultan a la fecha del auto en INEGI
 * (INPC) y Banxico (TIIE). Traerlos precargados sería inventar una cifra que
 * cambia cada mes, y de ahí a una garantía mal estimada hay un paso.
 *
 * Antes de calcular hay cuatro supuestos donde la fórmula NO aplica. Se
 * comprueban primero: una cifra bien calculada sobre un supuesto equivocado es
 * peor que no dar cifra.
 */

/**
 * El monto base casi nunca es una cifra suelta: se compone. Así se arma en la
 * práctica, y conviene que quede desglosado para poder asentarlo.
 */
export type Composicion = {
  suerte_principal: number;
  intereses: number;
  intereses_moratorios: number;
  gastos_y_costas: number;
};

export function sumarComposicion(c: Composicion): number {
  return (
    (c.suerte_principal || 0) +
    (c.intereses || 0) +
    (c.intereses_moratorios || 0) +
    (c.gastos_y_costas || 0)
  );
}

/**
 * Cuando la condena viene en UDIS hay que convertirla a pesos con el valor de
 * la UDI de la fecha. Es frecuente en créditos y en materia hipotecaria, y
 * olvidarlo deja la garantía corta por un factor de seis o más.
 */
export function udisAPesos(udis: number, valorUdi: number): number {
  return Math.round(udis * valorUdi * 100) / 100;
}

export type Entradas = {
  monto_base: number;
  inflacion_anual: number;
  tiie_28_anual: number;
  meses_estimados: number;
  tipo_juicio: "directo" | "indirecto";
  materia: string;
  derechos_estimables_en_dinero: boolean;
  quejoso_exento: boolean;
  hay_tercero: boolean;
};

export type Resultado =
  | {
      aplica: false;
      motivo: string;
      fundamento: string;
    }
  | {
      aplica: true;
      danos: number;
      perjuicios: number;
      garantia: number;
      operaciones: string[];
      advertencias: string[];
    };

/** Los supuestos que impiden aplicar la fórmula, en el orden en que mandan. */
export function revisarSupuestos(e: Entradas): { motivo: string; fundamento: string } | null {
  if (e.quejoso_exento) {
    return {
      motivo:
        "El quejoso está exento de garantizar. No se exige garantía y la suspensión surte efectos sin ella.",
      fundamento:
        "Arts. 132 y 137 — entes públicos, personas morales oficiales y núcleos de población.",
    };
  }
  if (!e.hay_tercero) {
    return {
      motivo:
        "No hay tercero que pueda resentir daño con la suspensión, de modo que no hay nada que garantizar.",
      fundamento: "Art. 132 — la garantía existe para reparar el daño del tercero.",
    };
  }
  if (e.materia === "fiscal") {
    return {
      motivo:
        "En materia fiscal no se usa esta fórmula: se garantiza el interés fiscal ante la propia autoridad exactora.",
      fundamento: "Art. 135.",
    };
  }
  if (!e.derechos_estimables_en_dinero) {
    return {
      motivo:
        "Los derechos del tercero no son estimables en dinero. El monto es discrecional y debe motivarse; no hay fórmula que aplicar.",
      fundamento: "Arts. 132 y 133.",
    };
  }
  return null;
}

const pesos = (n: number) =>
  n.toLocaleString("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2 });

const pct = (n: number) => `${(n * 100).toFixed(2)} %`;

export function estimarGarantia(e: Entradas): Resultado {
  const bloqueo = revisarSupuestos(e);
  if (bloqueo) return { aplica: false, ...bloqueo };

  const proporcion = e.meses_estimados / 12;
  const danos = Math.round(e.monto_base * e.inflacion_anual * proporcion * 100) / 100;
  const perjuicios = Math.round(e.monto_base * e.tiie_28_anual * proporcion * 100) / 100;
  const garantia = Math.round((danos + perjuicios) * 100) / 100;

  // Se asientan las operaciones, como manda la práctica: el auto debe poder
  // reproducirse. Una cifra sin su aritmética no se puede discutir.
  const operaciones = [
    `Daños = ${pesos(e.monto_base)} × ${pct(e.inflacion_anual)} × (${e.meses_estimados} ÷ 12) = ${pesos(danos)}`,
    `Perjuicios = ${pesos(e.monto_base)} × ${pct(e.tiie_28_anual)} × (${e.meses_estimados} ÷ 12) = ${pesos(perjuicios)}`,
    `Garantía = ${pesos(danos)} + ${pesos(perjuicios)} = ${pesos(garantia)}`,
  ];

  const advertencias = [
    "La determinación del monto y su motivación son del juzgador. Esto es un insumo de cálculo.",
    "El INPC y la TIIE deben ser los vigentes a la fecha del auto: se consultan en INEGI y Banxico.",
  ];

  if (e.tipo_juicio === "indirecto") {
    advertencias.push(
      "En amparo indirecto el tiempo estimado del juicio lo fija y motiva el juzgador: no hay regla general.",
    );
  } else {
    advertencias.push(
      "En amparo directo el tiempo estimado general es de seis meses, ajustable fundada y motivadamente (P./J. 35/2018).",
    );
  }

  advertencias.push(
    "La garantía cubre daños y perjuicios por la demora, no el pago de las prestaciones reclamadas (registro 2025091).",
  );
  advertencias.push(
    "Asiente de qué fecha son el INPC y la TIIE que usó: en la práctica se hace constar el día de la consulta.",
  );

  return { aplica: true, danos, perjuicios, garantia, operaciones, advertencias };
}

/** El plazo del art. 136: cinco días para exhibirla o la suspensión deja de surtir efectos. */
export const PLAZO_EXHIBICION = {
  dias: 5,
  desde: "el día siguiente al en que surta efectos la notificación del auto",
  fundamento: "Art. 136",
  consecuencia:
    "Si no se exhibe, la suspensión deja de surtir efectos. Exhibirla después la reactiva, mientras el acto no se haya ejecutado.",
};

/** Lo que la fuente deja expresamente sin resolver. No se elige por el abogado. */
export const CONTRADICCIONES = [
  "Chávez sostiene que no se admite contragarantía si los derechos del tercero no son estimables en dinero (lo atribuye al art. 134); el art. 133 vigente manda fijar monto discrecional.",
  "El art. 137 fue reformado: las tesis 2019151 y 2014005 razonan sobre el texto anterior. Llegan al mismo resultado, pero con fundamento distinto.",
];

export const PENDIENTES = [
  "Registro digital de P./J. 35/2018.",
  "INPC y TIIE a la fecha del auto.",
  "Formas de exhibir la garantía (billete de depósito, fianza).",
];

/** Criterios que sostienen el cálculo, con su registro para poder comprobarlos. */
export const CRITERIOS = {
  obligatorios: [
    {
      tesis: "P./J. 71/2014 (10a.)",
      registro: "2008219",
      regla: "Con cantidad líquida: daños con la inflación (INPC) del tiempo estimado del juicio; perjuicios con la TIIE a 28 días.",
    },
    {
      tesis: "P./J. 35/2018 (10a.)",
      registro: null,
      regla: "Amparo directo: tiempo estimado general de seis meses, ajustable fundada y motivadamente.",
    },
    {
      tesis: "1a./J. 84/2010",
      registro: "162904",
      regla: "La contragarantía debe caucionar el monto total por el que se pretende ejecutar la sentencia civil.",
    },
  ],
  orientadores: [
    { registro: "2025091", regla: "La garantía cubre daños y perjuicios por la demora, no el pago de las prestaciones." },
    { registro: "2025373", regla: "La variación inflacionaria se toma de los meses anteriores a la fecha de fijación." },
    { registro: "2025741", regla: "No hay doble garantía aunque se haya caucionado medida cautelar en el juicio de origen." },
    { registro: "2017592", regla: "Exhibir la garantía no implica consentirla." },
    { registro: "2008579", regla: "La garantía no se devuelve por la sola admisión de la contragarantía." },
    { registro: "2015694", regla: "Si fue fianza, llamar a la afianzadora al incidente de responsabilidad." },
    { registro: "2014005", regla: "Organismos descentralizados exentos como personas morales oficiales." },
    { registro: "2018899", regla: "Empresas de participación estatal mayoritaria como S.A. no están exentas." },
  ],
};

export { pesos, pct };
