/**
 * Carga el catalogo de plazos de la Ley de Amparo, cotejado contra el texto
 * vigente (reforma DOF 16-oct-2025) por el Dr. Michu.
 *
 * Las cuatro discrepancias entre fuentes se cargan TAL CUAL. Callarlas seria
 * peor que no tener el dato.
 */
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")
    .filter(l => l.trim() && !l.startsWith("#"))
    .map(l => { const i = l.indexOf("="); return [l.slice(0,i).trim(), l.slice(i+1).trim()]; }));

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const { error } = await supabase.auth.signInWithPassword({ email: "socio@eridu.mx", password: "EriduDemo2026" });
if (error) throw new Error(error.message);

const reglas = JSON.parse(fs.readFileSync(new URL("./plazos-ley-amparo.json", import.meta.url), "utf8"));

// Se extraen los dias del texto cuando se puede: «15 días» -> 15.
function dias(texto) {
  if (!texto) return null;
  const m = texto.match(/(\d+)\s*d[ií]as?/i);
  return m ? Number(m[1]) : null;
}
function unidad(texto) {
  if (!texto) return "sin_plazo";
  const t = texto.toLowerCase();
  if (t.includes("momento a momento")) return "momento_a_momento";
  if (t.includes("natural")) return "naturales";
  if (/\d+\s*d[ií]as?/.test(t)) return "habiles";
  return "sin_plazo";
}

const filas = reglas.map(r => ({
  grupo: r.grupo, orden: r.orden, actuacion: r.actuacion,
  plazo_texto: r.plazo_texto, plazo_dias: dias(r.plazo_texto), unidad: unidad(r.plazo_texto),
  desde: r.desde, fundamento: r.fundamento, nota: r.nota, discrepancia: r.discrepancia,
}));

const { error: e } = await supabase.from("regla_plazo").upsert(filas, { onConflict: "grupo,actuacion" });
if (e) throw new Error(e.message);

const conDias = filas.filter(f => f.plazo_dias).length;
console.log(`${filas.length} reglas cargadas en ${new Set(filas.map(f=>f.grupo)).size} grupos.`);
console.log(`  ${conDias} con plazo en dias computable, ${filas.length-conDias} sin plazo fijo.`);
console.log(`  ${filas.filter(f=>f.discrepancia).length} con discrepancia entre fuentes.`);
