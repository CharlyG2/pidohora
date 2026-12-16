// Lógica del envío, separada de la conexión real para poder probarla con datos falsos.
//
// Quién puede pedir el correo: solo quien tiene el código secreto de gestión que devolvió
// create_booking (lo tiene únicamente el navegador que hizo la reserva). El correo va SIEMPRE a la
// dirección guardada en la reserva, nunca a una que mande el navegador, y se envía una sola vez
// por reserva (se toma el aviso "booking_confirmed" que la base dejó en cola al crearla).

import { render } from '@react-email/components';
// @ts-types="@types/react"
import { createElement } from 'react';
import { CorreoConfirmacion } from './correo.tsx';
import { asunto, type DatosCorreo, linksGestion, textoPlano } from './datos.ts';

export type Reserva = {
  bookingId: string;
  businessId: string;
  negocio: string;
  direccion: string;
  servicios: string[];
  profesional: string;
  inicio: string;
  zonaHoraria: string;
  idCorto: string;
  nombreCliente: string;
  correo: string | null;
  /** La ficha del cliente pertenece a una cuenta real (no a un invitado). */
  tieneCuenta: boolean;
};

/** Lo que el envío necesita de afuera. En producción es Supabase (llave de servidor) y Resend. */
export interface Dependencias {
  /** Reserva cuyo código secreto es este (o null si no existe). */
  reservaPorToken(token: string): Promise<Reserva | null>;
  /** Marca como "enviado" el aviso en cola de esa reserva. Devuelve su id, o null si ya no estaba en cola. */
  tomarAviso(bookingId: string): Promise<string | null>;
  /** Un código de gestión nuevo, solo para los botones del correo. */
  nuevoToken(bookingId: string): Promise<string>;
  enviarCorreo(m: { para: string; asunto: string; html: string; texto: string; idempotencia: string }): Promise<{ id: string }>;
  marcarFallido(avisoId: string, error: string): Promise<void>;
  sitio: string;
}

export type Resultado =
  | { estado: 'enviado'; correo: string }
  | { estado: 'ya_enviado' }
  | { estado: 'sin_correo' }
  | { estado: 'no_encontrada' }
  | { estado: 'error'; mensaje: string };

/** "persona@gmail.com" → "pe•••@gmail.com", para mostrar en la web a dónde se envió sin exponer el correo. */
export function correoOculto(correo: string): string {
  const [usuario, dominio] = correo.split('@');
  return `${usuario.slice(0, 2)}•••@${dominio}`;
}

export async function procesar(token: string, deps: Dependencias): Promise<Resultado> {
  if (!/^[0-9a-f]{64}$/.test(token)) return { estado: 'no_encontrada' };
  const r = await deps.reservaPorToken(token);
  if (!r) return { estado: 'no_encontrada' };
  if (!r.correo) return { estado: 'sin_correo' };

  const avisoId = await deps.tomarAviso(r.bookingId);
  if (!avisoId) return { estado: 'ya_enviado' };

  try {
    const links = linksGestion(deps.sitio, await deps.nuevoToken(r.bookingId));
    const datos: DatosCorreo = {
      negocio: r.negocio,
      direccion: r.direccion,
      servicios: r.servicios,
      profesional: r.profesional,
      inicio: r.inicio,
      zonaHoraria: r.zonaHoraria,
      idCorto: r.idCorto,
      nombreCliente: r.nombreCliente,
      linkEditar: links.editar,
      linkCancelar: links.cancelar,
      linkCrearCuenta: r.tieneCuenta ? '' : links.crearCuenta,
    };
    const html = await render(createElement(CorreoConfirmacion, datos));
    await deps.enviarCorreo({ para: r.correo, asunto: asunto(datos), html, texto: textoPlano(datos), idempotencia: avisoId });
    return { estado: 'enviado', correo: correoOculto(r.correo) };
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e);
    await deps.marcarFallido(avisoId, mensaje.slice(0, 500));
    return { estado: 'error', mensaje };
  }
}
