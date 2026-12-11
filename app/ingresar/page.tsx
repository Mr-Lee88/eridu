import { Gavel, Briefcase } from "lucide-react";
import { Formulario } from "./formulario";
import { entrarComoDemostracion } from "@/app/auth/acciones";

export default async function Ingresar({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      {/* Lado de marca. En móvil se reduce a la cabecera. */}
      <section className="bg-abeto text-white px-8 py-12 lg:px-16 lg:py-20 flex flex-col justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-oro">
            Origen, certeza y tradición jurídica
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/eridu-sello.png"
            alt="ERIDU Consultores Jurídicos"
            className="mt-5 h-44 w-auto"
          />
          <div className="greca mt-6 w-24" />
          <p className="serif mt-7 text-2xl lg:text-3xl text-white/90 max-w-md leading-snug">
            La certeza del derecho,
            <br />
            desde sus fundamentos.
          </p>
        </div>

        <div className="hidden lg:block mt-12 space-y-5 max-w-md text-sm text-white/70">
          <p className="leading-relaxed">
            Gestión de expedientes, plazos de amparo, estimación de garantías y análisis documental
            con inteligencia artificial.
          </p>
          <p className="leading-relaxed border-l-2 border-oro pl-4">
            Nada que proponga la inteligencia artificial entra al expediente sin que una persona lo
            apruebe. Cada dato llega con la cita de dónde salió.
          </p>
        </div>

        <p className="mt-12 text-xs text-white/55">
          Eridu, la ciudad primordial sumeria, consagrada a Enki, dios de la sabiduría.
        </p>
      </section>

      {/* Lado del formulario. */}
      <section className="flex items-center justify-center px-8 py-16">
        <div className="w-full max-w-sm">
          <h2 className="serif text-3xl text-tinta">Entrar al despacho</h2>
          <p className="mt-2 text-sm text-tenue">
            Acceso para el personal del despacho y para clientes con portal activo.
          </p>

          {error === "demo" && (
            <p className="mt-6 rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo">
              No se pudo abrir la cuenta de demostración. Entre con correo y contraseña, o
              avísenos.
            </p>
          )}

          {error === "inactivo" && (
            <p className="mt-6 rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo">
              Su cuenta existe pero está desactivada. Hable con el socio del despacho.
            </p>
          )}

          <Formulario />

          {/* Acceso de un clic para el jurado del concurso. Por debajo entra
              con la misma sesión y la misma RLS: no se salta nada. */}
          <div className="mt-9 pt-7 border-t border-borde">
            <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">
              Legal AI Hackathon
            </p>
            <p className="mt-2 text-sm text-tenue leading-relaxed">
              Entre sin contraseña y compare las dos vistas. Son los mismos datos y la misma
              consulta: lo que cambia es quién pregunta.
            </p>

            <div className="mt-4 grid gap-2">
              <form action={entrarComoDemostracion}>
                <input type="hidden" name="quien" value="jurado" />
                <button
                  type="submit"
                  className="w-full h-11 rounded-sm border border-abeto bg-white px-4 text-sm
                             text-abeto transition-colors hover:bg-abeto-tenue
                             inline-flex items-center justify-center gap-2"
                >
                  <Gavel className="size-4" />
                  Entrar como jurado · ve todo el despacho
                </button>
              </form>

              <form action={entrarComoDemostracion}>
                <input type="hidden" name="quien" value="cliente" />
                <button
                  type="submit"
                  className="w-full h-11 rounded-sm border border-borde bg-white px-4 text-sm
                             text-tenue transition-colors hover:border-abeto-claro hover:text-tinta
                             inline-flex items-center justify-center gap-2"
                >
                  <Briefcase className="size-4" />
                  Entrar como cliente · ve solo lo suyo
                </button>
              </form>
            </div>

            <p className="mt-3 text-xs text-tenue leading-relaxed">
              Todos los datos de la demostración son ficticios: ni las empresas, ni los municipios,
              ni las personas existen.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
