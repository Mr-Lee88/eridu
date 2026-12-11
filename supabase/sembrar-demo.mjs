/**
 * Siembra el caso de demostración: sube el oficio de ejemplo, lo transcribe,
 * extrae los campos y los deja PROPUESTOS, igual que haría la aplicación.
 *
 * Datos ficticios. Ni el municipio, ni la empresa, ni el funcionario existen.
 *
 * Uso: node supabase/sembrar-demo.mjs
 */

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs
    .readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const { data: sesion, error: errAcceso } = await supabase.auth.signInWithPassword({
  email: "socio@eridu.mx",
  password: "EriduDemo2026",
});
if (errAcceso) throw new Error("No se pudo entrar: " + errAcceso.message);
const perfilId = sesion.user.id;

const MODELO = "meta/muse-ember-1.1:free";
async function llamar(messages, max_tokens) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.OPENROUTER_API_KEY,
      "Content-Type": "application/json",
      "X-Title": "ERIDU",
    },
    body: JSON.stringify({
      model: MODELO,
      messages,
      temperature: 0,
      max_tokens,
      provider: { data_collection: "deny" },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j).slice(0, 200));
  return j.choices?.[0]?.message?.content ?? "";
}

const RUTA_IMG = new URL("../public/ejemplos/oficio-acto-reclamado.jpg", import.meta.url);
const bytes = fs.readFileSync(RUTA_IMG);
const b64 = bytes.toString("base64");

const TRANSCRIBIR = `Eres un transcriptor forense. Copias caracteres, no interpretas lenguaje.
PROHIBIDO ABSOLUTAMENTE corregir ortografía, acentos, concordancia o erratas.
Si el documento dice una palabra mal escrita, la copias MAL ESCRITA.
Ejemplos de lo que NO debes hacer:
  el documento dice "DESTRUBLE"  -> escribes "DESTRUBLE", NUNCA "DESTRUIBLE"
  el documento dice "resivido"   -> escribes "resivido",  NUNCA "recibido"
Si dudas entre lo que ves y lo que "debería decir", SIEMPRE gana lo que ves.
Transcribe TODO el texto visible en orden de lectura, incluidos encabezados, números de oficio,
montos, fechas y razones de notificación.
Lo ilegible: [ilegible]. Sellos y firmas entre corchetes.
Responde únicamente con la transcripción, sin comentarios.`;

console.log("1/4 transcribiendo…");
const texto = (
  await llamar(
    [
      {
        role: "user",
        content: [
          { type: "text", text: TRANSCRIBIR },
          { type: "image_url", image_url: { url: "data:image/jpeg;base64," + b64 } },
        ],
      },
    ],
    16000,
  )
).trim();
console.log(`    ${texto.length} caracteres`);

const CAMPOS = {
  quejoso: "la persona fisica o moral a quien se dirige el acto",
  domicilio_quejoso: "el domicilio del destinatario, tal como aparece",
  autoridad_ordenadora: "la autoridad que emite y firma el acto, denominacion completa",
  autoridad_ejecutora: "la autoridad encargada de ejecutar el acto, si se menciona",
  acto_reclamado: "que ordena o resuelve el documento, en una frase",
  numero_oficio: "el numero del oficio o resolucion",
  expediente_administrativo: "el expediente administrativo de origen",
  fecha_acto: "fecha del documento, forma AAAA-MM-DD",
  fecha_notificacion: "fecha en que se notifico, forma AAAA-MM-DD",
  preceptos_invocados: "articulos y ordenamientos que la autoridad cita como fundamento",
  monto_sancion: "la cantidad en pesos de la multa, solo cifras",
  plazo_concedido: "cuantos dias da la autoridad y para que",
};
const EXTRAER = `Eres un auxiliar de un despacho que va a PRESENTAR una demanda de amparo indirecto.
El texto es el ACTO RECLAMADO. Extrae lo necesario para construir la demanda.
REGLAS: si el dato NO aparece, null; no lo infieras ni completes por contexto.
Por cada dato da "evidencia": CITA LITERAL del texto, copiada tal cual, max 120 caracteres.
Si no hay cita literal, el valor es null. No corrijas erratas.
Fechas en letra conviertelas a AAAA-MM-DD, pero la evidencia es la cita en letra.
Responde SOLO JSON: {"campo":{"valor":"...","evidencia":"..."}}
Campos:
${Object.entries(CAMPOS).map(([k, v]) => `- ${k}: ${v}`).join("\n")}`;

console.log("2/4 extrayendo campos…");
let crudo = (
  await llamar([{ role: "system", content: EXTRAER }, { role: "user", content: "TEXTO DEL DOCUMENTO:\n\n" + texto }], 14000)
).trim();
crudo = crudo.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
const campos = JSON.parse(crudo);

// La banda la asigna ESTE código, no el modelo.
const norm = (s) =>
  (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const PATRON = { fecha_acto: /^\d{4}-\d{2}-\d{2}$/, fecha_notificacion: /^\d{4}-\d{2}-\d{2}$/ };

console.log("3/4 subiendo el archivo…");
const ruta = `ocr/${new Date().toISOString().slice(0, 10)}/demo-oficio-acto-reclamado.jpg`;
await supabase.storage.from("documentos").remove([ruta]).catch(() => {});
const { error: errSubida } = await supabase.storage
  .from("documentos")
  .upload(ruta, bytes, { contentType: "image/jpeg", upsert: true });
if (errSubida) throw new Error("subida: " + errSubida.message);

console.log("4/4 registrando documento y datos…");
const { data: doc, error: errDoc } = await supabase
  .from("documento")
  .insert({
    ruta,
    nombre_original: "oficio-DMT-STP-0455-2026.jpg",
    mime: "image/jpeg",
    tamano: bytes.length,
    tipo_documental: "oficio",
    texto_ocr: texto,
    modelo_ocr: MODELO,
    ocr_en: new Date().toISOString(),
    subido_por: perfilId,
  })
  .select("id")
  .single();
if (errDoc) throw new Error("documento: " + errDoc.message);

const filas = Object.keys(CAMPOS).map((k) => {
  const valor = campos[k]?.valor?.trim() || null;
  const evidencia = campos[k]?.evidencia?.trim() || null;
  const citaReal = Boolean(evidencia) && norm(texto).includes(norm(evidencia));
  const ok = PATRON[k] ? PATRON[k].test(valor || "") : true;
  const banda = !valor ? "POSIBLE" : citaReal && ok ? "VERIFICADO" : citaReal ? "PROBABLE" : "POSIBLE";
  return { documento_id: doc.id, campo: k, valor, evidencia, banda, estado: "PROPUESTO", modelo: MODELO };
});
const { error: errDatos } = await supabase.from("dato_extraido").insert(filas);
if (errDatos) throw new Error("datos: " + errDatos.message);

const cuenta = filas.reduce((a, f) => ((a[f.banda] = (a[f.banda] || 0) + 1), a), {});
console.log(`\nListo. Documento ${doc.id}`);
console.log(`  bandas: ${JSON.stringify(cuenta)}`);
console.log(`  revisar en: /ocr/${doc.id}`);
console.log(`  demanda en: /amparo/${doc.id}`);
