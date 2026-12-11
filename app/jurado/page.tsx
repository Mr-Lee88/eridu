import { ShieldCheck } from "lucide-react";
import { EntradaAutomatica } from "./entrada";

export const metadata = {
  title: "ERIDU — Acceso para el jurado",
};

/**
 * Entrada del jurado del concurso. Sin contraseña.
 *
 * Es una página con botón y no un enlace directo a propósito: un enlace que
 * inicia sesión se ejecuta solo cuando el navegador lo precarga. Un GET no
 * muta. Un clic sí.
 */
export default function Jurado() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16 bg-lino">
      <div className="w-full max-w-lg text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/eridu-sello.png"
          alt="ERIDU Consultores Jurídicos"
          className="mx-auto h-40 w-auto"
        />

        <p className="mt-6 text-[11px] uppercase tracking-[0.25em] text-oro">
          Legal AI Hackathon by Lawgic
        </p>
        <h1 className="serif mt-3 text-3xl text-tinta leading-snug">
          La certeza del derecho,
          <br />
          desde sus fundamentos.
        </h1>
        <p className="mt-4 text-sm text-tenue leading-relaxed">
          Entrando sin contraseña. Son los mismos datos y la misma consulta en las dos
          vistas: lo que cambia es quién pregunta.
        </p>

        <EntradaAutomatica />

        <p className="mt-7 flex items-start gap-2 text-left text-xs text-tenue leading-relaxed">
          <ShieldCheck className="size-4 shrink-0 mt-0.5 text-verde" />
          <span>
            Todos los datos son ficticios: ni las empresas, ni los municipios, ni las personas
            existen. Quien filtra lo que cada quien ve no es la pantalla, es una política de la
            base de datos.
          </span>
        </p>
      </div>
    </main>
  );
}
