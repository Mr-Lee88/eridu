"use client";

import { useActionState } from "react";
import { Upload, Check, AlertTriangle } from "lucide-react";
import { importarDescarga, type EstadoImportacion } from "./acciones";

const INICIAL: EstadoImportacion = {};

export function Subir() {
  const [estado, enviar, enviando] = useActionState(importarDescarga, INICIAL);

  return (
    <form action={enviar} className="mt-6">
      <label
        htmlFor="archivo"
        className="flex flex-col items-center justify-center gap-2 rounded-sm border
                   border-dashed border-borde bg-superficie px-6 py-9 cursor-pointer
                   transition-colors hover:border-abeto-claro"
      >
        <Upload className="size-6 text-tenue" />
        <span className="text-sm text-tinta">El ZIP del repositorio, sin descomprimir</span>
        <span className="text-xs text-tenue">ZIP o CSV · hasta 40 MB</span>
        <input
          id="archivo"
          name="archivo"
          type="file"
          accept=".zip,.csv"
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

      {estado.ok && (
        <div className="mt-3 rounded-sm border border-exito-borde bg-exito-fondo px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-medium text-verde">
            <Check className="size-4" />
            {estado.ok.total} criterio(s) en el acervo
          </p>
          {estado.ok.archivo && (
            <p className="mt-1 text-xs text-tenue">Datos: {estado.ok.archivo}</p>
          )}
          {estado.ok.acuse && (
            <p className="mt-0.5 text-xs text-tenue">
              Acuse encontrado: {estado.ok.acuse} — guárdelo, lleva el SHA-256 del conjunto.
            </p>
          )}
          {estado.ok.avisos.map((a) => (
            <p key={a} className="mt-1.5 flex items-start gap-1.5 text-xs text-ambar">
              <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
              {a}
            </p>
          ))}
        </div>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-4 h-11 px-6 rounded-sm bg-abeto text-sm font-medium text-white
                   transition-colors hover:bg-abeto-claro disabled:opacity-60"
      >
        {enviando ? "Importando…" : "Importar al acervo"}
      </button>
    </form>
  );
}
