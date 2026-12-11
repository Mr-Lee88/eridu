import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
const env = Object.fromEntries(fs.readFileSync(".env.local","utf8").split("\n")
  .filter(l=>l.trim()&&!l.startsWith("#")).map(l=>{const i=l.indexOf("=");return [l.slice(0,i).trim(), l.slice(i+1).trim()];}));

const entrar = async (correo) => {
  const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const { error } = await sb.auth.signInWithPassword({ email: correo, password: "EriduDemo2026" });
  if (error) throw new Error(correo + ": " + error.message);
  return sb;
};
const socio = await entrar("socio@eridu.mx");
const cliente = await entrar("cliente@eridu.mx");

const ver = async (sb) => ((await sb.from("documento").select("id").is("archivado_en", null)).data ?? []).length;

const { data: doc } = await socio.from("documento").select("id, nombre_original").is("archivado_en", null).limit(1).single();
console.log("documento de prueba:", doc.nombre_original);

await socio.from("documento").update({ visible_cliente: true }).eq("id", doc.id);
console.log("  marcado VISIBLE  -> el cliente ve", await ver(cliente), "| el socio ve", await ver(socio));

await socio.from("documento").update({ visible_cliente: false }).eq("id", doc.id);
const clienteVe = await ver(cliente);
console.log("  marcado INTERNO  -> el cliente ve", clienteVe, "| el socio ve", await ver(socio));

// ¿Y puede el cliente escribir? No debe.
const { error: errEscritura } = await cliente.from("documento").update({ visible_cliente: true }).eq("id", doc.id);
const { data: trasIntento } = await socio.from("documento").select("visible_cliente").eq("id", doc.id).single();

console.log("\n  el cliente intenta hacerselo visible ->",
  trasIntento.visible_cliente ? "LO LOGRO (fuga)" : "no lo logro (correcto)",
  errEscritura ? "" : "(sin error, pero la RLS no afecto ninguna fila)");

await socio.from("documento").update({ visible_cliente: true }).eq("id", doc.id);
console.log("\n", clienteVe === 0 && !trasIntento.visible_cliente
  ? "RLS CORRECTA: el cliente no ve lo interno ni puede cambiarlo."
  : "REVISAR: algo se filtro.");
