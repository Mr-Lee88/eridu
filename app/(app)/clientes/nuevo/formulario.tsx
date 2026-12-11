"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { crearCliente, type EstadoCliente } from "../acciones";

const INICIAL: EstadoCliente = {};
const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Formulario() {
  const [estado, enviar, enviando] = useActionState(crearCliente, INICIAL);

  return (
    <form action={enviar} className="mt-6 rounded-sm border border-borde bg-superficie px-5 py-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="nom" className={etiqueta}>Nombre o razón social</label>
          <input id="nom" name="nombre" required className={campo} />
        </div>
        <div>
          <label htmlFor="tip" className={etiqueta}>Tipo</label>
          <select id="tip" name="tipo" defaultValue="fisica" className={campo}>
            <option value="fisica">Persona física</option>
            <option value="moral">Persona moral</option>
          </select>
        </div>
        <div>
          <label htmlFor="rfc" className={etiqueta}>RFC (opcional)</label>
          <input id="rfc" name="rfc" className={campo} />
        </div>
        <div>
          <label htmlFor="cor" className={etiqueta}>Correo (opcional)</label>
          <input id="cor" name="correo" type="email" className={campo} />
        </div>
        <div>
          <label htmlFor="tel" className={etiqueta}>Teléfono (opcional)</label>
          <input id="tel" name="telefono" className={campo} />
        </div>
      </div>

      {estado.error && (
        <p role="alert" className="mt-3 rounded-sm border border-error-borde bg-error-fondo px-4 py-2.5 text-sm text-rojo">
          {estado.error}
        </p>
      )}

      <button type="submit" disabled={enviando}
              className="mt-4 h-10 px-5 rounded-sm bg-abeto text-sm font-medium text-white
                         transition-colors hover:bg-abeto-claro disabled:opacity-60
                         inline-flex items-center gap-2">
        <UserPlus className="size-4" />
        {enviando ? "Dando de alta…" : "Dar de alta"}
      </button>
    </form>
  );
}
