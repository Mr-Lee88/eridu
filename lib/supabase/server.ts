import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Dos clientes, a propósito.
 *
 * El de lectura NO escribe cookies. Un Server Component que escribe cookies
 * acaba renovando el token desde cualquier parte, y cuando dos peticiones en
 * paralelo lo hacen a la vez, una pisa a la otra y tira la sesión. Leer una
 * sesión no puede destruirla.
 *
 * El de acceso sí escribe, y solo lo usan entrar y salir, que son los dos
 * únicos momentos en que la sesión debe cambiar.
 */

const URL = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const LLAVE = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Para páginas y consultas. Solo lee. */
export async function crearClienteServidor() {
  const almacen = await cookies();
  return createServerClient(URL(), LLAVE(), {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: () => {
        /* deliberadamente vacío: ver el comentario de arriba */
      },
    },
  });
}

/** Solo para entrar y salir. Escribe las cookies de sesión. */
export async function crearClienteDeAcceso() {
  const almacen = await cookies();
  return createServerClient(URL(), LLAVE(), {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        for (const { name, value, options } of lista) {
          almacen.set(name, value, options);
        }
      },
    },
  });
}
