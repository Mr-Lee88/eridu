/**
 * Carga los patrones observados en demandas de amparo reales.
 *
 * El archivo de origen trae estadísticas agregadas y anonimizadas de 99
 * demandas: sin nombres de quejosos, representantes, abogados, autorizados ni
 * terceros. Aquí no entra ningún dato de persona.
 *
 * Uso: node supabase/sembrar-patrones.mjs <ruta-al-json>
 */

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const RUTA =
  process.argv[2] ??
  "C:/Users/BlackOpps-PC/Downloads/aprendizajes_demandas_ja_2026.json";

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
const { error: errAcceso } = await supabase.auth.signInWithPassword({
  email: "socio@eridu.mx",
  password: "EriduDemo2026",
});
if (errAcceso) throw new Error("No se pudo entrar: " + errAcceso.message);

const d = JSON.parse(fs.readFileSync(RUTA, "utf8"));

const comun = (x, clave, nombre, global = false) => ({
  clave,
  nombre,
  es_global: global,
  demandas: x.demandas ?? 0,
  piden_suspension: x.piden_suspension ?? null,
  suspension_de_plano: x.suspension_de_plano ?? null,
  incompetencia_previa: x.incompetencia_previa ?? null,
  juicio_en_linea: x.juicio_en_linea ?? null,
  protesta_decir_verdad: x.protesta_decir_verdad ?? null,
  citan_jurisprudencia: x.citan_jurisprudencia ?? null,
  actos_omisivos: x.actos_omisivos ?? null,
  impugnan_norma_general: x.impugnan_norma_general ?? null,
  actos_tipicos: x.actos_reclamados_tipicos ?? [],
  preceptos: x.preceptos_mas_invocados ?? [],
  temas_conceptos: x.temas_conceptos_de_violacion ?? [],
  suspension_detalle: x.suspension ?? null,
  estructura: x.estructura_frecuente ?? null,
  pruebas: x.pruebas_frecuentes ?? null,
  jurisprudencia_citada: x.jurisprudencia_citada_por_promoventes ?? [],
});

const filas = [
  comun(d.global, "GLOBAL", `Las ${d.global.demandas} demandas en conjunto`, true),
  ...d.categorias.map((c) => comun(c, c.clave, c.nombre)),
];

const { error: e1 } = await supabase.from("patron_demanda").upsert(filas, { onConflict: "clave" });
if (e1) throw new Error("patrones: " + e1.message);
console.log(`${filas.length} patrones cargados (1 global + ${d.categorias.length} categorías).`);

// Las advertencias no son decorado: sin ellas el dato engaña.
await supabase.from("aviso_patron").delete().neq("tipo", "");
const avisos = [
  ...(d.meta.advertencias ?? []).map((t, i) => ({
    tipo: "advertencia",
    orden: i,
    texto: t,
    etiqueta: null,
  })),
  ...(d.lecciones_para_el_generador?.items ?? []).map((t, i) => ({
    tipo: "leccion",
    orden: i,
    texto: t,
    etiqueta: d.lecciones_para_el_generador.etiqueta ?? null,
  })),
];
const { error: e2 } = await supabase.from("aviso_patron").insert(avisos);
if (e2) throw new Error("avisos: " + e2.message);

console.log(
  `${avisos.filter((a) => a.tipo === "advertencia").length} advertencias y ` +
    `${avisos.filter((a) => a.tipo === "leccion").length} lecciones cargadas.`,
);

// El asunto de la demostración es administrativo: queda clasificado.
await supabase.from("asunto").update({ patron_clave: "administrativo" }).eq("clave", "ER-2026-014");
console.log("Asunto ER-2026-014 clasificado como «administrativo».");
