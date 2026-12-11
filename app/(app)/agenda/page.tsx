import Link from "next/link";
import { CalendarDays, Bell, Check } from "lucide-react";
import { requerirSesion, esDelDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { enLetra } from "@/lib/plazos";
import { NuevaAnotacion } from "./nueva";
import { atenderAnotacion, confirmarPlazo } from "../plazos/acciones";

export const dynamic = "force-dynamic";

const TIPO: Record<string, string> = {
  nota: "Nota",
  audiencia: "Audiencia",
  vencimiento: "Vencimiento",
  recordatorio: "Recordatorio",
  cita: "Cita",
};

type Aviso = {
  tipo: string;
  id: string;
  titulo: string;
  fecha: string;
  asunto_clave: string | null;
  asunto_id: string | null;
  confirmado: boolean;
  dias_faltan: number;
};

export default async function Agenda({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const perfil = await requerirSesion();
  const despacho = esDelDespacho(perfil);
  const supabase = await crearClienteServidor();

  const hoy = new Date();
  const { mes } = await searchParams;
  const [anio, mesNum] = (mes ?? `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`)
    .split("-")
    .map(Number);

  const [{ data: avisos }, { data: anotaciones }, { data: asuntos }] = await Promise.all([
    supabase.rpc("proximos_avisos", { dias_adelante: 60 }),
    supabase
      .from("anotacion")
      .select("id, titulo, detalle, fecha, hora, tipo, atendida_en, asunto(clave)")
      .is("archivada_en", null)
      .gte("fecha", `${anio}-${String(mesNum).padStart(2, "0")}-01`)
      .lte("fecha", `${anio}-${String(mesNum).padStart(2, "0")}-31`),
    despacho
      ? supabase.from("asunto").select("id, clave, caratula").is("archivado_en", null).order("clave", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const lista = (avisos ?? []) as Aviso[];
  const vencidos = lista.filter((a) => a.dias_faltan < 0);
  const urgentes = lista.filter((a) => a.dias_faltan >= 0 && a.dias_faltan <= 7);
  const siguientes = lista.filter((a) => a.dias_faltan > 7);

  // Rejilla del mes, empezando en lunes.
  const primero = new Date(Date.UTC(anio, mesNum - 1, 1));
  const diasMes = new Date(Date.UTC(anio, mesNum, 0)).getUTCDate();
  const desplazamiento = (primero.getUTCDay() + 6) % 7;
  const porDia = new Map<number, typeof anotaciones>();
  for (const a of anotaciones ?? []) {
    const d = Number(a.fecha.slice(8, 10));
    if (!porDia.has(d)) porDia.set(d, []);
    porDia.get(d)!.push(a);
  }

  const nombreMes = new Date(Date.UTC(anio, mesNum - 1, 1)).toLocaleDateString("es-MX", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const mesAnterior = mesNum === 1 ? `${anio - 1}-12` : `${anio}-${String(mesNum - 1).padStart(2, "0")}`;
  const mesSiguiente = mesNum === 12 ? `${anio + 1}-01` : `${anio}-${String(mesNum + 1).padStart(2, "0")}`;
  const hoyIso = hoy.toISOString().slice(0, 10);

  return (
    <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-6xl">
      <header className="pb-6 border-b border-borde">
        <p className="text-[11px] uppercase tracking-[0.2em] text-oro-texto">Agenda</p>
        <h1 className="serif mt-1 text-3xl sm:text-4xl text-tinta">Calendario del despacho</h1>
        <p className="mt-2 text-sm text-tenue">
          Audiencias, vencimientos y anotaciones. Los vencimientos vienen del cómputo de plazos y
          llegan marcados como <strong>referencia</strong> hasta que alguien los confirma.
        </p>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="serif text-2xl text-tinta capitalize">{nombreMes}</h2>
            <div className="flex gap-1.5 text-sm">
              <Link
                href={`/agenda?mes=${mesAnterior}`}
                className="rounded-sm border border-borde px-2.5 py-1 text-tenue hover:text-tinta"
              >
                ←
              </Link>
              <Link
                href="/agenda"
                className="rounded-sm border border-borde px-2.5 py-1 text-tenue hover:text-tinta"
              >
                Hoy
              </Link>
              <Link
                href={`/agenda?mes=${mesSiguiente}`}
                className="rounded-sm border border-borde px-2.5 py-1 text-tenue hover:text-tinta"
              >
                →
              </Link>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-px rounded-sm border border-borde bg-borde overflow-hidden">
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
              <div
                key={i}
                className="bg-superficie px-1 py-1.5 text-center text-[10px] uppercase tracking-wider text-tenue"
              >
                {d}
              </div>
            ))}
            {Array.from({ length: desplazamiento }).map((_, i) => (
              <div key={`v${i}`} className="bg-lino min-h-[4.5rem]" />
            ))}
            {Array.from({ length: diasMes }, (_, i) => i + 1).map((d) => {
              const iso = `${anio}-${String(mesNum).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
              const items = porDia.get(d) ?? [];
              const finde = [0, 6].includes(new Date(`${iso}T12:00:00Z`).getUTCDay());
              return (
                <div
                  key={d}
                  className={
                    "min-h-[4.5rem] px-1.5 py-1 " +
                    (iso === hoyIso ? "bg-oro-tenue" : finde ? "bg-lino" : "bg-superficie")
                  }
                >
                  <p
                    className={
                      "text-[11px] tabular-nums " +
                      (iso === hoyIso ? "font-bold text-ambar" : "text-tenue")
                    }
                  >
                    {d}
                  </p>
                  {items.slice(0, 3).map((a) => (
                    <p
                      key={a.id}
                      title={a.titulo}
                      className={
                        "mt-0.5 truncate rounded-sm px-1 text-[10px] leading-tight " +
                        (a.tipo === "vencimiento"
                          ? "bg-aviso-fondo text-ambar"
                          : a.tipo === "audiencia"
                            ? "bg-abeto-tenue text-abeto"
                            : "bg-white text-tenue") +
                        (a.atendida_en ? " line-through opacity-50" : "")
                      }
                    >
                      {a.titulo}
                    </p>
                  ))}
                  {items.length > 3 && (
                    <p className="text-[10px] text-tenue">+{items.length - 3}</p>
                  )}
                </div>
              );
            })}
          </div>

          {despacho && (
            <div className="mt-6">
              <NuevaAnotacion asuntos={(asuntos ?? []) as { id: string; clave: string; caratula: string }[]} />
            </div>
          )}
        </section>

        <section>
          <h2 className="serif text-2xl text-tinta flex items-center gap-2">
            <Bell className="size-5 text-tenue" />
            Qué hay que atender
          </h2>

          {!lista.length ? (
            <p className="mt-3 rounded-sm border border-borde bg-superficie px-5 py-6 text-sm text-tenue">
              Nada pendiente en los próximos sesenta días.
            </p>
          ) : (
            <div className="mt-3 space-y-5">
              <Bloque titulo="Vencidos" items={vencidos} tono="rojo" despacho={despacho} />
              <Bloque titulo="Esta semana" items={urgentes} tono="ambar" despacho={despacho} />
              <Bloque titulo="Más adelante" items={siguientes} tono="normal" despacho={despacho} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Bloque({
  titulo,
  items,
  tono,
  despacho,
}: {
  titulo: string;
  items: Aviso[];
  tono: "rojo" | "ambar" | "normal";
  despacho: boolean;
}) {
  if (!items.length) return null;
  const borde =
    tono === "rojo" ? "border-error-borde" : tono === "ambar" ? "border-aviso-borde" : "border-borde";
  const fondo =
    tono === "rojo" ? "bg-error-fondo" : tono === "ambar" ? "bg-aviso-fondo" : "bg-superficie";

  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-tenue">{titulo}</p>
      <ul className="mt-1.5 space-y-2">
        {items.map((a) => (
          <li key={`${a.tipo}-${a.id}`} className={`rounded-sm border ${borde} ${fondo} px-3.5 py-2.5`}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm text-tinta leading-snug">{a.titulo}</p>
              <span className="shrink-0 text-xs text-tenue tabular-nums">
                {a.dias_faltan === 0
                  ? "hoy"
                  : a.dias_faltan > 0
                    ? `en ${a.dias_faltan} d`
                    : `hace ${-a.dias_faltan} d`}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-tenue">
              {enLetra(a.fecha)}
              {a.asunto_clave && (
                <>
                  {" · "}
                  <Link
                    href={`/expedientes/${a.asunto_id}`}
                    className="text-abeto-claro hover:underline underline-offset-2"
                  >
                    {a.asunto_clave}
                  </Link>
                </>
              )}
            </p>

            {a.tipo === "plazo" && !a.confirmado && (
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="rounded-sm referencia px-2 py-0.5 text-[10px] uppercase tracking-wide text-ambar">
                  referencia sin confirmar
                </span>
                {despacho && (
                  <form action={confirmarPlazo}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="fecha" value={a.fecha} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-sm bg-abeto px-2.5 py-1
                                 text-[11px] text-white hover:bg-abeto-claro"
                    >
                      <Check className="size-3" />
                      Confirmar cómputo
                    </button>
                  </form>
                )}
              </div>
            )}

            {a.tipo === "anotacion" && despacho && (
              <form action={atenderAnotacion} className="mt-2">
                <input type="hidden" name="id" value={a.id} />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 text-[11px] text-tenue hover:text-tinta"
                >
                  <CalendarDays className="size-3" />
                  Dar por atendida
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
