"use client";

import { useActionState } from "react";
import { entrar, type EstadoAcceso } from "@/app/auth/acciones";

const INICIAL: EstadoAcceso = {};

const campo =
  "h-11 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-xs uppercase tracking-wider text-tenue mb-1.5";

export function Formulario() {
  const [estado, enviar, enviando] = useActionState(entrar, INICIAL);

  return (
    <form action={enviar} className="mt-8 space-y-5">
      <div>
        <label htmlFor="correo" className={etiqueta}>
          Correo
        </label>
        <input
          id="correo"
          name="correo"
          type="email"
          autoComplete="username"
          required
          className={campo}
          placeholder="abogado@despacho.mx"
        />
      </div>

      <div>
        <label htmlFor="contrasena" className={etiqueta}>
          Contraseña
        </label>
        <input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="current-password"
          required
          className={campo}
        />
      </div>

      {estado.error && (
        <p role="alert" className="text-sm text-rojo">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 w-full rounded-sm bg-abeto text-sm font-medium text-white
                   transition-colors hover:bg-abeto-claro disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
