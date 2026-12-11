"use server";

import { revalidatePath } from "next/cache";
import { requerirDespacho } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { contarPlazo } from "@/lib/plazos";

export type EstadoAgendar = { error?: string; ok?: string };

/**
 * Agenda un vencimiento calculado.
 *
 * La fecha entra como `vence_referencia`, NUNCA como confirmada: el computo lo
 * valida el abogado desde el expediente. Y se crea la anotacion en la agenda
 * apuntando al mismo plazo, para que las dos pantallas no puedan contradecirse.
 */
export async function agendarVencimiento(
  _previo: EstadoAgendar,
  datos: FormData,
): Promise<EstadoAgendar> {
  const perfil = await requerirDespacho();

  const asuntoId = String(datos.get("asunto_id") ?? "");
  const descripcion = String(datos.get("descripcion") ?? "").trim();
  const notificacion = String(datos.get("notificacion") ?? "");
  const dias = Number(datos.get("dias") ?? 0);
  const reglaId = String(datos.get("regla_id") ?? "") || null;
  const avisarDias = Number(datos.get("avisar_dias") ?? 3);

  if (!asuntoId) return { error: "Elija el expediente al que pertenece" };
  if (!descripcion) return { error: "Describa qué vence" };
  if (!notificacion || !dias) return { error: "Faltan la fecha de notificación o el plazo" };

  const computo = contarPlazo(notificacion, dias, false);
  if (!computo.vence) return { error: "No se pudo contar el plazo con esos datos" };

  const supabase = await crearClienteServidor();

  const { data: plazo, error: errPlazo } = await supabase
    .from("plazo")
    .insert({
      asunto_id: asuntoId,
      regla_id: reglaId,
      descripcion,
      dias,
      fecha_notificacion: notificacion,
      fecha_inicio: notificacion,
      vence_referencia: computo.vence,
      computo: { pasos: computo.pasos, advertencias: computo.advertencias },
    })
    .select("id")
    .single();

  if (errPlazo || !plazo) return { error: `No se pudo guardar: ${errPlazo?.message}` };

  const { error: errNota } = await supabase.from("anotacion").insert({
    titulo: descripcion,
    detalle: `Vencimiento calculado: ${dias} días hábiles desde la notificación del ${notificacion}. Referencia sin confirmar.`,
    fecha: computo.vence,
    tipo: "vencimiento",
    asunto_id: asuntoId,
    plazo_id: plazo.id,
    avisar_dias: avisarDias,
    creada_por: perfil.id,
  });

  if (errNota) return { error: `Se guardó el plazo pero no la anotación: ${errNota.message}` };

  revalidatePath("/");
  revalidatePath("/agenda");
  revalidatePath("/plazos");
  return { ok: `Agendado para el ${computo.vence}. Queda como referencia hasta que lo confirme.` };
}

/** Confirma el cómputo. A partir de aquí la fecha deja de ser referencia. */
export async function confirmarPlazo(datos: FormData) {
  const perfil = await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  const fecha = String(datos.get("fecha") ?? "");
  if (!id || !fecha) return;

  const supabase = await crearClienteServidor();
  await supabase
    .from("plazo")
    .update({
      vence_confirmado: fecha,
      confirmado_por: perfil.id,
      confirmado_en: new Date().toISOString(),
    })
    .eq("id", id);

  revalidatePath("/");
  revalidatePath("/agenda");
}

/** Anotación libre en la agenda. */
export async function crearAnotacion(
  _previo: EstadoAgendar,
  datos: FormData,
): Promise<EstadoAgendar> {
  const perfil = await requerirDespacho();
  const titulo = String(datos.get("titulo") ?? "").trim();
  const fecha = String(datos.get("fecha") ?? "");
  if (!titulo) return { error: "Escriba de qué se trata" };
  if (!fecha) return { error: "Elija la fecha" };

  const asuntoId = String(datos.get("asunto_id") ?? "") || null;
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("anotacion").insert({
    titulo,
    detalle: String(datos.get("detalle") ?? "").trim() || null,
    fecha,
    hora: String(datos.get("hora") ?? "") || null,
    tipo: String(datos.get("tipo") ?? "nota"),
    asunto_id: asuntoId,
    avisar_dias: Number(datos.get("avisar_dias") ?? 3),
    visible_cliente: datos.get("visible_cliente") === "on",
    creada_por: perfil.id,
  });

  if (error) return { error: `No se pudo guardar: ${error.message}` };
  revalidatePath("/agenda");
  revalidatePath("/");
  return { ok: "Anotación agendada." };
}

/** Dar por atendida una anotación. */
export async function atenderAnotacion(datos: FormData) {
  await requerirDespacho();
  const id = String(datos.get("id") ?? "");
  if (!id) return;
  const supabase = await crearClienteServidor();
  await supabase.from("anotacion").update({ atendida_en: new Date().toISOString() }).eq("id", id);
  revalidatePath("/agenda");
  revalidatePath("/");
}
