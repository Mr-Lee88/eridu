"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Scale, AlertTriangle, Search, Ban, Copy, Check } from "lucide-react";
import { estimarGarantia, pesos, udisAPesos, sumarComposicion, PLAZO_EXHIBICION, type Entradas, type Composicion } from "@/lib/garantia";
import { cantidadEnLetra } from "@/lib/cantidades";

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Calculadora() {
  const [e, setE] = useState<Entradas>({
    monto_base: 0,
    inflacion_anual: 0,
    tiie_28_anual: 0,
    meses_estimados: 6,
    tipo_juicio: "indirecto",
    materia: "administrativa",
    derechos_estimables_en_dinero: true,
    quejoso_exento: false,
    hay_tercero: true,
  });

  const poner = <K extends keyof Entradas>(k: K, v: Entradas[K]) => setE({ ...e, [k]: v });

  // El monto base casi nunca es una cifra suelta: se compone, y a veces viene
  // en UDIS. Así se arma en la práctica.
  const [enUdis, setEnUdis] = useState(false);
  const [udis, setUdis] = useState(0);
  const [valorUdi, setValorUdi] = useState(0);
  const [desglosar, setDesglosar] = useState(false);
  const [comp, setComp] = useState<Composicion>({
    suerte_principal: 0, intereses: 0, intereses_moratorios: 0, gastos_y_costas: 0,
  });
  const [fechaIndices, setFechaIndices] = useState("");

  const montoCalculado = enUdis
    ? udisAPesos(udis, valorUdi)
    : desglosar
      ? sumarComposicion(comp)
      : e.monto_base;

  const listo = montoCalculado > 0 && e.inflacion_anual > 0 && e.tiie_28_anual > 0;
  const r = useMemo(
    () => (listo ? estimarGarantia({ ...e, monto_base: montoCalculado }) : null),
    [e, listo, montoCalculado],
  );
  const bloqueado = r && !r.aplica;

  return (
    <div className="space-y-6">
      {/* Los supuestos que mandan antes que la aritmética. */}
      <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="serif text-xl text-tinta">Primero, ¿aplica la fórmula?</h2>
        <p className="mt-1 text-xs text-tenue leading-relaxed">
          Hay cuatro supuestos donde no hay nada que calcular. Una cifra bien hecha sobre un
          supuesto equivocado es peor que no dar cifra.
        </p>

        <div className="mt-3 space-y-2.5">
          <Casilla
            marcada={e.quejoso_exento}
            onChange={(v) => poner("quejoso_exento", v)}
            titulo="El quejoso está exento de garantizar"
            pie="Ente público, persona moral oficial o núcleo de población (arts. 132 y 137)."
          />
          <Casilla
            marcada={!e.hay_tercero}
            onChange={(v) => poner("hay_tercero", !v)}
            titulo="No hay tercero que pueda resentir daño"
            pie="La garantía existe para reparar el daño del tercero (art. 132)."
          />
          <Casilla
            marcada={!e.derechos_estimables_en_dinero}
            onChange={(v) => poner("derechos_estimables_en_dinero", !v)}
            titulo="Los derechos del tercero no son estimables en dinero"
            pie="El monto es discrecional y debe motivarse (arts. 132 y 133)."
          />
          <div>
            <label htmlFor="materia" className={etiqueta}>Materia</label>
            <select
              id="materia"
              className={campo + " max-w-xs"}
              value={e.materia}
              onChange={(ev) => poner("materia", ev.target.value)}
            >
              {["administrativa", "civil", "mercantil", "familiar", "laboral", "penal", "agraria", "fiscal"].map((m) => (
                <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>
              ))}
            </select>
            {e.materia === "fiscal" && (
              <p className="mt-1 text-xs text-ambar">
                En fiscal no se usa esta fórmula: el interés fiscal se garantiza ante la exactora
                (art. 135).
              </p>
            )}
          </div>
        </div>
      </section>

      {bloqueado && !r.aplica && (
        <section className="rounded-sm border border-aviso-borde bg-aviso-fondo px-5 py-4">
          <p className="flex items-start gap-2 text-sm font-medium text-ambar">
            <Ban className="size-4 shrink-0 mt-0.5" />
            No se aplica la fórmula
          </p>
          <p className="mt-1.5 text-sm text-tinta leading-relaxed">{r.motivo}</p>
          <p className="mt-1 text-xs text-ambar">{r.fundamento}</p>
        </section>
      )}

      {!bloqueado && (
        <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
          <h2 className="serif text-xl text-tinta">Los datos del cálculo</h2>
          <p className="mt-1 text-xs text-tenue leading-relaxed">
            El INPC y la TIIE <strong>no vienen cargados a propósito</strong>: cambian cada mes y
            deben ser los vigentes a la fecha del auto. Se consultan en INEGI y Banxico.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="monto" className={etiqueta}>
                Monto base — cantidad líquida en juego
              </label>

              <div className="flex flex-wrap gap-4 mb-2">
                <label className="flex items-center gap-1.5 text-xs text-tenue">
                  <input type="checkbox" className="size-3.5" checked={enUdis}
                         onChange={(ev) => { setEnUdis(ev.target.checked); setDesglosar(false); }} />
                  La condena viene en UDIS
                </label>
                <label className="flex items-center gap-1.5 text-xs text-tenue">
                  <input type="checkbox" className="size-3.5" checked={desglosar}
                         onChange={(ev) => { setDesglosar(ev.target.checked); setEnUdis(false); }} />
                  Desglosar el monto
                </label>
              </div>

              {enUdis ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="udis" className={etiqueta}>Valor en UDIS</label>
                    <input id="udis" type="number" min={0} step="0.000001" className={campo}
                           placeholder="382478.214"
                           onChange={(ev) => setUdis(Number(ev.target.value) || 0)} />
                  </div>
                  <div>
                    <label htmlFor="vudi" className={etiqueta}>Valor de la UDI</label>
                    <input id="vudi" type="number" min={0} step="0.000001" className={campo}
                           placeholder="6.262632"
                           onChange={(ev) => setValorUdi(Number(ev.target.value) || 0)} />
                    <p className="mt-1 text-xs text-tenue">De la fecha. Fuente: Banxico.</p>
                  </div>
                </div>
              ) : desglosar ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    ["suerte_principal", "Suerte principal"],
                    ["intereses", "Intereses"],
                    ["intereses_moratorios", "Intereses moratorios"],
                    ["gastos_y_costas", "Gastos y costas"],
                  ] as const).map(([k, et]) => (
                    <div key={k}>
                      <label className={etiqueta}>{et}</label>
                      <input type="number" min={0} step="0.01" className={campo}
                             onChange={(ev) => setComp({ ...comp, [k]: Number(ev.target.value) || 0 })} />
                    </div>
                  ))}
                </div>
              ) : (
                <input
                  id="monto" type="number" min={0} step="0.01" className={campo}
                  placeholder="487300.00"
                  onChange={(ev) => poner("monto_base", Number(ev.target.value) || 0)}
                />
              )}

              <p className="mt-1.5 text-xs text-tenue">
                La condena, el crédito o lo que se deja de ejecutar.
                {montoCalculado > 0 && (enUdis || desglosar) && (
                  <strong className="text-tinta"> Monto base: {pesos(montoCalculado)}</strong>
                )}
              </p>
            </div>

            <div>
              <label htmlFor="inpc" className={etiqueta}>Inflación anual — INPC (%)</label>
              <input
                id="inpc" type="number" min={0} step="0.01" className={campo} placeholder="4.20"
                onChange={(ev) => poner("inflacion_anual", (Number(ev.target.value) || 0) / 100)}
              />
              <p className="mt-1 text-xs text-tenue">De los meses anteriores a la fijación.</p>
            </div>

            <div>
              <label htmlFor="tiie" className={etiqueta}>TIIE a 28 días (%)</label>
              <input
                id="tiie" type="number" min={0} step="0.01" className={campo} placeholder="10.50"
                onChange={(ev) => poner("tiie_28_anual", (Number(ev.target.value) || 0) / 100)}
              />
              <p className="mt-1 text-xs text-tenue">Vigente a la fecha del auto.</p>
            </div>

            <div>
              <label htmlFor="tipo" className={etiqueta}>Tipo de juicio</label>
              <select
                id="tipo" className={campo} value={e.tipo_juicio}
                onChange={(ev) => {
                  const t = ev.target.value as "directo" | "indirecto";
                  setE({ ...e, tipo_juicio: t, meses_estimados: t === "directo" ? 6 : e.meses_estimados });
                }}
              >
                <option value="indirecto">Amparo indirecto</option>
                <option value="directo">Amparo directo</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="findices" className={etiqueta}>
                Fecha en que se consultaron el INPC y la TIIE
              </label>
              <input id="findices" type="date" className={campo + " max-w-xs"}
                     value={fechaIndices} onChange={(ev) => setFechaIndices(ev.target.value)} />
              <p className="mt-1 text-xs text-tenue">
                En la práctica se hace constar el día de la consulta en el propio auto.
              </p>
            </div>

            <div>
              <label htmlFor="meses" className={etiqueta}>Meses estimados del juicio</label>
              <input
                id="meses" type="number" min={1} max={60} className={campo}
                value={e.meses_estimados}
                onChange={(ev) => poner("meses_estimados", Number(ev.target.value) || 1)}
              />
              <p className="mt-1 text-xs text-tenue">
                {e.tipo_juicio === "directo"
                  ? "Seis es el general (P./J. 35/2018), ajustable fundada y motivadamente."
                  : "En indirecto lo fija y motiva el juzgador: no hay regla general."}
              </p>
            </div>
          </div>
        </section>
      )}

      {r?.aplica && (
        <section className="rounded-sm border border-abeto bg-abeto-tenue px-5 py-5">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-abeto">
            <Scale className="size-4" />
            Estimación de la garantía
          </p>
          <p className="serif mt-1 text-4xl text-tinta tabular-nums">{pesos(r.garantia)}</p>
          <p className="mt-1 text-sm text-tinta leading-relaxed">
            ({cantidadEnLetra(r.garantia)})
          </p>
          <CopiarMonto monto={r.garantia} />

          <div className="mt-4 rounded-sm bg-white border border-borde px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-tenue">
              Operaciones, para asentarlas
            </p>
            <ul className="mt-1.5 space-y-1">
              {enUdis && (
                <li className="text-sm text-tinta tabular-nums leading-relaxed">
                  Monto base = {udis.toLocaleString("es-MX")} UDIS × {valorUdi} = {pesos(montoCalculado)}
                </li>
              )}
              {desglosar && (
                <li className="text-sm text-tinta tabular-nums leading-relaxed">
                  Monto base = suerte principal + intereses + moratorios + gastos y costas ={" "}
                  {pesos(montoCalculado)}
                </li>
              )}
              {r.operaciones.map((o) => (
                <li key={o} className="text-sm text-tinta tabular-nums leading-relaxed">{o}</li>
              ))}
              {fechaIndices && (
                <li className="text-xs text-tenue pt-1">
                  INPC y TIIE consultados el {fechaIndices}.
                </li>
              )}
            </ul>
            <p className="mt-2 text-xs text-tenue">
              Fórmula del criterio obligatorio <strong>P./J. 71/2014 (10a.)</strong>, registro
              2008219.{" "}
              <Link href="/knowledge?q=2008219" className="text-abeto-claro hover:underline underline-offset-2">
                comprobar
              </Link>
            </p>
          </div>

          <ul className="mt-4 space-y-1.5">
            {r.advertencias.map((a) => (
              <li key={a} className="flex items-start gap-1.5 text-xs text-ambar leading-relaxed">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                {a}
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-borde pt-3">
            <p className="text-sm font-medium text-tinta">
              Cinco días para exhibirla
            </p>
            <p className="mt-1 text-xs text-tenue leading-relaxed">
              Desde {PLAZO_EXHIBICION.desde}. {PLAZO_EXHIBICION.consecuencia} ({PLAZO_EXHIBICION.fundamento}.)
            </p>
            <Link
              href="/plazos"
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-abeto-claro hover:underline underline-offset-2"
            >
              <Search className="size-4" />
              Contar ese plazo y agendarlo
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function Casilla({
  marcada,
  onChange,
  titulo,
  pie,
}: {
  marcada: boolean;
  onChange: (v: boolean) => void;
  titulo: string;
  pie: string;
}) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        className="size-4 mt-0.5 shrink-0"
        checked={marcada}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <span className="block text-sm text-tinta leading-snug">{titulo}</span>
        <span className="block text-xs text-tenue leading-relaxed">{pie}</span>
      </span>
    </label>
  );
}

/**
 * Copia la cantidad tal como va en el escrito: cifra y letra.
 *
 * Teclear a mano una cantidad en letra es justo donde se cuelan los errores,
 * y un error ahí puede costar la suspensión.
 */
function CopiarMonto({ monto }: { monto: number }) {
  const [copiado, setCopiado] = useState(false);
  const texto = `${pesos(monto)} (${cantidadEnLetra(monto)})`;

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(texto).then(() => {
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        });
      }}
      className="mt-2 inline-flex items-center gap-1.5 text-xs text-abeto
                 hover:underline underline-offset-2"
    >
      {copiado ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copiado ? "Copiada" : "Copiar la cantidad, cifra y letra"}
    </button>
  );
}
