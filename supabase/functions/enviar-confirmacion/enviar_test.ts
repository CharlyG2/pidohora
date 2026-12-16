// Pruebas del correo de confirmación sin conexión: deno test supabase/functions/enviar-confirmacion
import { assert, assertEquals, assertMatch, assertStringIncludes } from 'jsr:@std/assert@1';
import { asunto, fechaYHora, linksGestion, textoPlano, unirDireccion } from './datos.ts';
import { correoOculto, type Dependencias, procesar, type Reserva } from './enviar.ts';

const TOKEN = 'a'.repeat(64);
const NUEVO = 'b'.repeat(64);

const reserva: Reserva = {
  bookingId: 'r1',
  businessId: 'n1',
  negocio: 'Barbería Prueba',
  direccion: 'Av. Siempre Viva 123, Providencia',
  servicios: ['Corte', 'Barba'],
  profesional: 'Beto',
  inicio: '2026-12-22T13:30:00Z', // 10:30 en Santiago (verano, UTC-3)
  zonaHoraria: 'America/Santiago',
  idCorto: 'K7PQ4M',
  nombreCliente: 'Ana',
  correo: 'ana.prueba@gmail.com',
  tieneCuenta: false,
};

function falso(over: Partial<Dependencias> = {}) {
  const enviados: Parameters<Dependencias['enviarCorreo']>[0][] = [];
  const fallidos: string[] = [];
  let enCola = true;
  const deps: Dependencias = {
    sitio: 'https://charlyg2.github.io/pidohora/',
    reservaPorToken: (t) => Promise.resolve(t === TOKEN ? reserva : null),
    tomarAviso: () => {
      const id = enCola ? 'aviso-1' : null;
      enCola = false;
      return Promise.resolve(id);
    },
    nuevoToken: () => Promise.resolve(NUEVO),
    enviarCorreo: (m) => {
      enviados.push(m);
      return Promise.resolve({ id: 'resend-1' });
    },
    marcarFallido: (id) => {
      fallidos.push(id);
      return Promise.resolve();
    },
    ...over,
  };
  return { deps, enviados, fallidos };
}

Deno.test('fecha y hora salen en la zona del negocio', () => {
  const { fecha, hora } = fechaYHora(reserva.inicio, reserva.zonaHoraria);
  assertEquals(hora, '10:30');
  assertStringIncludes(fecha, '22 de diciembre');
  assertStringIncludes(fecha, 'martes');
});

Deno.test('los links llevan el código después de # y la acción en la dirección', () => {
  const l = linksGestion('https://charlyg2.github.io/pidohora/', NUEVO);
  assertEquals(l.editar, `https://charlyg2.github.io/pidohora/mi-reserva/?accion=editar#${NUEVO}`);
  assertEquals(l.cancelar, `https://charlyg2.github.io/pidohora/mi-reserva/?accion=cancelar#${NUEVO}`);
});

Deno.test('un código raro no se pone en un link', () => {
  let err = false;
  try {
    linksGestion('https://x', 'javascript:alert(1)');
  } catch {
    err = true;
  }
  assert(err);
});

Deno.test('el correo trae negocio, servicio, profesional, fecha, hora, ID y los botones Editar y Cancelar', async () => {
  const { deps, enviados } = falso();
  const r = await procesar(TOKEN, deps);
  assertEquals(r, { estado: 'enviado', correo: 'an•••@gmail.com' });
  assertEquals(enviados.length, 1);
  const m = enviados[0];
  assertEquals(m.para, 'ana.prueba@gmail.com');
  assertEquals(m.idempotencia, 'aviso-1');
  assertMatch(m.asunto, /Barbería Prueba.*10:30/);
  for (const parte of ['Barbería Prueba', 'Corte + Barba', 'Beto', '22 de diciembre', '10:30', 'K7PQ4M', '>Editar<', '>Cancelar<']) {
    assertStringIncludes(m.html, parte);
  }
  assertStringIncludes(m.html, `accion=editar#${NUEVO}`);
  assertStringIncludes(m.html, `accion=cancelar#${NUEVO}`);
  // El código con que la web pidió el correo no viaja en el correo: se usa uno nuevo.
  assert(!m.html.includes(TOKEN));
  assertStringIncludes(m.texto, 'ID de la reserva: K7PQ4M');
  assertEquals(asunto(reserva), m.asunto);
  assertStringIncludes(textoPlano({ ...reserva, linkEditar: 'e', linkCancelar: 'c', linkCrearCuenta: '' }), 'Profesional: Beto');
});

Deno.test('se envía una sola vez por reserva', async () => {
  const { deps, enviados } = falso();
  await procesar(TOKEN, deps);
  assertEquals(await procesar(TOKEN, deps), { estado: 'ya_enviado' });
  assertEquals(enviados.length, 1);
});

Deno.test('sin el código correcto no se envía nada', async () => {
  const { deps, enviados } = falso();
  assertEquals(await procesar('c'.repeat(64), deps), { estado: 'no_encontrada' });
  assertEquals(await procesar('no-es-un-codigo', deps), { estado: 'no_encontrada' });
  assertEquals(enviados.length, 0);
});

Deno.test('si la reserva no tiene correo, no se envía', async () => {
  const { deps, enviados } = falso({ reservaPorToken: () => Promise.resolve({ ...reserva, correo: null }) });
  assertEquals(await procesar(TOKEN, deps), { estado: 'sin_correo' });
  assertEquals(enviados.length, 0);
});

Deno.test('si Resend falla, el aviso queda como fallido y la web se entera', async () => {
  const { deps, fallidos } = falso({ enviarCorreo: () => Promise.reject(new Error('Resend 403: dominio sin verificar')) });
  const r = await procesar(TOKEN, deps);
  assertEquals(r.estado, 'error');
  assertEquals(fallidos, ['aviso-1']);
});

Deno.test('el correo se muestra oculto en la web', () => {
  assertEquals(correoOculto('ana.prueba@gmail.com'), 'an•••@gmail.com');
});

Deno.test('M-8: el correo invita a crear cuenta solo a quien no la tiene', async () => {
  const sin = falso();
  await procesar(TOKEN, sin.deps);
  assertStringIncludes(sin.enviados[0].html, 'Crea tu cuenta con este correo');
  assertStringIncludes(sin.enviados[0].html, '/entrar/?volver=%2Fmis-horas%2F');
  const con = falso({ reservaPorToken: () => Promise.resolve({ ...reserva, tieneCuenta: true }) });
  await procesar(TOKEN, con.deps);
  assert(!con.enviados[0].html.includes('Crea tu cuenta'));
  assert(!con.enviados[0].texto.includes('Crea tu cuenta'));
});

Deno.test('la comuna no se repite si la dirección ya la trae', () => {
  assertEquals(unirDireccion('Av. Providencia 1234, Providencia', 'Providencia'), 'Av. Providencia 1234, Providencia');
  assertEquals(unirDireccion('Irarrázaval 2500, ñuñoa', 'Ñuñoa'), 'Irarrázaval 2500, ñuñoa');
  assertEquals(unirDireccion('Av. Providencia 1234', 'Providencia'), 'Av. Providencia 1234, Providencia');
  assertEquals(unirDireccion('', 'Maipú'), 'Maipú');
  assertEquals(unirDireccion('Calle 1', null), 'Calle 1');
});
