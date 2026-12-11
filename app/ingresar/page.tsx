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
      <section className="bg-lapis text-white px-8 py-12 lg:px-16 lg:py-20 flex flex-col justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">LegalTech</p>
          <h1 className="mt-4 text-5xl lg:text-6xl font-light tracking-tight">ERIDU</h1>
          <p className="mt-6 text-lg lg:text-xl text-white/80 max-w-md leading-relaxed">
            El conocimiento al servicio del derecho.
            <br />
            <span className="text-ocre-tenue">El criterio, siempre tuyo.</span>
          </p>
        </div>

        <div className="hidden lg:block mt-12 space-y-5 max-w-md text-sm text-white/70">
          <p className="leading-relaxed">
            Gestión de expedientes, plazos de amparo, estimación de garantías y análisis documental
            con inteligencia artificial.
          </p>
          <p className="leading-relaxed border-l-2 border-ocre pl-4">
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
          <h2 className="text-2xl font-medium text-tinta">Entrar al despacho</h2>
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
