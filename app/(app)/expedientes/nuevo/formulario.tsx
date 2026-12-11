"use client";

import { useActionState, useState } from "react";
import { FolderPlus, UserPlus } from "lucide-react";
import { crearExpediente, type EstadoExpediente } from "../acciones";

const INICIAL: EstadoExpediente = {};

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const area =
  "w-full rounded-sm border border-borde bg-white px-3 py-2 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Formulario({
  clientes,
}: {
  clientes: { id: string; nombre: string; tiene_portal: boolean }[];
}) {
  const [nuevoCliente, setNuevoCliente] = useState(clientes.length === 0);
  const [estado, enviar, enviando] = useActionState(crearExpediente, INICIAL);

  return (
    <form action={enviar} className="mt-6 space-y-7">
      {/* ─── Cliente ─── */}
      <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="serif text-xl text-tinta">De quién es el asunto</h2>
        <p className="mt-1 text-xs text-tenue leading-relaxed">
          El expediente queda asociado al cliente. Si el cliente tiene portal, verá este asunto
          —y solo este— al entrar.
        </p>

        {!nuevoCliente ? (
          <div className="mt-3">
            <label htmlFor="cliente" className={etiqueta}>
              Cliente
            </label>
            <select id="cliente" name="cliente_id" className={campo} required>
              <option value="">Elija el cliente…</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                  {c.tiene_portal ? " · con portal" : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setNuevoCliente(true)}
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-abeto-claro hover:underline underline-offset-2"
            >
              <UserPlus className="size-4" />
              Es un cliente nuevo
            </button>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="cnom" className={etiqueta}>
                Nombre o razón social
              </label>
              <input id="cnom" name="cliente_nuevo" required className={campo} />
            </div>
            <div>
              <label htmlFor="ctipo" className={etiqueta}>
                Tipo
              </label>
              <select id="ctipo" name="cliente_tipo" defaultValue="fisica" className={campo}>
                <option value="fisica">Persona física</option>
                <option value="moral">Persona moral</option>
              </select>
            </div>
            <div>
              <label htmlFor="crfc" className={etiqueta}>
                RFC (opcional)
              </label>
              <input id="crfc" name="cliente_rfc" className={campo} />
            </div>
            <div>
              <label htmlFor="ccorreo" className={etiqueta}>
                Correo (opcional)
              </label>
              <input id="ccorreo" name="cliente_correo" type="email" className={campo} />
            </div>
            <div>
              <label htmlFor="ctel" className={etiqueta}>
                Teléfono (opcional)
              </label>
              <input id="ctel" name="cliente_telefono" className={campo} />
            </div>
            {clientes.length > 0 && (
              <button
                type="button"
                onClick={() => setNuevoCliente(false)}
                className="sm:col-span-2 text-left text-sm text-abeto-claro hover:underline underline-offset-2"
              >
                ← Mejor elijo uno de los que ya están
              </button>
            )}
          </div>
        )}
      </section>

      {/* ─── El asunto ─── */}
      <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="serif text-xl text-tinta">El asunto</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="caratula" className={etiqueta}>
              Carátula
            </label>
            <input
              id="caratula"
              name="caratula"
              required
              className={campo}
              placeholder="Quién contra quién, y por qué"
            />
            <p className="mt-1 text-xs text-tenue">
              La clave interna (ER-2026-015) la pone ERIDU sola.
            </p>
          </div>

          <div>
            <label htmlFor="tipo" className={etiqueta}>
              Tipo
            </label>
            <select id="tipo" name="tipo" defaultValue="JA" required className={campo}>
              <option value="JA">Juicio de amparo indirecto</option>
              <option value="AD">Amparo directo</option>
              <option value="AR">Amparo en revisión</option>
              <option value="ADR">Amparo directo en revisión</option>
              <option value="INC">Incidente de suspensión</option>
              <option value="QUEJA">Queja</option>
              <option value="CV">Cuaderno varios</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>

          <div>
            <label htmlFor="materia" className={etiqueta}>
              Materia
            </label>
            <select id="materia" name="materia" defaultValue="" className={campo}>
              <option value="">Sin precisar</option>
              <option value="comun">Común</option>
              <option value="administrativa">Administrativa</option>
              <option value="civil">Civil</option>
              <option value="penal">Penal</option>
              <option value="laboral">Laboral</option>
              <option value="familiar">Familiar</option>
              <option value="agraria">Agraria</option>
              <option value="constitucional">Constitucional</option>
            </select>
          </div>

          <div>
            <label htmlFor="organo" className={etiqueta}>
              Órgano (si ya se sabe)
            </label>
            <input
              id="organo"
              name="organo"
              className={campo}
              placeholder="Juzgado de Distrito en turno"
            />
          </div>

          <div>
            <label htmlFor="numexp" className={etiqueta}>
              Número de expediente
            </label>
            <input id="numexp" name="numero_expediente" className={campo} placeholder="1786/2026" />
            <p className="mt-1 text-xs text-tenue">Déjelo vacío si aún no se presenta.</p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="acto" className={etiqueta}>
              Acto reclamado
            </label>
            <textarea id="acto" name="acto_reclamado" rows={2} className={area} />
          </div>

          <div>
            <label htmlFor="fpres" className={etiqueta}>
              Fecha de presentación (si ya se presentó)
            </label>
            <input id="fpres" name="fecha_presentacion" type="date" className={campo} />
          </div>
        </div>
      </section>

      {/* ─── Partes ─── */}
      <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
        <h2 className="serif text-xl text-tinta">Partes</h2>
        <p className="mt-1 text-xs text-tenue">
          Las que ya se conozcan. Se pueden agregar más después, y el análisis de documentos
          también las propone.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="quejoso" className={etiqueta}>
              Quejoso
            </label>
            <input id="quejoso" name="quejoso" className={campo} />
          </div>
          <div>
            <label htmlFor="ord" className={etiqueta}>
              Autoridad ordenadora
            </label>
            <input id="ord" name="autoridad_ordenadora" className={campo} />
          </div>
          <div>
            <label htmlFor="eje" className={etiqueta}>
              Autoridad ejecutora
            </label>
            <input id="eje" name="autoridad_ejecutora" className={campo} />
          </div>
        </div>
      </section>

      {estado.error && (
        <p role="alert" className="rounded-sm border border-error-borde bg-error-fondo px-4 py-3 text-sm text-rojo">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 w-full sm:w-auto px-6 rounded-sm bg-abeto text-sm font-medium text-white
                   transition-colors hover:bg-abeto-claro disabled:opacity-60
                   inline-flex items-center justify-center gap-2"
      >
        <FolderPlus className="size-4" />
        {enviando ? "Creando…" : "Crear expediente"}
      </button>
    </form>
  );
}
