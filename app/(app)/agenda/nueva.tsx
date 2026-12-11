"use client";

import { useActionState, useState } from "react";
import { CalendarPlus, Check } from "lucide-react";
import { crearAnotacion, type EstadoAgendar } from "../plazos/acciones";

const INICIAL: EstadoAgendar = {};

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function NuevaAnotacion({
  asuntos,
}: {
  asuntos: { id: string; clave: string; caratula: string }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar, enviando] = useActionState(crearAnotacion, INICIAL);

  if (!abierto) {
    return (
      <button
        onClick={() => setAbierto(true)}
        className="h-10 px-5 rounded-sm border border-abeto bg-superficie text-sm text-abeto
                   transition-colors hover:bg-abeto-tenue inline-flex items-center gap-2"
      >
        <CalendarPlus className="size-4" />
        Anotar algo en la agenda
      </button>
    );
  }

  return (
    <form action={enviar} className="rounded-sm border border-borde bg-superficie px-5 py-4">
      <h3 className="serif text-xl text-tinta">Nueva anotación</h3>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="titulo" className={etiqueta}>De qué se trata</label>
          <input id="titulo" name="titulo" required className={campo}
                 placeholder="Audiencia constitucional · Entregar pruebas · Llamar al cliente" />
        </div>
        <div>
          <label htmlFor="fecha" className={etiqueta}>Fecha</label>
          <input id="fecha" name="fecha" type="date" required className={campo} />
        </div>
        <div>
          <label htmlFor="hora" className={etiqueta}>Hora (opcional)</label>
          <input id="hora" name="hora" type="time" className={campo} />
        </div>
        <div>
          <label htmlFor="tipo" className={etiqueta}>Tipo</label>
          <select id="tipo" name="tipo" defaultValue="nota" className={campo}>
            <option value="nota">Nota</option>
            <option value="audiencia">Audiencia</option>
            <option value="cita">Cita con cliente</option>
            <option value="recordatorio">Recordatorio</option>
          </select>
        </div>
        <div>
          <label htmlFor="avisar" className={etiqueta}>Avisar con</label>
          <select id="avisar" name="avisar_dias" defaultValue="3" className={campo}>
            <option value="0">El mismo día</option>
            <option value="1">1 día antes</option>
            <option value="3">3 días antes</option>
            <option value="5">5 días antes</option>
            <option value="10">10 días antes</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="asunto" className={etiqueta}>Expediente (opcional)</label>
          <select id="asunto" name="asunto_id" className={campo}>
            <option value="">Sin expediente</option>
            {asuntos.map((a) => (
              <option key={a.id} value={a.id}>{a.clave} — {a.caratula.slice(0, 54)}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="detalle" className={etiqueta}>Detalle (opcional)</label>
          <textarea id="detalle" name="detalle" rows={2}
                    className="w-full rounded-sm border border-borde bg-white px-3 py-2 text-sm
                               text-tinta outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro focus:border-abeto-claro" />
        </div>
        <label className="sm:col-span-2 flex items-center gap-2 text-sm text-tenue">
          <input type="checkbox" name="visible_cliente" className="size-4" />
          El cliente puede verla en su portal
        </label>
      </div>

      {estado.error && <p role="alert" className="mt-3 text-sm text-rojo">{estado.error}</p>}
      {estado.ok && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-verde">
          <Check className="size-4" />{estado.ok}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={enviando}
                className="h-10 px-5 rounded-sm bg-abeto text-sm font-medium text-white
                           transition-colors hover:bg-abeto-claro disabled:opacity-60">
          {enviando ? "Guardando…" : "Agendar"}
        </button>
        <button type="button" onClick={() => setAbierto(false)}
                className="h-10 px-4 rounded-sm border border-borde text-sm text-tenue hover:text-tinta">
          Cancelar
        </button>
      </div>
    </form>
  );
}
