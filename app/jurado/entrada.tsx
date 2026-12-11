"use client";

import { useEffect, useRef } from "react";
import { Gavel, Briefcase } from "lucide-react";
import { entrarComoDemostracion } from "@/app/auth/acciones";

/**
 * Entrada directa del jurado: la página envía el acceso sola al cargar.
 *
 * Por qué así y no un enlace que inicie sesión: un GET no debe mutar. Los
 * navegadores precargan enlaces, y una dirección que abre sesión al visitarla
 * se dispara sin que nadie la pulse. Aquí el envío es un POST que dispara la
 * propia página, con el mismo efecto para quien entra —abre el enlace y está
 * dentro— sin que la regla se rompa.
 *
 * Y si el navegador no ejecuta JavaScript, quedan los botones: nadie se queda
 * fuera.
 */
export function EntradaAutomatica() {
  const form = useRef<HTMLFormElement>(null);
  const yaFue = useRef(false);

  useEffect(() => {
    if (yaFue.current) return;
    yaFue.current = true;
    form.current?.requestSubmit();
  }, []);

  return (
    <div className="mt-8 grid gap-2.5 text-left">
      <form ref={form} action={entrarComoDemostracion}>
        <input type="hidden" name="quien" value="jurado" />
        <button
          type="submit"
          className="w-full h-14 rounded-sm bg-abeto px-5 text-sm font-medium text-white
                     transition-colors hover:bg-abeto-claro inline-flex items-center gap-3"
        >
          <Gavel className="size-5 shrink-0" />
          <span>
            Entrando como jurado…
            <span className="block text-xs font-normal text-white/70">
              Si no entra sola en un segundo, pulse aquí
            </span>
          </span>
        </button>
      </form>

      <form action={entrarComoDemostracion}>
        <input type="hidden" name="quien" value="cliente" />
        <button
          type="submit"
          className="w-full h-14 rounded-sm border border-borde bg-superficie px-5 text-sm
                     text-tinta transition-colors hover:border-abeto-claro
                     inline-flex items-center gap-3"
        >
          <Briefcase className="size-5 shrink-0 text-tenue" />
          <span>
            Entrar como cliente
            <span className="block text-xs font-normal text-tenue">Ve uno solo: el suyo</span>
          </span>
        </button>
      </form>
    </div>
  );
}
