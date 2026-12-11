"use client";

import { useActionState, useState } from "react";
import { Pencil, Check, Archive } from "lucide-react";
import { actualizarCliente, archivarCliente, type EstadoCliente } from "../acciones";

const INICIAL: EstadoCliente = {};

const campo =
  "h-9 w-full rounded-sm border border-borde bg-white px-2.5 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Editar({
  cliente,
}: {
  cliente: { id: string; nombre: string; tipo: string; rfc: string; correo: string; telefono: string };
}) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar, enviando] = useActionState(actualizarCliente, INICIAL);

  if (!abierto) {
    return (
      <button
        onClick={() => setAbierto(true)}
        className="inline-flex items-center gap-1.5 text-sm text-abeto-claro
                   hover:underline underline-offset-2"
      >
        <Pencil className="size-4" />
        Corregir los datos
      </button>
    );
  }

  return (
    <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
      <h2 className="text-sm font-medium text-tinta">Corregir los datos</h2>

      <form action={enviar} className="mt-3 space-y-3">
        <input type="hidden" name="id" value={cliente.id} />
        <div>
          <label htmlFor="nom" className={etiqueta}>Nombre o razón social</label>
          <input id="nom" name="nombre" required defaultValue={cliente.nombre} className={campo} />
        </div>
        <div>
          <label htmlFor="tip" className={etiqueta}>Tipo</label>
          <select id="tip" name="tipo" defaultValue={cliente.tipo} className={campo}>
            <option value="fisica">Persona física</option>
            <option value="moral">Persona moral</option>
          </select>
        </div>
        <div>
          <label htmlFor="rfc" className={etiqueta}>RFC</label>
          <input id="rfc" name="rfc" defaultValue={cliente.rfc} className={campo} />
        </div>
        <div>
          <label htmlFor="cor" className={etiqueta}>Correo</label>
          <input id="cor" name="correo" type="email" defaultValue={cliente.correo} className={campo} />
        </div>
        <div>
          <label htmlFor="tel" className={etiqueta}>Teléfono</label>
          <input id="tel" name="telefono" defaultValue={cliente.telefono} className={campo} />
        </div>

        {estado.error && <p role="alert" className="text-sm text-rojo">{estado.error}</p>}
        {estado.ok && (
          <p className="flex items-center gap-1.5 text-sm text-verde">
            <Check className="size-4" />{estado.ok}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" disabled={enviando}
                  className="h-9 px-4 rounded-sm bg-abeto text-sm text-white hover:bg-abeto-claro disabled:opacity-60">
            {enviando ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" onClick={() => setAbierto(false)}
                  className="h-9 px-3 rounded-sm border border-borde text-sm text-tenue hover:text-tinta">
            Cerrar
          </button>
        </div>
      </form>

      <form action={archivarCliente} className="mt-4 pt-3 border-t border-borde">
        <input type="hidden" name="id" value={cliente.id} />
        <button className="inline-flex items-center gap-1.5 text-xs text-tenue hover:text-rojo">
          <Archive className="size-3.5" />
          Archivar este cliente
        </button>
        <p className="mt-1 text-[11px] text-tenue">
          Nada se borra: deja de verse, pero sus asuntos y documentos siguen existiendo.
        </p>
      </form>
    </section>
  );
}
