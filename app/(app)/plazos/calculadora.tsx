"use client";

import { useActionState, useMemo, useState } from "react";
import { CalendarPlus, Check } from "lucide-react";
import { contarPlazo, enLetra } from "@/lib/plazos";
import { agendarVencimiento, type EstadoAgendar } from "./acciones";

const INICIAL: EstadoAgendar = {};

type Regla = {
  id: string;
  actuacion: string;
  plazo_dias: number | null;
  plazo_texto: string | null;
  desde: string;
  fundamento: string;
  grupo: string;
};

const campo =
  "h-10 w-full rounded-sm border border-borde bg-white px-3 text-sm text-tinta " +
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abeto-claro transition-colors focus:border-abeto-claro";
const etiqueta = "block text-[11px] uppercase tracking-wider text-tenue mb-1";

export function Calculadora({
  reglas,
  asuntos,
}: {
  reglas: Regla[];
  asuntos: { id: string; clave: string; caratula: string }[];
}) {
  const [reglaId, setReglaId] = useState("");
  const [notificacion, setNotificacion] = useState("");
  const [dias, setDias] = useState<number | "">("");
  const [estado, enviar, enviando] = useActionState(agendarVencimiento, INICIAL);

  const regla = reglas.find((r) => r.id === reglaId);
  const diasEfectivos = dias === "" ? (regla?.plazo_dias ?? 0) : Number(dias);

  const computo = useMemo(
    () =>
      notificacion && diasEfectivos
        ? contarPlazo(notificacion, diasEfectivos, false)
        : null,
    [notificacion, diasEfectivos],
  );

  return (
    <section className="rounded-sm border border-borde bg-superficie px-5 py-5">
      <h2 className="serif text-2xl text-tinta">Contar un plazo</h2>
      <p className="mt-1 text-sm text-tenue leading-relaxed">
        ERIDU cuenta y <strong>enseña cómo contó</strong>, día por día. La fecha que resulte
        nace como <strong>referencia</strong> hasta que usted la confirme.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label htmlFor="regla" className={etiqueta}>
            Actuación
          </label>
          <select
            id="regla"
            className={campo}
            value={reglaId}
            onChange={(e) => {
              setReglaId(e.target.value);
              setDias("");
            }}
          >
            <option value="">Elija la regla aplicable…</option>
            {reglas
              .filter((r) => r.plazo_dias)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.actuacion} — {r.plazo_texto} ({r.fundamento})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="notif" className={etiqueta}>
            Fecha de notificación
          </label>
          <input
            id="notif"
            type="date"
            className={campo}
            value={notificacion}
            onChange={(e) => setNotificacion(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="dias" className={etiqueta}>
            Días hábiles
          </label>
          <input
            id="dias"
            type="number"
            min={1}
            max={120}
            className={campo}
            placeholder={regla?.plazo_dias ? String(regla.plazo_dias) : "—"}
            value={dias}
            onChange={(e) => setDias(e.target.value === "" ? "" : Number(e.target.value))}
          />
        </div>

        {regla && (
          <div className="sm:col-span-1">
            <p className={etiqueta}>Desde cuándo</p>
            <p className="text-xs text-tinta leading-snug">{regla.desde}</p>
          </div>
        )}
      </div>

      {computo?.vence && (
        <>
          <div className="mt-5 rounded-sm referencia px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-ambar">
              Vence — referencia sin confirmar
            </p>
            <p className="serif mt-0.5 text-2xl text-tinta">{enLetra(computo.vence)}</p>
          </div>

          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-abeto-claro hover:underline underline-offset-2">
              Ver cómo se contó ({computo.pasos.length} días revisados)
            </summary>
            <ol className="mt-2 divide-y divide-borde rounded-sm border border-borde bg-white text-sm">
              {computo.pasos.map((p, i) => (
                <li
                  key={`${p.fecha}-${i}`}
                  className={"flex items-center gap-3 px-3 py-1.5 " + (p.habil ? "" : "opacity-60")}
                >
                  <span className="w-8 shrink-0 text-right text-xs tabular-nums text-ambar">
                    {p.cuenta ?? ""}
                  </span>
                  <span className="w-28 shrink-0 text-xs tabular-nums text-tinta">{p.fecha}</span>
                  <span className="flex-1 text-xs text-tenue">{p.etiqueta}</span>
                  {p.fundamento && (
                    <span className="shrink-0 text-[10px] text-abeto">{p.fundamento}</span>
                  )}
                </li>
              ))}
            </ol>
          </details>

          <ul className="mt-3 space-y-1">
            {computo.advertencias.map((a) => (
              <li key={a} className="flex items-start gap-1.5 text-xs text-ambar leading-relaxed">
                <span>·</span>
                {a}
              </li>
            ))}
          </ul>

          {/* ¿Lo agendamos? */}
          <form action={enviar} className="mt-5 border-t border-borde pt-4">
            <p className="text-sm font-medium text-tinta">¿Lo agendo para no perderlo de vista?</p>

            <input type="hidden" name="notificacion" value={notificacion} />
            <input type="hidden" name="dias" value={diasEfectivos} />
            <input type="hidden" name="regla_id" value={reglaId} />

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="asunto" className={etiqueta}>
                  Expediente
                </label>
                <select id="asunto" name="asunto_id" required className={campo}>
                  <option value="">Elija el expediente…</option>
                  {asuntos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.clave} — {a.caratula.slice(0, 54)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="avisar" className={etiqueta}>
                  Avisar con
                </label>
                <select id="avisar" name="avisar_dias" defaultValue="3" className={campo}>
                  <option value="0">El mismo día</option>
                  <option value="1">1 día antes</option>
                  <option value="3">3 días antes</option>
                  <option value="5">5 días antes</option>
                  <option value="10">10 días antes</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="desc" className={etiqueta}>
                  Qué vence
                </label>
                <input
                  id="desc"
                  name="descripcion"
                  required
                  defaultValue={regla?.actuacion ?? ""}
                  className={campo}
                />
              </div>
            </div>

            {estado.error && (
              <p role="alert" className="mt-3 text-sm text-rojo">
                {estado.error}
              </p>
            )}
            {estado.ok && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-verde">
                <Check className="size-4" />
                {estado.ok}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="mt-4 h-10 px-5 rounded-sm bg-abeto text-sm font-medium text-white
                         transition-colors hover:bg-abeto-claro disabled:opacity-60
                         inline-flex items-center gap-2"
            >
              <CalendarPlus className="size-4" />
              {enviando ? "Agendando…" : "Agendar el vencimiento"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
