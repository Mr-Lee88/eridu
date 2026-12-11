import Link from "next/link";
import { TrendingUp, AlertTriangle, Scale, BookOpen, Search } from "lucide-react";

/**
 * Lo que hicieron 99 demandas reales del mismo tipo.
 *
 * QUÉ ES Y QUÉ NO ES, y la distinción no es de matiz:
 * dice «9 de 39 demandas invocaron el artículo 17», no «usted debe invocar el
 * artículo 17». Lo primero orienta; lo segundo sustituiría el criterio del
 * abogado, que es justo lo que ERIDU no hace.
 *
 * La jurisprudencia que aparece la citaron los promoventes y NO está
 * verificada: por eso se manda a cotejarla en Jurisprudencia y tesis, por su
 * registro digital.
 */

type Conteo = { valor: string; veces: number };

export type Patron = {
  clave: string;
  nombre: string;
  demandas: number;
  piden_suspension: number | null;
  suspension_de_plano: number | null;
  actos_omisivos: number | null;
  incompetencia_previa: number | null;
  preceptos: Conteo[];
  temas_conceptos: Conteo[];
  jurisprudencia_citada: Conteo[];
};

export function PatronDemanda({
  patron,
  totalCorpus,
  advertencias,
}: {
  patron: Patron;
  totalCorpus: number;
  advertencias: string[];
}) {
  const pct = (n: number | null) =>
    n === null || !patron.demandas ? "—" : `${Math.round((n / patron.demandas) * 100)}%`;

  return (
    <section className="rounded-sm border border-borde bg-superficie px-5 py-4">
      <header className="flex items-start gap-2.5">
        <TrendingUp className="size-5 text-oro-texto shrink-0 mt-0.5" />
        <div>
          <h2 className="serif text-xl text-tinta leading-snug">
            Qué hicieron demandas parecidas
          </h2>
          <p className="mt-1 text-xs text-tenue leading-relaxed">
            <strong>{patron.demandas}</strong> de <strong>{totalCorpus}</strong> demandas de
            amparo indirecto reales entran en «{patron.nombre}». Esto es{" "}
            <strong>estadística de lo que otros hicieron</strong>, no derecho: orienta su
            redacción, no la sustituye.
          </p>
        </div>
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Cifra
          etiqueta="Piden suspensión"
          valor={`${patron.piden_suspension ?? 0} de ${patron.demandas}`}
          pie={pct(patron.piden_suspension)}
        />
        <Cifra
          etiqueta="Actos omisivos"
          valor={`${patron.actos_omisivos ?? 0} de ${patron.demandas}`}
          pie={pct(patron.actos_omisivos)}
        />
        <Cifra
          etiqueta="Incompetencia previa"
          valor={`${patron.incompetencia_previa ?? 0} de ${patron.demandas}`}
          pie={pct(patron.incompetencia_previa)}
        />
      </div>

      {patron.suspension_de_plano ? (
        <p className="mt-3 flex items-start gap-2 rounded-sm border border-aviso-borde bg-aviso-fondo px-3 py-2 text-xs text-ambar leading-relaxed">
          <Scale className="size-3.5 shrink-0 mt-0.5" />
          <span>
            <strong>{patron.suspension_de_plano}</strong> pidieron suspensión de plano (art. 126).
            Solo procede en actos de especial gravedad: valórelo antes de invocarla.
          </span>
        </p>
      ) : null}

      <Lista
        titulo="Preceptos que más se invocaron"
        icono={BookOpen}
        items={patron.preceptos}
        total={patron.demandas}
      />

      <Lista
        titulo="Temas de los conceptos de violación"
        icono={Scale}
        items={patron.temas_conceptos}
        total={patron.demandas}
        nota="Son los temas que aparecieron, no un argumento redactado. Los conceptos de violación los escribe usted."
      />

      {patron.jurisprudencia_citada?.length > 0 && (
        <Lista
          titulo="Jurisprudencia que citaron los promoventes"
          icono={AlertTriangle}
          items={patron.jurisprudencia_citada}
          total={patron.demandas}
          nota="SIN VERIFICAR. Es lo que otros citaron, no lo que la Corte sostiene hoy. Cotéjela en Jurisprudencia y tesis por su registro digital antes de usarla."
          alerta
        />
      )}

      {advertencias.length > 0 && (
        <div className="mt-4 border-t border-borde pt-3">
          <p className="text-[11px] uppercase tracking-wider text-tenue">
            Advertencias del material
          </p>
          <ul className="mt-1.5 space-y-1">
            {advertencias.map((a) => (
              <li key={a} className="flex items-start gap-1.5 text-xs text-tenue leading-relaxed">
                <span className="text-oro-texto mt-0.5">·</span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Cifra({ etiqueta, valor, pie }: { etiqueta: string; valor: string; pie: string }) {
  return (
    <div className="rounded-sm border border-borde bg-white px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-tenue">{etiqueta}</p>
      <p className="mt-0.5 text-sm text-tinta tabular-nums">{valor}</p>
      <p className="text-xs text-oro-texto tabular-nums">{pie}</p>
    </div>
  );
}

function Lista({
  titulo,
  icono: Icono,
  items,
  total,
  nota,
  alerta,
}: {
  titulo: string;
  icono: React.ComponentType<{ className?: string }>;
  items: Conteo[];
  total: number;
  nota?: string;
  alerta?: boolean;
}) {
  if (!items?.length) return null;
  return (
    <div className="mt-4">
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-tenue">
        <Icono className={"size-3.5 " + (alerta ? "text-rojo" : "")} />
        {titulo}
      </p>
      <ul className="mt-2 space-y-1.5">
        {items.slice(0, 5).map((x) => {
          // Si la cita trae registro digital, se enlaza para comprobarla en el
          // acervo. Es el unico modo honesto de usar una cita sin verificar:
          // ponerla a un clic de su comprobacion.
          const registro = x.valor.match(/[Rr]egistro(?:\s+digital)?\s*:?\s*(\d{6,7})/)?.[1];
          return (
            <li key={x.valor} className="flex items-start gap-2.5 text-sm">
              <span className="shrink-0 rounded-sm bg-oro-tenue px-1.5 py-0.5 text-[11px] text-ambar tabular-nums">
                {x.veces}/{total}
              </span>
              <span className="text-tinta leading-snug">
                {x.valor}
                {registro && (
                  <Link
                    href={`/knowledge?q=${registro}`}
                    className="ml-1.5 inline-flex items-center gap-1 whitespace-nowrap text-xs
                               text-abeto-claro hover:underline underline-offset-2"
                  >
                    <Search className="size-3" />
                    comprobar {registro}
                  </Link>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {nota && (
        <p
          className={
            "mt-2 text-xs leading-relaxed " + (alerta ? "text-rojo font-medium" : "text-tenue")
          }
        >
          {nota}
        </p>
      )}
    </div>
  );
}
