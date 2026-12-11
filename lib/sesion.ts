import "server-only";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { tokenDeSesion, sujetoVigente } from "@/lib/token-sesion";

export type Rol = "socio" | "abogado" | "pasante" | "cliente";

export interface Perfil {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
}

/**
 * El id del usuario, leído de la cookie.
 *
 * No se llama a `auth.getUser()` aquí. Esa llamada sale a la red en cada página
 * y puede renovar el token por su cuenta; con varias peticiones en paralelo eso
 * termina en sesiones caídas. El token ya viene firmado: leerlo basta para saber
 * quién es, y la RLS de la base es la que de verdad autoriza cada consulta.
 */
async function sujetoDeLaCookie(): Promise<string | null> {
  const { cookies } = await import("next/headers");
  const almacen = await cookies();
  return sujetoVigente(tokenDeSesion(almacen.getAll()));
}

/** El perfil de quien entró, o null. No redirige. */
export async function perfilDeLaPeticion(): Promise<Perfil | null> {
  const id = await sujetoDeLaCookie();
  if (!id) return null;

  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("perfil")
    .select("id, nombre, correo, rol, activo")
    .eq("id", id)
    .maybeSingle();

  if (!data || !data.activo) return null;
  return data as Perfil;
}

/** El perfil, o fuera. Para páginas que exigen sesión. */
export async function requerirSesion(): Promise<Perfil> {
  const perfil = await perfilDeLaPeticion();
  if (!perfil) redirect("/ingresar?error=inactivo");
  return perfil;
}

/**
 * Solo gente del despacho.
 *
 * El cliente no necesita un portal aparte: entra a Expedientes y la RLS le
 * devuelve únicamente los suyos. Una pantalla menos que mantener y la misma
 * garantía, porque quien filtra es la base y no la interfaz.
 */
export async function requerirDespacho(): Promise<Perfil> {
  const perfil = await requerirSesion();
  if (perfil.rol === "cliente") redirect("/expedientes");
  return perfil;
}

export function esDelDespacho(perfil: Perfil): boolean {
  return perfil.rol !== "cliente";
}
