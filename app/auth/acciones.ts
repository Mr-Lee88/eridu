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

export async function salir() {
  const supabase = await crearClienteDeAcceso();
  await supabase.auth.signOut();
  redirect("/ingresar");
}
