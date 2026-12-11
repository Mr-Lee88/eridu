/**
 * Siembra el acervo de criterios de ERIDU desde el acervo local del MCP.
 *
 * El texto de las tesis no pasa por ningún lado más que de SQLite a Supabase:
 * se lee y se sube por la API, en lotes.
 *
 * Uso:  node supabase/sembrar-criterios.mjs
 */

import { DatabaseSync } from "node:sqlite";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const ACERVO =
  process.env.ACERVO_SQLITE ??
  "../Janus-Vault/02-Proyectos/mcp-scjn/datos/acervo-scjn.db";

// Las variables viven en .env.local; este script no usa Next, así que se leen a mano.
const entorno = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const supabase = createClient(
  entorno.NEXT_PUBLIC_SUPABASE_URL,
  entorno.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

const { error: errorAcceso } = await supabase.auth.signInWithPassword({
  email: process.env.ERIDU_CORREO ?? "socio@eridu.mx",
  password: process.env.ERIDU_CLAVE ?? "EriduDemo2026",
});
if (errorAcceso) {
  console.error("No se pudo entrar:", errorAcceso.message);
  process.exit(1);
}

const db = new DatabaseSync(ACERVO, { readOnly: true });
const filas = db
  .prepare(
    `select fuente, registro_digital, rubro, texto, clave, tipo, epoca,
            instancia, organo, materia, anio, mes, localizacion, precedentes,
            nota_publicacion, huella_digital, origen_archivo
     from registro order by registro_digital`,
  )
  .all();
db.close();

console.log(`Leídos ${filas.length} criterios del acervo local.`);

const LOTE = 15;
let subidos = 0;

for (let i = 0; i < filas.length; i += LOTE) {
  const lote = filas.slice(i, i + LOTE);
  const { error } = await supabase
    .from("criterio")
    .upsert(lote, { onConflict: "registro_digital" });

  if (error) {
    console.error(`Falló el lote ${i / LOTE + 1}:`, error.message);
    process.exit(1);
  }
  subidos += lote.length;
  process.stdout.write(`  ${subidos}/${filas.length}\r`);
}

const { count } = await supabase
  .from("criterio")
  .select("*", { count: "exact", head: true });

console.log(`\nListo. ${subidos} enviados; el acervo tiene ${count} criterios.`);
