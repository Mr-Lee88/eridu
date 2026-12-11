import { Formulario } from "./formulario";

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

        <p className="mt-12 text-xs text-white/40">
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

          {error === "inactivo" && (
            <p className="mt-6 rounded-sm border border-[#e3bfbf] bg-[#f8e8e8] px-4 py-3 text-sm text-rojo">
              Su cuenta existe pero está desactivada. Hable con el socio del despacho.
            </p>
          )}

          <Formulario />
        </div>
      </section>
    </main>
  );
}
