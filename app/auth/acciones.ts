"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { crearClienteDeAcceso } from "@/lib/supabase/server";

/**
 * Entrar y salir. Las dos son Server Actions, es decir POST.
 *
 * Salir NUNCA puede ser un enlace. Un `<Link>` a una ruta que cierra sesión se
 * ejecuta solo: Next precarga los enlaces visibles en producción, y con eso
 * basta para que el usuario quede fuera sin haber tocado nada. Un GET no muta.
 */

export type EstadoAcceso = { error?: string };

const esquema = z.object({
  correo: z.string().trim().toLowerCase().email("Ese correo no parece válido"),
  contrasena: z.string().min(6, "La contraseña va de seis caracteres para arriba"),
});

export async function entrar(_previo: EstadoAcceso, datos: FormData): Promise<EstadoAcceso> {
  const r = esquema.safeParse({
    correo: datos.get("correo"),
    contrasena: datos.get("contrasena"),
  });
  if (!r.success) return { error: r.error.issues[0].message };

  const supabase = await crearClienteDeAcceso();
  const { error } = await supabase.auth.signInWithPassword({
    email: r.data.correo,
    password: r.data.contrasena,
  });

  // No se distingue "no existe" de "contraseña mal": decirlo revelaría qué
  // correos están dados de alta.
  if (error) return { error: "Correo o contraseña incorrectos" };

  redirect("/");
}

/**
 * Acceso de un clic para el concurso.
 *
 * El jurado no debería teclear una contraseña para ver un demo. Esto NO abre
 * un agujero: por debajo se usa el mismo `signInWithPassword` y la misma
 * sesión, así que la RLS sigue mandando igual. Solo se expone la lista blanca
 * de abajo, que son cuentas de demostración con datos inventados.
 *
 * La cuenta de administrador NO está aquí a propósito: esa sí lleva contraseña.
 */
const DEMOSTRACION: Record<string, { correo: string; clave: string }> = {
  jurado: { correo: "jurado@eridu.mx", clave: "EriduDemo2026" },
  cliente: { correo: "cliente@eridu.mx", clave: "EriduDemo2026" },
};

export async function entrarComoDemostracion(datos: FormData) {
  const quien = String(datos.get("quien") ?? "");
  const cuenta = DEMOSTRACION[quien];
  if (!cuenta) redirect("/ingresar?error=demo");

  const supabase = await crearClienteDeAcceso();
  const { error } = await supabase.auth.signInWithPassword({
    email: cuenta.correo,
    password: cuenta.clave,
  });
  // Antes esto devolvía en silencio y el botón parecía no hacer nada, que es
  // la peor forma de fallar: el usuario no sabe si pulsó mal o si está roto.
  if (error) redirect("/ingresar?error=demo");

  redirect("/");
}

export async function salir() {
  const supabase = await crearClienteDeAcceso();
  await supabase.auth.signOut();
  redirect("/ingresar");
}
