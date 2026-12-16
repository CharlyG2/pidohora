// Plantilla del correo de confirmación (React Email). Diseño PROVISIONAL con los colores del design
// system (botón #D63F35, carbón #1F1F24, fondo #FAF7F5, coral solo en el logo). Textos y diseño
// finales los entrega Charles.

import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from '@react-email/components';
import { type DatosCorreo, fechaYHora } from './datos.ts';

const c = {
  coral: '#FF5A4E',
  boton: '#D63F35',
  carbon: '#1F1F24',
  fondo: '#FAF7F5',
  suave: '#6B6B73',
  borde: '#ECE6E2',
};

const fuente = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function Fila({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <tr>
      <td style={{ padding: '6px 0', color: c.suave, fontSize: 14, width: 120, verticalAlign: 'top' }}>{nombre}</td>
      <td style={{ padding: '6px 0', color: c.carbon, fontSize: 15, fontWeight: 600 }}>{valor}</td>
    </tr>
  );
}

export function CorreoConfirmacion(d: DatosCorreo) {
  const { fecha, hora } = fechaYHora(d.inicio, d.zonaHoraria);
  return (
    <Html lang="es">
      <Head />
      <Preview>{`${d.negocio}: ${fecha}, ${hora}. ID ${d.idCorto}`}</Preview>
      <Body style={{ backgroundColor: c.fondo, fontFamily: fuente, margin: 0, padding: '24px 0' }}>
        <Container style={{ maxWidth: 520, margin: '0 auto', padding: '0 16px' }}>
          <Text style={{ fontSize: 22, fontWeight: 800, color: c.coral, margin: '0 0 16px' }}>PidoHora</Text>
          <Section style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: '28px 24px', border: `1px solid ${c.borde}` }}>
            <Heading as="h1" style={{ fontSize: 22, color: c.carbon, margin: '0 0 8px' }}>
              ¡Listo, tu hora está confirmada!
            </Heading>
            <Text style={{ fontSize: 15, color: c.carbon, margin: '0 0 16px' }}>Hola {d.nombreCliente}, estos son los datos de tu reserva:</Text>
            <table role="presentation" cellPadding={0} cellSpacing={0} style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <Fila nombre="Negocio" valor={d.negocio} />
                {d.direccion ? <Fila nombre="Dirección" valor={d.direccion} /> : null}
                <Fila nombre="Servicio" valor={d.servicios.join(' + ')} />
                <Fila nombre="Profesional" valor={d.profesional} />
                <Fila nombre="Fecha" valor={fecha} />
                <Fila nombre="Hora" valor={hora} />
              </tbody>
            </table>
            <Section style={{ backgroundColor: c.fondo, borderRadius: 12, padding: '12px 16px', margin: '20px 0 0', textAlign: 'center' }}>
              <Text style={{ fontSize: 13, color: c.suave, margin: 0 }}>ID de la reserva</Text>
              <Text style={{ fontSize: 26, fontWeight: 800, letterSpacing: 4, color: c.carbon, margin: '4px 0 0', fontFamily: 'Menlo, Consolas, monospace' }}>
                {d.idCorto}
              </Text>
              <Text style={{ fontSize: 12, color: c.suave, margin: '4px 0 0' }}>Si llamas al negocio, dales este código.</Text>
            </Section>
            <Section style={{ margin: '24px 0 0', textAlign: 'center' }}>
              <Button
                href={d.linkEditar}
                style={{ backgroundColor: c.boton, color: '#FFFFFF', fontSize: 15, fontWeight: 700, borderRadius: 999, padding: '12px 28px', margin: '0 6px 8px' }}
              >
                Editar
              </Button>
              <Button
                href={d.linkCancelar}
                style={{ backgroundColor: '#FFFFFF', color: c.carbon, fontSize: 15, fontWeight: 700, borderRadius: 999, padding: '11px 27px', border: `1px solid ${c.carbon}`, margin: '0 6px 8px' }}
              >
                Cancelar
              </Button>
            </Section>
            {d.linkCrearCuenta ? (
              <Text style={{ fontSize: 14, color: c.carbon, margin: '20px 0 0', textAlign: 'center' }}>
                ¿Quieres ver todas tus horas en un solo lugar?{' '}
                <a href={d.linkCrearCuenta} style={{ color: c.boton, fontWeight: 700 }}>
                  Crea tu cuenta con este correo
                </a>
                . Es opcional y no necesitas contraseña.
              </Text>
            ) : null}
          </Section>
          <Hr style={{ borderColor: c.borde, margin: '24px 0 12px' }} />
          <Text style={{ fontSize: 12, color: c.suave, margin: 0, textAlign: 'center' }}>
            Recibes este correo porque reservaste una hora con PidoHora. No lo reenvíes: los botones permiten cambiar o cancelar tu reserva.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
