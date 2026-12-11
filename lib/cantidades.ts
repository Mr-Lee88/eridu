/**
 * Cantidades escritas como se escriben en el foro mexicano:
 *
 *   $35,816.55 (treinta y cinco mil ochocientos dieciséis pesos 55/100 M.N.)
 *
 * Los centavos NO se escriben en letra: van como fracción sobre cien, que es
 * la forma usual en autos y escritos.
 *
 * Las trampas del español que esto resuelve:
 *  · «un» y no «uno» delante de sustantivo: veintiún pesos, no veintiuno.
 *  · «cien» exacto, pero «ciento uno» en adelante.
 *  · «un millón» y no «uno millón»; «veintiún mil», no «veintiuno mil».
 *  · El singular: un peso, y cero pesos.
 *  · «de» tras millón o millones cuando van pegados al sustantivo —un millón
 *    DE pesos—, pero no cuando media una cantidad: dos millones trescientos
 *    mil pesos.
 */

const UNIDADES = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete",
  "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés",
  "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve",
];

const DECENAS = [
  "", "", "veinte", "treinta", "cuarenta", "cincuenta",
  "sesenta", "setenta", "ochenta", "noventa",
];

const CENTENAS = [
  "", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos",
  "seiscientos", "setecientos", "ochocientos", "novecientos",
];

/** 0 a 999 en letra. `apocope` convierte «uno» en «un» para ir ante sustantivo. */
function hastaMil(n: number, apocope = false): string {
  if (n === 0) return "";
  if (n === 100) return "cien";

  let texto = "";
  const centena = Math.floor(n / 100);
  const resto = n % 100;

  if (centena > 0) texto = CENTENAS[centena];

  if (resto > 0) {
    let parte: string;
    if (resto < 30) {
      parte = UNIDADES[resto];
    } else {
      const decena = Math.floor(resto / 10);
      const unidad = resto % 10;
      parte = DECENAS[decena] + (unidad > 0 ? ` y ${UNIDADES[unidad]}` : "");
    }
    // «veintiún pesos», «treinta y un pesos», «un peso».
    if (apocope) parte = parte.replace(/\buno$/, "un").replace(/veintiuno$/, "veintiún");
    texto = texto ? `${texto} ${parte}` : parte;
  }

  return texto;
}

/** Un entero en letra, hasta miles de millones. */
export function enteroEnLetra(n: number): string {
  if (n === 0) return "cero";
  if (n < 0) return `menos ${enteroEnLetra(-n)}`;

  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];

  if (millones > 0) {
    partes.push(
      millones === 1 ? "un millón" : `${hastaMil(millones, true)} millones`,
    );
  }
  if (miles > 0) {
    // «mil», no «un mil». Pero sí «veintiún mil», «doscientos un mil».
    partes.push(miles === 1 ? "mil" : `${hastaMil(miles, true)} mil`);
  }
  if (resto > 0) partes.push(hastaMil(resto, true));

  return partes.join(" ");
}

/**
 * La cantidad completa, como va en un escrito.
 *
 * @example cantidadEnLetra(35816.55)
 *   → "treinta y cinco mil ochocientos dieciséis pesos 55/100 M.N."
 */
export function cantidadEnLetra(monto: number): string {
  const redondeado = Math.round(monto * 100) / 100;
  const entero = Math.floor(redondeado);
  const centavos = Math.round((redondeado - entero) * 100);

  const letra = enteroEnLetra(entero);
  const sustantivo = entero === 1 ? "peso" : "pesos";

  // «un millón DE pesos», pero «dos millones trescientos mil pesos»: el «de»
  // solo aparece cuando millón o millones es la última palabra.
  const de = /\bmill(ón|ones)$/.test(letra) ? "de " : "";

  return `${letra} ${de}${sustantivo} ${String(centavos).padStart(2, "0")}/100 M.N.`;
}

/** Solo la cifra, con su símbolo. */
export function cifra(monto: number): string {
  return monto.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  });
}

/** Cifra y letra juntas, que es como se asienta en el escrito. */
export function montoCompleto(monto: number): string {
  return `${cifra(monto)} (${cantidadEnLetra(monto)})`;
}
