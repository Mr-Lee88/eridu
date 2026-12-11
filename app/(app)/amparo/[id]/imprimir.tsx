"use client";

import { Printer } from "lucide-react";

/** El navegador produce el PDF en tamaño oficio: lo define @page en demanda.css. */
export function BotonImprimir() {
  return (
    <button
      onClick={() => window.print()}
      className="h-11 px-5 rounded-sm bg-abeto text-sm font-medium text-white
                 transition-colors hover:bg-abeto-claro inline-flex items-center gap-2"
    >
      <Printer className="size-4" />
      Imprimir / PDF
    </button>
  );
}
