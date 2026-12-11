import "server-only";

import zlib from "node:zlib";

/**
 * Lector de descargas del Repositorio Institucional de la SCJN.
 *
 * El sitio entrega un ZIP con `Tesis\Datos_Tesis.csv` y un `AcuseFirmado.pdf`
 * que lleva el SHA-256 del conjunto. Aquí se abre el ZIP, se lee el CSV y se
 * traducen sus encabezados en español a las columnas de la tabla `criterio`.
 *
 * POR QUÉ SE IMPORTA Y NO SE CONSULTA EN VIVO: todos los hosts de la SCJN están
 * detrás de un WAF que rechaza a cualquier cliente que no sea un navegador
 * —devuelve 302 a un reto de JavaScript incluso identificándose honestamente—.
 * Ese control no se rodea. El abogado baja el ZIP por el camino oficial y ERIDU
 * lo indexa, que además sale mejor: sin internet y sin tope de resultados.
 */

export type CriterioImportado = {
  registro_digital: string;
  fuente: string;
  rubro: string | null;
  texto: string | null;
  clave: string | null;
  tipo: string | null;
  epoca: string | null;
  instancia: string | null;
  organo: string | null;
  materia: string | null;
  anio: number | null;
  mes: string | null;
  localizacion: string | null;
  precedentes: string | null;
  nota_publicacion: string | null;
  huella_digital: string | null;
  origen_archivo: string;
};

/** Quita acentos y signos para comparar encabezados. */
function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Encabezados reales del CSV del repositorio, verificados contra una descarga. */
const EQUIVALENCIAS = new Map(
  Object.entries({
    registrodigital: "registro_digital",
    idtesis: "registro_digital",
    rubrotitulosubtitulo: "rubro",
    rubro: "rubro",
    texto: "texto",
    numerodeidentificacion: "clave",
    tesis: "clave",
    tipodetesis: "tipo",
    tipotesis: "tipo",
    epoca: "epoca",
    instancia: "instancia",
    organo: "organo",
    organojuris: "organo",
    materia: "materia",
    materias: "materia",
    ano: "anio",
    anio: "anio",
    mes: "mes",
    localizacion: "localizacion",
    precedentes: "precedentes",
    notadepublicacion: "nota_publicacion",
    notapublica: "nota_publicacion",
    certificadodigital: "huella_digital",
    huelladigital: "huella_digital",
  }),
);

/** CSV tolerante: comillas, saltos de línea dentro de celda, `;` o `,`. */
export function leerCsv(texto: string): Record<string, string>[] {
  const limpio = texto.replace(/^﻿/, "");
  const corte = limpio.indexOf("\n");
  const cabecera = corte > 0 ? limpio.slice(0, corte) : limpio;
  const sep =
    (cabecera.match(/;/g) || []).length > (cabecera.match(/,/g) || []).length ? ";" : ",";

  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let enComillas = false;

  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (enComillas) {
      if (c === '"') {
        if (limpio[i + 1] === '"') {
          celda += '"';
          i++;
        } else enComillas = false;
      } else celda += c;
      continue;
    }
    if (c === '"') { enComillas = true; continue; }
    if (c === sep) { fila.push(celda); celda = ""; continue; }
    if (c === "\n") { fila.push(celda); filas.push(fila); fila = []; celda = ""; continue; }
    if (c === "\r") continue;
    celda += c;
  }
  if (celda !== "" || fila.length) { fila.push(celda); filas.push(fila); }
  if (!filas.length) return [];

  const llaves = filas[0].map((h) => h.trim());
  return filas
    .slice(1)
    .filter((f) => f.some((v) => String(v).trim() !== ""))
    .map((f) => Object.fromEntries(llaves.map((k, i) => [k, f[i] ?? ""])));
}

/**
 * Extrae los archivos de un ZIP. Soporta guardado (método 0) y deflate (8),
 * que es lo que produce cualquier herramienta normal. Se lee el directorio
 * central, que es el único sitio donde los tamaños son fiables.
 */
export function leerZip(buffer: Buffer): { nombre: string; contenido: Buffer }[] {
  const FIN = 0x06054b50;
  const ENTRADA = 0x02014b50;

  let posFin = -1;
  for (let i = buffer.length - 22; i >= 0 && i > buffer.length - 66000; i--) {
    if (buffer.readUInt32LE(i) === FIN) { posFin = i; break; }
  }
  if (posFin < 0) throw new Error("No parece un ZIP válido: falta el directorio central.");

  const total = buffer.readUInt16LE(posFin + 10);
  let pos = buffer.readUInt32LE(posFin + 16);
  const archivos: { nombre: string; contenido: Buffer }[] = [];

  for (let n = 0; n < total; n++) {
    if (buffer.readUInt32LE(pos) !== ENTRADA) break;
    const metodo = buffer.readUInt16LE(pos + 10);
    const tamComprimido = buffer.readUInt32LE(pos + 20);
    const largoNombre = buffer.readUInt16LE(pos + 28);
    const largoExtra = buffer.readUInt16LE(pos + 30);
    const largoComentario = buffer.readUInt16LE(pos + 32);
    const desplazamiento = buffer.readUInt32LE(pos + 42);
    const nombre = buffer.subarray(pos + 46, pos + 46 + largoNombre).toString("utf8");
    pos += 46 + largoNombre + largoExtra + largoComentario;

    if (nombre.endsWith("/")) continue;

    const largoNombreLocal = buffer.readUInt16LE(desplazamiento + 26);
    const largoExtraLocal = buffer.readUInt16LE(desplazamiento + 28);
    const inicio = desplazamiento + 30 + largoNombreLocal + largoExtraLocal;
    const crudo = buffer.subarray(inicio, inicio + tamComprimido);

    if (metodo === 0) archivos.push({ nombre, contenido: crudo });
    else if (metodo === 8) archivos.push({ nombre, contenido: zlib.inflateRawSync(crudo) });
    // Otros métodos se ignoran en silencio: no se inventa contenido.
  }
  return archivos;
}

function aTexto(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

/** Deduce la fuente por el nombre del archivo dentro del ZIP. */
function adivinarFuente(nombre: string): string {
  const n = normalizar(nombre);
  for (const f of ["tesis", "ejecutoria", "votos", "acuerdos", "engroses", "vtaquigraficas"]) {
    if (n.includes(f)) return f;
  }
  if (n.includes("sentencia") || n.includes("engrose")) return "engroses";
  if (n.includes("precedente")) return "ejecutoria";
  return "tesis";
}

export type ResultadoLectura = {
  criterios: CriterioImportado[];
  archivoDatos: string | null;
  acuse: string | null;
  avisos: string[];
};

/** Abre la descarga y devuelve los criterios listos para guardar. */
export function leerDescarga(buffer: Buffer, nombreArchivo: string): ResultadoLectura {
  const avisos: string[] = [];
  let piezas: { nombre: string; texto: string }[] = [];
  let acuse: string | null = null;

  if (/\.zip$/i.test(nombreArchivo)) {
    const dentro = leerZip(buffer);
    for (const a of dentro) {
      if (/\.csv$/i.test(a.nombre)) {
        piezas.push({ nombre: a.nombre, texto: a.contenido.toString("utf8") });
      } else if (/acuse.*\.pdf$/i.test(a.nombre)) {
        acuse = a.nombre;
      }
    }
    if (!piezas.length) throw new Error("El ZIP no trae ningún CSV de datos.");
  } else {
    piezas = [{ nombre: nombreArchivo, texto: buffer.toString("utf8") }];
  }

  const criterios: CriterioImportado[] = [];
  let archivoDatos: string | null = null;

  for (const pieza of piezas) {
    const filas = leerCsv(pieza.texto);
    if (!filas.length) {
      avisos.push(`${pieza.nombre}: sin filas.`);
      continue;
    }
    archivoDatos = pieza.nombre;
    const fuente = adivinarFuente(pieza.nombre);
    let sinRegistro = 0;

    for (const cruda of filas) {
      const r: Record<string, string | number | null> = {};
      for (const [llave, valor] of Object.entries(cruda)) {
        const campo = EQUIVALENCIAS.get(normalizar(llave));
        if (campo && (r[campo] === undefined || r[campo] === null)) {
          r[campo] = campo === "anio" ? parseInt(aTexto(valor) ?? "", 10) || null : aTexto(valor);
        }
      }
      // Sin registro digital no entra: sin identificador no se puede citar.
      if (!r.registro_digital) { sinRegistro++; continue; }

      criterios.push({
        registro_digital: String(r.registro_digital),
        fuente,
        rubro: (r.rubro as string) ?? null,
        texto: (r.texto as string) ?? null,
        clave: (r.clave as string) ?? null,
        tipo: (r.tipo as string) ?? null,
        epoca: (r.epoca as string) ?? null,
        instancia: (r.instancia as string) ?? null,
        organo: (r.organo as string) ?? null,
        materia: (r.materia as string) ?? null,
        anio: (r.anio as number) ?? null,
        mes: (r.mes as string) ?? null,
        localizacion: (r.localizacion as string) ?? null,
        precedentes: (r.precedentes as string) ?? null,
        nota_publicacion: (r.nota_publicacion as string) ?? null,
        huella_digital: (r.huella_digital as string) ?? null,
        origen_archivo: `${nombreArchivo}!${pieza.nombre}`,
      });
    }

    if (sinRegistro) {
      avisos.push(
        `${sinRegistro} fila(s) sin registro digital quedaron fuera: sin identificador no se puede citar.`,
      );
    }
  }

  return { criterios, archivoDatos, acuse, avisos };
}
