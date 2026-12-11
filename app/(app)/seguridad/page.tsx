import { ShieldCheck, ShieldAlert, Lock, UserCheck, Database, KeyRound } from "lucide-react";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Proteccion = { tabla: string; rls_activa: boolean; politicas: number; filas: number };
type Decision = {
  cuando: string;
  quien: string;
  accion: string;
  detalle: string;
  asunto_clave: string | null;
};

export default async function Seguridad() {
  await requerirDespacho();
  const supabase = await crearClienteServidor();

  const [{ data: protecciones }, { data: decisiones }, { data: perfiles }] = await Promise.all([
    supabase.rpc("estado_protecciones"),
    supabase.rpc("bitacora_decisiones", { limite: 25 }),
    supabase.from("perfil").select("nombre, correo, rol, activo").order("rol"),
  ]);

  const tablas = (protecciones ?? []) as Proteccion[];
  const desprotegidas = tablas.filter((t) => !t.rls_activa || t.politicas === 0);
  const registros = tablas.reduce((a, t) => a + Number(t.filas), 0);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-4xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Seguridad y auditoría</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Quién puede ver qué</h1>
        <p className="mt-2 text-sm text-tenue max-w-2xl leading-relaxed">
          Esta pantalla no afirma que hay protección: <strong>la lee de la base de datos</strong>.
          Si alguien quitara una política, aquí se vería en rojo.
        </p>
      </header>

      {/* El veredicto, arriba y sin rodeos. */}
      <section
        className={
          "mt-6 rounded-sm border px-5 py-4 " +
          (desprotegidas.length === 0
            ? "border-exito-borde bg-exito-fondo"
            : "border-error-borde bg-error-fondo")
        }
      >
        <p className="flex items-center gap-2 text-sm font-medium">
          {desprotegidas.length === 0 ? (
            <>
              <ShieldCheck className="size-5 text-verde" />
              <span className="text-verde">
                Las {tablas.length} tablas tienen seguridad a nivel de fila, con{" "}
                {tablas.reduce((a, t) => a + Number(t.politicas), 0)} políticas activas
              </span>
            </>
          ) : (
            <>
              <ShieldAlert className="size-5 text-rojo" />
              <span className="text-rojo">
                {desprotegidas.length} tabla(s) sin protección: {desprotegidas.map((t) => t.tabla).join(", ")}
              </span>
            </>
          )}
        </p>
        <p className="mt-1.5 text-xs text-tenue leading-relaxed">
          {registros} registros en total. La autorización vive aquí, no en las pantallas: aunque
          alguien escribiera a mano la dirección de un expediente ajeno, la consulta devolvería
          cero filas.
        </p>
      </section>

      {/* Lo que protege, en castellano. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Qué protege cada cosa</h2>
        <ul className="mt-3 space-y-2.5">
          <Punto icono={Lock} titulo="El cliente solo ve lo suyo">
            Una política decide, por cada consulta, si el expediente pertenece a quien pregunta.
            La misma pantalla devuelve tres asuntos al despacho y uno al cliente, sin un solo
            <code className="text-abeto"> if</code> de por medio.
          </Punto>
          <Punto icono={Lock} titulo="Y solo lo que su abogado compartió">
            Las actuaciones y los documentos llevan una marca de visible al cliente. Lo interno
            —borradores, notas, análisis— no sale del despacho.
          </Punto>
          <Punto icono={KeyRound} titulo="La sesión se define en un solo lugar">
            El proxy y las páginas comparten la misma definición. Cuando dos capas deciden por su
            cuenta si hay sesión, acaban discrepando y el usuario queda rebotando sin poder entrar.
          </Punto>
          <Punto icono={KeyRound} titulo="La cookie no se puede leer desde el navegador">
            Va <code className="text-abeto">httpOnly</code>. ERIDU nunca usa el cliente de base de
            datos en el navegador, así que nada legítimo necesita leerla, y así un robo de sesión
            por código inyectado deja de ser posible.
          </Punto>
          <Punto icono={Lock} titulo="Salir es un POST, nunca un enlace">
            Los navegadores precargan los enlaces visibles. Una dirección que cierra sesión al
            visitarla se dispara sola, sin que nadie la pulse.
          </Punto>
          <Punto icono={Database} titulo="Los documentos no tienen dirección pública">
            Viven en almacenamiento privado. Cada vez que se abre uno, se comprueba la sesión, se
            deja que la política decida, y solo entonces se firma un enlace que caduca en dos
            minutos.
          </Punto>
          <Punto icono={UserCheck} titulo="Nada se borra: se archiva">
            En un expediente, perder una constancia es peor que tener de más.
          </Punto>
        </ul>
      </section>

      {/* Tabla por tabla, leída de la base. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Tabla por tabla</h2>
        <div className="mt-3 overflow-x-auto rounded-sm border border-borde bg-superficie">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-borde text-left">
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Tabla</th>
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Protegida</th>
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Políticas</th>
                <th className="px-4 py-2 text-[11px] uppercase tracking-wider text-tenue font-normal">Registros</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {tablas.map((t) => (
                <tr key={t.tabla}>
                  <td className="px-4 py-2 text-tinta">{t.tabla}</td>
                  <td className="px-4 py-2">
                    {t.rls_activa && t.politicas > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs text-verde">
                        <ShieldCheck className="size-3.5" /> sí
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-rojo">
                        <ShieldAlert className="size-3.5" /> NO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-tenue tabular-nums">{t.politicas}</td>
                  <td className="px-4 py-2 text-tenue tabular-nums">{t.filas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quién decidió qué. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Quién decidió qué</h2>
        <p className="mt-1 text-sm text-tenue leading-relaxed">
          Cada vez que una persona aprueba un dato propuesto, confirma un cómputo o da por
          revisada una demanda, queda su nombre y la hora. <strong>Esa es la diferencia</strong>{" "}
          entre un sistema que usa inteligencia artificial y uno que se escuda en ella.
        </p>

        {!decisiones?.length ? (
          <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-8 text-center text-sm text-tenue">
            Todavía no hay decisiones registradas.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
            {(decisiones as Decision[]).map((d, i) => (
              <li key={i} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <p className="text-sm text-tinta">
                    <strong>{d.quien}</strong> — {d.accion}
                  </p>
                  <span className="shrink-0 text-xs text-tenue tabular-nums">
                    {new Date(d.cuando).toLocaleString("es-MX", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-tenue break-words">
                  {d.asunto_clave && <span className="text-ambar">{d.asunto_clave} · </span>}
                  {d.detalle}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Cuentas. */}
      <section className="mt-8">
        <h2 className="serif text-2xl text-tinta">Cuentas con acceso</h2>
        <ul className="mt-3 divide-y divide-borde rounded-sm border border-borde bg-superficie">
          {(perfiles ?? []).map((p) => (
            <li key={p.correo as string} className="flex items-center gap-3 px-4 py-2.5">
              <UserCheck className={"size-4 shrink-0 " + (p.activo ? "text-verde" : "text-tenue")} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-tinta truncate">{p.nombre as string}</span>
                <span className="block text-xs text-tenue truncate">{p.correo as string}</span>
              </span>
              <span className="shrink-0 rounded-sm bg-abeto-tenue px-2 py-0.5 text-[11px] text-abeto">
                {p.rol as string}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-tenue leading-relaxed">
          Las cuentas de esta demostración son desechables y sus datos son ficticios. Antes de
          cualquier uso real hay que borrarlas.
        </p>
      </section>
    </div>
  );
}

function Punto({
  icono: Icono,
  titulo,
  children,
}: {
  icono: React.ComponentType<{ className?: string }>;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Icono className="size-4 shrink-0 mt-0.5 text-oro-texto" />
      <div>
        <p className="text-sm font-medium text-tinta leading-snug">{titulo}</p>
        <p className="mt-0.5 text-xs text-tenue leading-relaxed">{children}</p>
      </div>
    </li>
  );
}
