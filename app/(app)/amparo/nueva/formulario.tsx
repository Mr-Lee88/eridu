"use client";

import { useActionState, useState } from "react";
import { Gavel, Plus, X, Info } from "lucide-react";
import { construirDemanda, type EstadoDemanda } from "../acciones";

const INICIAL: EstadoDemanda = {};

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const area =
  "w-full rounded-sm border border-borde bg-white px-3 py-2 text-sm text-tinta leading-relaxed " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

type Fila = { nombre: string; naturaleza: string };

export function Formulario({
  asuntos,
}: {
  asuntos: { id: string; clave: string; caratula: string }[];
}) {
  const [autoridades, setAutoridades] = useState<Fila[]>([
    { nombre: "", naturaleza: "ordenadora" },
  ]);
  const [sinTercero, setSinTercero] = useState(false);
  const [suspension, setSuspension] = useState(true);
  const [estado, enviar, enviando] = useActionState(construirDemanda, INICIAL);

  const serializadas = autoridades
    .filter((a) => a.nombre.trim())
    .map((a) => `${a.nombre.trim()} | ${a.naturaleza}`)
    .join("\n");

  return (
    <form action={enviar} className="mt-6 space-y-7">
      <input type="hidden" name="autoridades" value={serializadas} />

      {/* 1. Quejoso */}
      <Bloque numero="1" titulo="Quién promueve">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="quejoso" className={etiqueta}>Nombre del quejoso</label>
            <input id="quejoso" name="quejoso" required className={campo}
                   placeholder="Nombre completo o razón social" />
          </div>
          <div>
            <label htmlFor="qtipo" className={etiqueta}>Persona</label>
            <select id="qtipo" name="quejoso_tipo" defaultValue="fisica" className={campo}>
              <option value="fisica">Física</option>
              <option value="moral">Moral</option>
            </select>
          </div>
          <div>
            <label htmlFor="promueve" className={etiqueta}>Promueve</label>
            <select id="promueve" name="promueve" defaultValue="por propio derecho" className={campo}>
              <option value="por propio derecho">Por propio derecho</option>
              <option value="por representante legal">Por representante legal</option>
              <option value="en términos del artículo 15 de la Ley de Amparo">
                En términos del art. 15 (persona ausente o impedida)
              </option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="dom" className={etiqueta}>Domicilio para oír notificaciones</label>
            <input id="dom" name="domicilio" className={campo} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="autz" className={etiqueta}>Autorizados (art. 12), separados por coma</label>
            <input id="autz" name="autorizados" className={campo} />
          </div>
        </div>
      </Bloque>

      {/* 2. Acto reclamado, con asesoría */}
      <Bloque numero="2" titulo="Qué se reclama">
        <div className="rounded-sm border border-aviso-borde bg-aviso-fondo px-3.5 py-2.5 mb-3">
          <p className="flex items-start gap-2 text-xs text-ambar leading-relaxed">
            <Info className="size-3.5 shrink-0 mt-0.5" />
            <span>
              Descríbalo como se lo contaría a un colega. ERIDU lo redactará con la precisión que
              pide el art. 108 fracción IV. Conviene decir: <strong>qué autoridad</strong>,{" "}
              <strong>qué ordena o niega</strong>, <strong>sobre qué o sobre quién</strong> y{" "}
              <strong>desde cuándo</strong>. Si es una omisión, dígalo: más de la mitad de las
              demandas reclaman omisiones.
            </span>
          </p>
        </div>

        <label htmlFor="acto" className={etiqueta}>Acto reclamado</label>
        <textarea id="acto" name="acto_reclamado" rows={4} required className={area}
                  placeholder="La Dirección de Movilidad ordenó retirar de la circulación 18 unidades y nos impuso una multa de $487,300.00, sin habernos dado audiencia previa…" />

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="materia" className={etiqueta}>Materia</label>
            <select id="materia" name="materia" defaultValue="" className={campo}>
              <option value="">Que ERIDU la deduzca</option>
              <option value="administrativa">Administrativa</option>
              <option value="laboral">Laboral</option>
              <option value="penal">Penal</option>
              <option value="civil">Civil o mercantil</option>
              <option value="familiar">Familiar</option>
              <option value="agraria">Agraria</option>
            </select>
          </div>
          <div>
            <label htmlFor="conoc" className={etiqueta}>Cómo y cuándo lo conoció</label>
            <input id="conoc" name="fecha_conocimiento" className={campo}
                   placeholder="Notificado el 5 de diciembre de 2026" />
          </div>
        </div>
        <p className="mt-1.5 text-xs text-tenue">
          ERIDU <strong>no calcula la oportunidad</strong> ni afirma que la demanda está en tiempo.
          Para contar el plazo está el módulo de Plazos, y el cómputo lo confirma usted.
        </p>
      </Bloque>

      {/* 3. Autoridades */}
      <Bloque numero="3" titulo="Autoridades responsables">
        <p className="text-xs text-tenue leading-relaxed mb-3">
          Distinga la que <strong>ordena</strong> de la que <strong>ejecuta</strong> (art. 108
          fr. III). Precisar las autoridades es la observación más frecuente en las demandas
          revisadas: apareció en 43 de 99.
        </p>
        <div className="space-y-2">
          {autoridades.map((a, i) => (
            <div key={i} className="flex gap-2">
              <input
                className={campo + " flex-1"}
                aria-label={`Autoridad responsable ${i + 1}: denominación del cargo`}
                placeholder="Denominación completa del cargo"
                value={a.nombre}
                onChange={(e) => {
                  const n = [...autoridades];
                  n[i] = { ...n[i], nombre: e.target.value };
                  setAutoridades(n);
                }}
              />
              <select
                className={campo + " w-36 shrink-0"}
                value={a.naturaleza}
                onChange={(e) => {
                  const n = [...autoridades];
                  n[i] = { ...n[i], naturaleza: e.target.value };
                  setAutoridades(n);
                }}
              >
                <option value="ordenadora">Ordenadora</option>
                <option value="ejecutora">Ejecutora</option>
                <option value="no_precisa">No precisa</option>
              </select>
              {autoridades.length > 1 && (
                <button type="button" aria-label="Quitar"
                        onClick={() => setAutoridades(autoridades.filter((_, j) => j !== i))}
                        className="shrink-0 px-2 text-tenue hover:text-rojo">
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button"
                onClick={() => setAutoridades([...autoridades, { nombre: "", naturaleza: "ejecutora" }])}
                className="mt-2 inline-flex items-center gap-1.5 text-sm text-abeto-claro hover:underline underline-offset-2">
          <Plus className="size-4" />
          Agregar otra autoridad
        </button>
      </Bloque>

      {/* 4. Tercero */}
      <Bloque numero="4" titulo="Tercero interesado">
        <p className="text-xs text-tenue leading-relaxed mb-3">
          Es la observación número uno en las demandas revisadas: apareció en 56 de 99. Si no hay,
          hay que decirlo bajo protesta, no callarlo.
        </p>
        <label className="flex items-center gap-2 text-sm text-tinta">
          <input type="checkbox" name="tercero_sin" className="size-4"
                 checked={sinTercero} onChange={(e) => setSinTercero(e.target.checked)} />
          Bajo protesta de decir verdad, no tengo conocimiento de que exista
        </label>
        {!sinTercero && (
          <div className="mt-3">
            <label htmlFor="tercero" className={etiqueta}>Nombre y domicilio del tercero</label>
            <input id="tercero" name="tercero" className={campo} />
          </div>
        )}
      </Bloque>

      {/* 5. Antecedentes */}
      <Bloque numero="5" titulo="Antecedentes">
        <p className="text-xs text-tenue leading-relaxed mb-3">
          Lo que pasó, en orden. Se manifestarán bajo protesta de decir verdad (art. 108 fr. V).
          ERIDU los ordenará en hechos numerados, <strong>solo con lo que usted escriba</strong>.
        </p>
        <textarea name="antecedentes" rows={5} className={area}
                  placeholder="El 2 de diciembre la autoridad emitió el oficio… El 5 nos lo notificaron… Nunca se nos citó a audiencia…" />
      </Bloque>

      {/* 6. Suspensión */}
      <Bloque numero="6" titulo="Suspensión">
        <label className="flex items-center gap-2 text-sm text-tinta">
          <input type="checkbox" name="pide_suspension" className="size-4"
                 checked={suspension} onChange={(e) => setSuspension(e.target.checked)} />
          Se solicita la suspensión del acto reclamado
        </label>
        {suspension && (
          <div className="mt-3">
            <label htmlFor="efectos" className={etiqueta}>Efectos concretos que se piden</label>
            <textarea id="efectos" name="efectos_suspension" rows={2} className={area}
                      placeholder="Que las cosas se mantengan en el estado que guardan y no se ejecute el retiro ni la inmovilización…" />
            <p className="mt-1.5 text-xs text-tenue">
              Pedir efectos concretos distingue una suspensión bien pedida de una genérica.
            </p>
          </div>
        )}
      </Bloque>

      {/* 7. Expediente */}
      <Bloque numero="7" titulo="Expediente (opcional)">
        <select name="asunto_id" defaultValue="" className={campo}>
          <option value="">Sin asociar a un expediente</option>
          {asuntos.map((a) => (
            <option key={a.id} value={a.id}>{a.clave} — {a.caratula.slice(0, 54)}</option>
          ))}
        </select>
      </Bloque>

      {estado.error && (
        <p role="alert" className="rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo">
          {estado.error}
        </p>
      )}

      <div className="rounded-sm border border-borde bg-superficie px-5 py-4">
        <button type="submit" disabled={enviando}
                className="h-11 w-full sm:w-auto px-6 rounded-sm bg-abeto text-sm font-medium text-white
                           transition-colors hover:bg-abeto-claro disabled:opacity-60
                           inline-flex items-center justify-center gap-2">
          <Gavel className="size-4" />
          {enviando ? "Redactando el borrador…" : "Construir la demanda"}
        </button>
        <p className="mt-2 text-xs text-tenue leading-relaxed">
          {enviando
            ? "Clasificando el asunto y redactando. Toma unos segundos."
            : "ERIDU entrega un borrador para su revisión y firma. Cada precepto sale marcado para que usted confirme su pertinencia."}
        </p>
      </div>
    </form>
  );
}

function Bloque({
  numero,
  titulo,
  children,
}: {
  numero: string;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
      <h2 className="serif text-xl text-tinta flex items-baseline gap-2.5">
        <span className="text-sm text-oro-texto tabular-nums">{numero}</span>
        {titulo}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
