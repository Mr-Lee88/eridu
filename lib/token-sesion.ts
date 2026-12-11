/**
 * Qué cuenta como sesión. Una sola definición, para todo el sistema.
 *
 * Este archivo lo importan el proxy (que corre en el borde) y las páginas (que
 * corren en Node). Por eso no usa `next/headers`, ni `server-only`, ni `Buffer`:
 * solo `atob`, que existe en los dos lados.
 *
 * El motivo de que exista es una lección cara: cuando dos capas deciden por su
 * cuenta si hay sesión, tarde o temprano discrepan, y el usuario queda rebotando
 * entre el formulario y el panel sin poder entrar. La regla es que nadie más
 * interpreta la cookie.
 */

export type Galleta = { name: string; value: string };

/**
 * Arma el token de acceso a partir de las cookies de Supabase.
 *
 * Supabase parte la cookie en trozos `.0`, `.1`… cuando no cabe. Hay que
 * ordenarlos por nombre y pegarlos antes de leer nada.
 */
export function tokenDeSesion(galletas: Galleta[]): string | null {
  const trozos = galletas
    .filter(
      (c) =>
        c.name.startsWith("sb-") &&
        c.name.includes("auth-token") &&
        // La cookie de PKCE empieza igual y NO es parte del token. Si se cuela,
        // el JSON pegado sale corrupto y la sesión parece no existir.
        !c.name.includes("code-verifier") &&
        c.value,
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  if (trozos.length === 0) return null;

  let crudo = trozos.map((c) => c.value).join("");
  if (crudo.startsWith("base64-")) {
    try {
      crudo = atob(crudo.slice("base64-".length));
    } catch {
      return null;
    }
  }

  try {
    return (JSON.parse(crudo) as { access_token?: string }).access_token ?? null;
  } catch {
    return null;
  }
}

/** El `sub` del token si sigue vigente; null si caducó o no se puede leer. */
export function sujetoVigente(token: string | null): string | null {
  if (!token) return null;
  try {
    const carga = token.split(".")[1];
    if (!carga) return null;
    const normal = carga.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(normal + "=".repeat((4 - (normal.length % 4)) % 4));
    const { sub, exp } = JSON.parse(json) as { sub?: string; exp?: number };
    if (!sub) return null;
    if (exp && exp * 1000 < Date.now()) return null;
    return sub;
  } catch {
    return null;
  }
}

/**
 * ¿Estas cookies sirven para entrar?
 *
 * Una cookie muerta cuenta como no tener cookie. No se borra desde el servidor
 * a propósito: borrarla fue justo lo que mataba sesiones buenas. Se sobrescribe
 * sola en el siguiente acceso.
 */
export function haySesionUtil(galletas: Galleta[]): boolean {
  return sujetoVigente(tokenDeSesion(galletas)) !== null;
}
