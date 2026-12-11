import { Gavel, Briefcase, ShieldCheck } from "lucide-react";
import { entrarComoDemostracion } from "@/app/auth/acciones";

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
          Pase sin contraseña. Son los mismos datos y la misma consulta en las dos vistas:
          lo que cambia es quién pregunta.
        </p>

        <div className="mt-8 grid gap-2.5 text-left">
          <form action={entrarComoDemostracion}>
            <input type="hidden" name="quien" value="jurado" />
            <button
              type="submit"
              className="w-full h-14 rounded-sm bg-abeto px-5 text-sm font-medium text-white
                         transition-colors hover:bg-abeto-claro inline-flex items-center gap-3"
            >
              <Gavel className="size-5 shrink-0" />
              <span>
                Entrar como jurado
                <span className="block text-xs font-normal text-white/70">
                  Ve los tres asuntos del despacho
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
                <span className="block text-xs font-normal text-tenue">
                  Ve uno solo: el suyo
                </span>
              </span>
            </button>
          </form>
        </div>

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
