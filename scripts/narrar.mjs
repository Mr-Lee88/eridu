/**
 * Narra las escenas de la presentación con ElevenLabs.
 *
 *   node scripts/narrar.mjs --voces        → lista las voces de la cuenta
 *   node scripts/narrar.mjs --buscar-mx    → busca voces en español de México
 *   node scripts/narrar.mjs                → genera public/narracion/NN.mp3
 *   node scripts/narrar.mjs --solo 7       → regenera solo la escena 7
 *
 * La llave va en .env.local (ignorado por git), NUNCA en el código ni con
 * prefijo NEXT_PUBLIC_: con ese prefijo viajaría al navegador y regalarías
 * tu cuenta a quien abra la página.
 *
 *   ELEVENLABS_API_KEY=...
 *   ELEVENLABS_VOICE_ID=...     (lo da --voces)
 *
 * Se genera una vez y queda en archivos. Durante la grabación no se llama a
 * ninguna API: ni latencia, ni un fallo de red a mitad de la toma, ni pagar
 * de nuevo por cada ensayo.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const RAIZ = process.cwd();
const DESTINO = join(RAIZ, "public", "narracion");
const API = "https://api.elevenlabs.io/v1";

/** Lee .env.local a mano: un script no necesita arrastrar dependencias. */
function entorno() {
  const p = join(RAIZ, ".env.local");
  if (!existsSync(p)) return {};
  const out = {};
  for (const linea of readFileSync(p, "utf8").split("\n")) {
    const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...entorno(), ...process.env };
const LLAVE = env.ELEVENLABS_API_KEY;
const VOZ = env.ELEVENLABS_VOICE_ID;
const MODELO = env.ELEVENLABS_MODELO || "eleven_multilingual_v2";

if (!LLAVE) {
  console.error(`
Falta la llave. Añada esta línea a .env.local (está fuera de git):

  ELEVENLABS_API_KEY=su_llave_aqui

Se obtiene en elevenlabs.io → su perfil → API Keys.
`);
  process.exit(1);
}

const cabeceras = { "xi-api-key": LLAVE };

async function pedir(ruta, opciones = {}) {
  const r = await fetch(API + ruta, {
    ...opciones,
    headers: { ...cabeceras, ...(opciones.headers || {}) },
  });
  if (!r.ok) {
    const cuerpo = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status} en ${ruta}${cuerpo ? `\n${cuerpo.slice(0, 400)}` : ""}`);
  }
  return r;
}

/** `--voces`: enseña lo que hay en la cuenta para elegir. */
async function listarVoces() {
  const { voices } = await (await pedir("/voices")).json();
  console.log(`\n${voices.length} voces en la cuenta:\n`);
  for (const v of voices) {
    const etiquetas = Object.values(v.labels || {}).join(", ");
    console.log(`  ${v.voice_id}  ${v.name.padEnd(22)} ${etiquetas}`);
  }
  console.log(`
Elija una para español —de acento neutro o mexicano, voz serena: esto es un
despacho, no un anuncio— y póngala en .env.local:

  ELEVENLABS_VOICE_ID=<el identificador de la izquierda>
`);
}

/**
 * `--buscar-mx`: busca en la biblioteca pública voces de español mexicano.
 *
 * Importa el acento de origen: el modelo multilingüe habla español con el
 * acento de quien grabó la voz. Una voz inglesa leyendo español suena a
 * doblaje, y en un escrito jurídico eso resta.
 */
async function buscarMexicanas() {
  const filtros = new URLSearchParams({
    page_size: "100", language: "es", use_cases: "narrative_story",
  });
  let voces = [];
  try {
    const r = await pedir(`/shared-voices?${filtros}`);
    voces = (await r.json()).voices || [];
  } catch (e) {
    // Si la biblioteca no responde, al menos se ven las de la cuenta.
    console.error(`No se pudo consultar la biblioteca (${e.message.split("\n")[0]}).`);
    return listarVoces();
  }

  const mx = voces.filter(v => {
    const s = `${v.accent || ""} ${v.locale || ""} ${v.description || ""}`.toLowerCase();
    return /mexic|latin|neutral/.test(s);
  });

  const mostrar = mx.length ? mx : voces;
  console.log(`\n${mostrar.length} voces en español${mx.length ? " de México o latinas" : ""}:\n`);
  for (const v of mostrar.slice(0, 25)) {
    const quien = [v.accent, v.gender, v.age].filter(Boolean).join(", ");
    console.log(`  ${v.voice_id}  ${(v.name || "").padEnd(20)} ${quien}`);
    if (v.preview_url) console.log(`${" ".repeat(24)}escuchar: ${v.preview_url}`);
  }
  console.log(`
Escuche los enlaces y elija. Para una demostración jurídica conviene una voz
adulta, serena y sin entonación de anuncio. Luego, en .env.local:

  ELEVENLABS_VOICE_ID=<el identificador>

Si la voz es de la biblioteca y no de su cuenta, añádala antes desde
elevenlabs.io → Voices → Add to my voices.
`);
}

async function narrar() {
  if (!VOZ) {
    console.error("Falta ELEVENLABS_VOICE_ID. Ejecute: node scripts/narrar.mjs --voces");
    process.exit(1);
  }

  const { escenas } = JSON.parse(
    readFileSync(join(DESTINO, "guion.json"), "utf8"),
  );
  mkdirSync(DESTINO, { recursive: true });

  const soloArg = process.argv.indexOf("--solo");
  const solo = soloArg > -1 ? Number(process.argv[soloArg + 1]) : null;

  let generadas = 0;
  for (const [i, e] of escenas.entries()) {
    if (solo !== null && solo !== i) continue;

    // El <b> es énfasis visual de la banda; al locutor no se le lee la etiqueta.
    const texto = e.texto.replace(/<\/?b>/g, "").replace(/\s+/g, " ").trim();
    const archivo = join(DESTINO, `${String(i).padStart(2, "0")}.mp3`);

    process.stdout.write(`  ${String(i).padStart(2, "0")} ${e.modulo.padEnd(24)}`);

    const r = await pedir(`/text-to-speech/${VOZ}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: texto,
        model_id: MODELO,
        // Estabilidad alta y poco «style»: queremos un lector sobrio que no
        // dramatice. Es un despacho jurídico, no un tráiler.
        voice_settings: { stability: 0.62, similarity_boost: 0.8, style: 0.0, use_speaker_boost: true },
      }),
    });

    const audio = Buffer.from(await r.arrayBuffer());
    writeFileSync(archivo, audio);
    console.log(` ${(audio.length / 1024).toFixed(0).padStart(4)} KB  ${texto.length} caracteres`);
    generadas++;
  }

  console.log(`\n${generadas} pista(s) en public/narracion/`);
  console.log(`Abra http://localhost:3200/presentacion.html — la página mide la duración`);
  console.log(`real de cada pista y ajusta sola los tiempos de cada escena.\n`);
}

try {
  if (process.argv.includes("--buscar-mx")) await buscarMexicanas();
  else if (process.argv.includes("--voces")) await listarVoces();
  else await narrar();
} catch (e) {
  console.error(`\nFalló: ${e.message}\n`);
  process.exit(1);
}
