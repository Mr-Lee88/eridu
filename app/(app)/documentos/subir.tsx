"use client";

import { useActionState, useState } from "react";
import { Upload, Check, Plus } from "lucide-react";
import { guardarDocumento, type EstadoDoc } from "./acciones";

const INICIAL: EstadoDoc = {};

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Subir({
  asuntos,
}: {
  asuntos: { id: string; clave: string; caratula: string }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar, enviando] = useActionState(guardarDocumento, INICIAL);

  if (!abierto) {
    return (
      <button
        onClick={() => setAbierto(true)}
        className="h-10 px-5 rounded-sm bg-abeto text-sm font-medium text-white
                   transition-colors hover:bg-abeto-claro inline-flex items-center gap-2"
      >
        <Plus className="size-4" />
        Guardar un documento
      </button>
    );
  }

  return (
    <form action={enviar} className="rounded-sm border border-borde bg-superficie px-5 py-4">
      <h2 className="serif text-xl text-tinta">Guardar un documento</h2>
      <p className="mt-1 text-xs text-tenue leading-relaxed">
        Aquí solo se guarda. Para transcribirlo y extraer sus datos está Lectura de documentos:
        no todo archivo necesita pasar por el modelo.
      </p>

      <label htmlFor="archivo"
             className="mt-3 flex flex-col items-center justify-center gap-1.5 rounded-sm border
                        border-dashed border-borde bg-white px-6 py-6 cursor-pointer
                        transition-colors hover:border-abeto-claro">
        <Upload className="size-5 text-tenue" />
        <span className="text-sm text-tinta">Elija el archivo</span>
        <span className="text-xs text-tenue">PDF, imagen, Word o Excel · hasta 25 MB</span>
        <input id="archivo" name="archivo" type="file" required
               accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
               className="mt-1 text-xs text-tenue file:mr-3 file:rounded-sm file:border-0
                          file:bg-abeto file:px-3 file:py-1.5 file:text-xs file:text-white" />
      </label>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="asu" className={etiqueta}>Expediente</label>
          <select id="asu" name="asunto_id" required className={campo}>
            <option value="">Elija el expediente…</option>
            {asuntos.map((a) => (
              <option key={a.id} value={a.id}>{a.clave} — {a.caratula.slice(0, 54)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tipo" className={etiqueta}>Tipo documental</label>
          <select id="tipo" name="tipo_documental" defaultValue="otro" className={campo}>
            <option value="demanda">Demanda</option>
            <option value="auto">Auto</option>
            <option value="acuerdo">Acuerdo</option>
            <option value="sentencia">Sentencia</option>
            <option value="oficio">Oficio</option>
            <option value="acuse">Acuse</option>
            <option value="prueba">Prueba</option>
            <option value="anexo">Anexo</option>
            <option value="identificacion">Identificación</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label htmlFor="fdoc" className={etiqueta}>Fecha del documento</label>
          <input id="fdoc" name="fecha_documento" type="date" className={campo} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="desc" className={etiqueta}>Descripción (opcional)</label>
          <input id="desc" name="descripcion" className={campo} />
        </div>
        <label className="sm:col-span-2 flex items-center gap-2 text-sm text-tenue">
          <input type="checkbox" name="visible_cliente" className="size-4" />
          El cliente puede verlo en su portal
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
          {enviando ? "Guardando…" : "Guardar"}
        </button>
        <button type="button" onClick={() => setAbierto(false)}
                className="h-10 px-4 rounded-sm border border-borde text-sm text-tenue hover:text-tinta">
          Cerrar
        </button>
      </div>
    </form>
  );
}
