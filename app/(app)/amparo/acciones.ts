"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { construirBorrador, type Intake, type Autoridad, type PatronCategoria } from "@/lib/openrouter/construir-demanda";
import { anotarLlamada } from "@/lib/openrouter/bitacora";

export type EstadoDemanda = { error?: string };

/** Las autoridades llegan como lineas: «nombre | ordenadora». */
function leerAutoridades(crudo: string): Autoridad[] {
  return crudo
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [nombre, nat] = l.split("|").map((x) => x.trim());
      const naturaleza =
        nat === "ejecutora" ? "ejecutora" : nat === "ordenadora" ? "ordenadora" : "no_precisa";
      return { nombre, naturaleza } as Autoridad;
    });
}

export async function construirDemanda(
  _previo: EstadoDemanda,
  datos: FormData,
): Promise<EstadoDemanda> {
  const perfil = await requerirDespacho();

  const quejoso = String(datos.get("quejoso") ?? "").trim();
  const acto = String(datos.get("acto_reclamado") ?? "").trim();
  const autoridades = leerAutoridades(String(datos.get("autoridades") ?? ""));

  if (!quejoso) return { error: "Falta el nombre del quejoso" };
  if (acto.length < 25) {
    return { error: "Describa el acto reclamado con más detalle: qué autoridad, qué ordena y sobre qué" };
  }
  if (!autoridades.length) return { error: "Señale al menos una autoridad responsable" };

  const intake: Intake = {
    quejoso,
    quejoso_tipo: String(datos.get("quejoso_tipo") ?? "fisica") === "moral" ? "moral" : "fisica",
    promueve: String(datos.get("promueve") ?? "por propio derecho"),
    domicilio_notificaciones: String(datos.get("domicilio") ?? "").trim(),
    autorizados: String(datos.get("autorizados") ?? "").trim(),
    autoridades,
    tercero: String(datos.get("tercero") ?? "").trim(),
    tercero_sin: datos.get("tercero_sin") === "on",
    acto_reclamado: acto,
    antecedentes: String(datos.get("antecedentes") ?? "").trim(),
    fecha_conocimiento: String(datos.get("fecha_conocimiento") ?? "").trim(),
    pide_suspension: datos.get("pide_suspension") === "on",
    efectos_suspension: String(datos.get("efectos_suspension") ?? "").trim(),
    materia: String(datos.get("materia") ?? "").trim(),
  };

  const supabase = await crearClienteServidor();

  // Los cimientos: lo que hicieron 99 demandas reales.
  const { data: patrones } = await supabase
    .from("patron_demanda")
    .select("clave, nombre, demandas, piden_suspension, preceptos, temas_conceptos, actos_tipicos")
    .eq("es_global", false)
    .order("demandas", { ascending: false });

  let borrador;
  const t0 = Date.now();
  try {
    borrador = await construirBorrador(intake, (patrones ?? []) as unknown as PatronCategoria[]);
    await anotarLlamada({
      tarea: "redactar_demanda", modelo: borrador.modelo, ms: Date.now() - t0,
      perfilId: perfil.id,
    });
  } catch (e) {
    await anotarLlamada({
      tarea: "redactar_demanda", modelo: "(sin respuesta)", ms: Date.now() - t0,
      exito: false, error: (e as Error).message.slice(0, 300), perfilId: perfil.id,
    });
    return { error: `No se pudo redactar el borrador: ${(e as Error).message}` };
  }

  const asuntoId = String(datos.get("asunto_id") ?? "").trim() || null;

  const { data: demanda, error } = await supabase
    .from("demanda")
    .insert({
      asunto_id: asuntoId,
      titulo: `Demanda de amparo — ${quejoso}`,
      intake,
      secciones: {
        acto_redactado: borrador.acto_redactado,
        antecedentes: borrador.antecedentes,
        conceptos: borrador.conceptos,
        suspension: borrador.suspension,
        categoria: borrador.categoria,
        categoria_razon: borrador.categoria_razon,
        faltantes: borrador.faltantes,
      },
      preceptos: borrador.preceptos,
      modelo: borrador.modelo,
      generada_en: new Date().toISOString(),
      creada_por: perfil.id,
    })
    .select("id")
    .single();

  if (error || !demanda) return { error: `No se pudo guardar: ${error?.message}` };

  revalidatePath("/amparo");
  redirect(`/amparo/demanda/${demanda.id}`);
}

/** Marca la demanda como revisada por el abogado. */
export async function marcarRevisada(datos: FormData) {
  const perfil = await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  if (!id) return;
  const supabase = await crearClienteServidor();
  await supabase
    .from("demanda")
    .update({ estado: "revisada", revisada_por: perfil.id, revisada_en: new Date().toISOString() })
    .eq("id", id);
  revalidatePath(`/amparo/demanda/${id}`);
}
