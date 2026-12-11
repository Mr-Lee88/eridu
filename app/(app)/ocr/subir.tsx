"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";
import { analizarDocumento, type EstadoOcr } from "./acciones";

const INICIAL: EstadoOcr = {};

export function Subir() {
  const [estado, enviar, enviando] = useActionState(analizarDocumento, INICIAL);

  return (
    <form action={enviar} className="mt-6">
      <label
        htmlFor="archivo"
        className="flex flex-col items-center justify-center gap-2 rounded-sm border
                   border-dashed border-borde bg-superficie px-6 py-10 cursor-pointer
                   transition-colors hover:border-abeto-claro"
      >
        <Upload className="size-6 text-tenue" />
        <span className="text-sm text-tinta">Elija un documento o arrástrelo aquí</span>
        <span className="text-xs text-tenue">PDF, JPG, PNG o WEBP · hasta 20 MB</span>
        <input
          id="archivo"
          name="archivo"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          required
          className="mt-2 text-xs text-tenue file:mr-3 file:rounded-sm file:border-0
                     file:bg-abeto file:px-3 file:py-1.5 file:text-xs file:text-white"
        />
      </label>

      {estado.error && (
        <p role="alert" className="mt-3 rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-4 h-11 px-6 rounded-sm bg-abeto text-sm font-medium text-white
                   transition-colors hover:bg-abeto-claro disabled:opacity-60"
      >
        {enviando ? "Leyendo el documento…" : "Leer documento"}
      </button>

      {enviando && (
        <p className="mt-2 text-xs text-tenue">
          Transcribiendo y extrayendo campos. Puede tardar medio minuto.
        </p>
      )}
    </form>
  );
}
