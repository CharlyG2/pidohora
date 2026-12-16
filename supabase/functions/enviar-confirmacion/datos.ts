// Datos del correo de confirmación (pedido del 16-12-2026, C-1), separados del envío para poder
// probarlos sin conexión: formato de fecha y hora en la zona del negocio, links de Editar y Cancelar.

export type DatosCorreo = {
  negocio: string;
  direccion: string;
  servicios: string[];
  profesional: string;
  /** Fecha y hora de inicio (ISO). Se muestra en la zona horaria del negocio. */
  inicio: string;
  zonaHoraria: string;
  idCorto: string;
  nombreCliente: string;
  linkEditar: string;
  linkCancelar: string;
  /** M-8: link para crear la cuenta con el mismo correo. Vacío si la persona ya tiene cuenta. */
  linkCrearCuenta: string;
};

/** "martes 22 de diciembre" y "10:30", en la hora del negocio (no la del servidor). */
export function fechaYHora(inicioIso: string, zonaHoraria: string): { fecha: string; hora: string } {
  const d = new Date(inicioIso);
  const fecha = new Intl.DateTimeFormat('es-CL', { timeZone: zonaHoraria, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  const hora = new Intl.DateTimeFormat('es-CL', { timeZone: zonaHoraria, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  return { fecha, hora };
}

/**
 * Links del correo. El código secreto va después de "#": el navegador nunca lo envía a un servidor
 * (ni al de la web ni a quien registre visitas). "accion" solo abre el paso correspondiente en la
 * página; cancelar siempre pide confirmar con un botón, así un antivirus que abra el link no cancela nada.
 */
export function linksGestion(sitio: string, token: string): { editar: string; cancelar: string; crearCuenta: string } {
  if (!/^[0-9a-f]{64}$/.test(token)) throw new Error('Código de gestión inválido');
  const base = sitio.replace(/\/+$/, '');
  return {
    editar: `${base}/mi-reserva/?accion=editar#${token}`,
    cancelar: `${base}/mi-reserva/?accion=cancelar#${token}`,
    crearCuenta: `${base}/entrar/?volver=%2Fmis-horas%2F`,
  };
}

/** "Av. Providencia 1234" + "Providencia". Si la dirección ya trae la comuna, no se repite. */
export function unirDireccion(direccion?: string | null, comuna?: string | null): string {
  const d = (direccion ?? '').trim();
  const c = (comuna ?? '').trim();
  if (!c) return d;
  if (!d) return c;
  const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const partes = d.split(',').map((x) => sinTildes(x.trim()));
  return partes.includes(sinTildes(c)) ? d : `${d}, ${c}`;
}

/** El asunto del correo. */
export function asunto(d: Pick<DatosCorreo, 'negocio' | 'inicio' | 'zonaHoraria'>): string {
  const { fecha, hora } = fechaYHora(d.inicio, d.zonaHoraria);
  return `Tu hora en ${d.negocio} está confirmada: ${fecha}, ${hora}`;
}

/** Versión en texto simple (para quien no ve HTML y para que el correo no parezca spam). */
export function textoPlano(d: DatosCorreo): string {
  const { fecha, hora } = fechaYHora(d.inicio, d.zonaHoraria);
  return [
    `Hola ${d.nombreCliente}, tu hora está confirmada.`,
    '',
    `Negocio: ${d.negocio}`,
    d.direccion ? `Dirección: ${d.direccion}` : null,
    `Servicio: ${d.servicios.join(' + ')}`,
    `Profesional: ${d.profesional}`,
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    `ID de la reserva: ${d.idCorto}`,
    '',
    `Cambiar la hora: ${d.linkEditar}`,
    `Cancelar: ${d.linkCancelar}`,
    '',
    d.linkCrearCuenta ? `¿Quieres ver todas tus horas en un solo lugar? Crea tu cuenta con este correo: ${d.linkCrearCuenta}` : null,
    d.linkCrearCuenta ? '' : null,
    'PidoHora',
  ]
    .filter((l) => l !== null)
    .join('\n');
}
