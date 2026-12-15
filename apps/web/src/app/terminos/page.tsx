import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

// BORRADOR (15-12-2026), copiado del borrador de Notion "Términos y Condiciones (borrador)".
// No es asesoría legal: lo revisa un abogado antes del piloto. Lo marcado "Por confirmar" lo decide Charles
// o el abogado; se deja visible a propósito para no inventar datos (razón social, plazos, topes).
const EMAIL = 'hola@pidohora.cl';

export const metadata: Metadata = {
  title: 'Términos y Condiciones',
  description: 'Las reglas para usar PidoHora: reservas, negocios, saldo de WhatsApp, abonos y datos personales.',
};

function Tbd({ children }: { children: ReactNode }) {
  return <mark className="tbd">Por confirmar: {children}</mark>;
}
const Mail = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;

export default function Page() {
  return (
    <div className="container page narrow">
      <article className="card legal">
        <header>
          <p className="eyebrow">Términos</p>
          <h1 className="h1">Términos y Condiciones de PidoHora</h1>
          <p className="muted legal-note small">
            Borrador de la versión de prueba. Lo revisará un abogado y la versión final se publicará antes de abrir PidoHora a
            negocios reales. Lo marcado &quot;Por confirmar&quot; todavía no está decidido.
          </p>
        </header>

        <section>
          <h2 className="h2">1. Quiénes somos</h2>
          <p>
            PidoHora es una plataforma para reservar horas en negocios de servicios. La opera <Tbd>razón social</Tbd> SpA, RUT{' '}
            <Tbd>RUT</Tbd>, con domicilio en <Tbd>domicilio</Tbd>, Chile (&quot;PidoHora&quot;, &quot;nosotros&quot;).
          </p>
          <p>
            Puedes escribirnos a <Mail />.
          </p>
        </section>

        <section>
          <h2 className="h2">2. Palabras que usamos</h2>
          <ul>
            <li>
              <b>Plataforma:</b> el sitio de PidoHora, sus páginas de reserva y sus aplicaciones.
            </li>
            <li>
              <b>Cuenta:</b> tu acceso personal a PidoHora. Una misma Cuenta puede usarse como Cliente y como miembro de uno o varios
              Negocios, y cambiar de modo sin cerrar sesión.
            </li>
            <li>
              <b>Negocio:</b> la persona o empresa que ofrece sus servicios (por ejemplo, una barbería o un salón) y usa PidoHora para
              administrar su agenda.
            </li>
            <li>
              <b>Equipo:</b> las personas que el Negocio suma a su espacio, con uno de estos roles: <b>Dueño</b> (administra todo el
              Negocio), <b>Administrador</b> (según los permisos que le dé el Dueño), <b>Recepción</b> (ve y gestiona toda la agenda
              del Negocio) y <b>Profesional</b> (ve solo su propia agenda).
            </li>
            <li>
              <b>Cliente:</b> quien reserva una hora con una Cuenta.
            </li>
            <li>
              <b>Invitado:</b> quien reserva una hora sin crear Cuenta.
            </li>
            <li>
              <b>Reserva:</b> la hora agendada entre un Cliente o Invitado y un Negocio.
            </li>
            <li>
              <b>Abono:</b> pago anticipado de una parte del servicio que el Negocio puede pedir al reservar.
            </li>
            <li>
              <b>Saldo de WhatsApp:</b> mensajes prepagados que el Negocio compra para enviar avisos automáticos por WhatsApp.
            </li>
            <li>
              <b>Política de Privacidad:</b> el documento que explica cómo tratamos los datos personales, publicado en{' '}
              <Link href="/privacidad">Privacidad</Link>. Es parte de estos Términos.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h2">3. Aceptación y quién puede usar PidoHora</h2>
          <p>
            Al crear una Cuenta o usar la Plataforma aceptas estos Términos y la Política de Privacidad. Si no estás de acuerdo, no uses
            la Plataforma.
          </p>
          <p>
            Para crear una Cuenta debes tener al menos <Tbd>18 años, o 14 años para cuentas de Cliente con autorización de un adulto</Tbd>.
            Quien registra un Negocio declara que tiene facultades para representarlo.
          </p>
          <p>
            Quien reserva como Invitado acepta estos Términos y la Política de Privacidad al marcar la casilla &quot;Acepto los Términos y
            la Política de Privacidad&quot; del formulario de reserva.
          </p>
        </section>

        <section>
          <h2 className="h2">4. Tu Cuenta</h2>
          <ul>
            <li>Los datos que entregas deben ser verdaderos y estar al día.</li>
            <li>
              Tu contraseña es personal. Eres responsable de lo que se haga con tu Cuenta, salvo que nos avises de un uso no autorizado.
              Si sospechas de uno, escríbenos de inmediato.
            </li>
            <li>Podemos pedirte confirmar tu correo antes de activar algunas funciones.</li>
            <li>
              Si reservaste como Invitado y después creas una Cuenta con el mismo correo, podemos unir a tu Cuenta las Reservas que hiciste
              tú como Invitado. Las fichas que un Negocio creó por su cuenta no se unen.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h2">5. Qué ofrece PidoHora y qué cuesta</h2>
          <p>
            <b>Sin costo para el Negocio:</b>
          </p>
          <ul>
            <li>
              Agenda, página de reservas y Equipo, <b>sin mensualidad</b>. El Negocio solo paga si agrega WhatsApp u otro servicio pagado
              de esta lista, y cualquier cambio a esto se avisa según la sección 17.
            </li>
            <li>Avisos por correo y para agregar al calendario.</li>
            <li>Promociones enviadas por correo.</li>
            <li>&quot;Clientes cerca&quot;.</li>
          </ul>
          <p>
            <b>Con costo, solo si el Negocio lo usa:</b>
          </p>
          <ul>
            <li>
              <b>WhatsApp automático</b> (recordatorios, confirmaciones y cambios de hora): por uso, con Saldo de WhatsApp. Ver sección 7.
            </li>
            <li>
              <b>WhatsApp para promociones:</b> con un saldo aparte. Ver sección 8.
            </li>
            <li>
              <b>Abonos online:</b> PidoHora hoy no cobra comisión por ellos; solo aplica la comisión del medio de pago. Ver sección 9.
            </li>
          </ul>
          <p>
            Para los Clientes e Invitados, reservar en PidoHora no tiene costo. Lo que paguen por el servicio, incluido un Abono, se lo
            pagan al Negocio.
          </p>
          <p>Antes de cada cobro mostramos el precio total. Nunca cobramos algo que no hayas aceptado antes.</p>
        </section>

        <section>
          <h2 className="h2">6. Condiciones para Negocios</h2>
          <p>El Negocio se compromete a:</p>
          <ol className="legal-ol">
            <li>Entregar datos verdaderos del Negocio y mantenerlos al día.</li>
            <li>Prestar el servicio en la hora reservada, o avisar con tiempo si no puede.</li>
            <li>Publicar precios, duraciones y políticas de cancelación claras y respetarlas.</li>
            <li>Contar con los permisos, autorizaciones y títulos que exija su rubro.</li>
            <li>
              Asignar a cada miembro de su Equipo el rol que corresponde. El Negocio responde por lo que haga su Equipo dentro de la
              Plataforma.
            </li>
            <li>
              Atender los reclamos de sus Clientes sobre el servicio que presta. PidoHora no presta esos servicios y no responde por su
              calidad, puntualidad o resultado.
            </li>
            <li>Usar los datos de sus Clientes solo como permite la ley y la sección 11.</li>
          </ol>
          <p>
            <b>Contenido del Negocio.</b> Las fotos, logos, textos y precios que el Negocio sube son suyos y es responsable de tener
            derecho a usarlos. Nos da permiso para mostrarlos en la Plataforma mientras use PidoHora, solo para prestar el servicio y
            mostrar su página de reservas{' '}
            <Tbd>si también se pueden usar en la promoción de PidoHora; en ese caso, pedir permiso aparte</Tbd>. Podemos ocultar
            contenido que infrinja derechos de terceros o estos Términos.
          </p>
        </section>

        <section>
          <h2 className="h2">7. Saldo de WhatsApp</h2>
          <ol className="legal-ol">
            <li>Solo el Dueño o un Administrador pueden comprar Saldo de WhatsApp.</li>
            <li>
              El precio de cada mensaje es lo que cobra Meta (WhatsApp) más un 20% para PidoHora, o un 15% en el paquete anual. Ambos
              montos se ven por separado en el detalle de compra.
            </li>
            <li>Los paquetes disponibles y sus precios se muestran en la Plataforma antes de pagar.</li>
            <li>
              <b>Los mensajes no vencen.</b>
            </li>
            <li>La recarga automática es opcional y se puede apagar cuando quieras.</li>
            <li>Te avisamos por correo y en el panel cuando el saldo esté por acabarse.</li>
            <li>Si el saldo se acaba, los avisos a tus Clientes se envían por correo, sin costo, hasta que recargues.</li>
            <li>
              Si Meta cambia su precio, te avisamos con 30 días de anticipación. El saldo que ya compraste se respeta en pesos, y los
              mensajes que se envíen después del cambio se descuentan al precio nuevo.
            </li>
            <li>
              Al inicio, los mensajes salen desde un número de WhatsApp de PidoHora, con el nombre de tu Negocio en cada mensaje. Para
              proteger ese número, podemos poner un límite diario de mensajes por Negocio y bloquear envíos que no cumplan las reglas de
              Meta. Si Meta suspende el envío por causas ajenas a PidoHora, el saldo no usado se mantiene.
            </li>
            <li>
              Documento tributario: <Tbd>boleta o factura electrónica</Tbd>.
            </li>
            <li>
              Saldo no usado al cerrar la Cuenta: <Tbd>si se devuelve</Tbd>.
            </li>
            <li>
              Derecho a retracto en la compra de paquetes: <Tbd>con abogado</Tbd>.
            </li>
          </ol>
        </section>

        <section>
          <h2 className="h2">8. Promociones</h2>
          <ul>
            <li>Las promociones por correo no tienen costo.</li>
            <li>
              Las promociones por WhatsApp usan un saldo aparte del de recordatorios. Cuestan lo que cobra Meta por un mensaje de
              marketing más un 20%. El costo total del envío se muestra antes de enviarlo.
            </li>
            <li>
              El Negocio solo puede enviar promociones a Clientes que aceptaron recibirlas. Cada promoción debe permitir dejar de recibirlas
              de forma simple, y PidoHora respeta esa elección.
            </li>
            <li>Está prohibido usar PidoHora para enviar spam o mensajes engañosos.</li>
          </ul>
        </section>

        <section>
          <h2 className="h2">9. Abonos online</h2>
          <ol className="legal-ol">
            <li>Cada Negocio decide si pide Abono y de cuánto.</li>
            <li>Antes de pagar, el Cliente o Invitado ve el monto del Abono y la política de cancelación y devolución del Negocio.</li>
            <li>
              PidoHora hoy no cobra comisión por los Abonos. El medio de pago <Tbd>proveedor</Tbd> cobra su propia comisión, que se
              traspasa al costo y se muestra por separado.
            </li>
            <li>El dinero del Abono llega directo al Negocio a través del medio de pago. PidoHora no recibe ni guarda ese dinero.</li>
            <li>
              El Abono es parte del precio del servicio del Negocio. Si el servicio no se presta, las devoluciones las hace el Negocio
              según su política y la ley. Si el Negocio cancela la hora, debe devolver el Abono completo.
            </li>
            <li>Si el Negocio devuelve un Abono, la comisión del medio de pago puede no ser devuelta por ese proveedor.</li>
            <li>
              Si un Cliente desconoce un pago ante su banco (contracargo), lo resuelven el Negocio y el medio de pago. PidoHora entrega los
              antecedentes de la Reserva que tenga si se los piden.
            </li>
            <li>PidoHora no es un banco ni una entidad financiera. Los pagos los procesa un proveedor de pagos autorizado.</li>
            <li>
              Derecho a retracto en los Abonos: <Tbd>con abogado</Tbd>.
            </li>
            <li>
              En el futuro, PidoHora podrá cobrar una comisión por cada Abono. Si lo hace, avisará al Negocio por correo y en la
              Plataforma con al menos 90 días de anticipación e indicará el monto. El Negocio podrá dejar de usar los Abonos o cerrar su
              Cuenta antes de que el cobro rija, sin costo.
            </li>
          </ol>
        </section>

        <section>
          <h2 className="h2">10. Condiciones para Clientes e Invitados</h2>
          <ul>
            <li>Puedes reservar sin crear Cuenta. Te pedimos lo necesario para la Reserva: nombre y correo. El teléfono es opcional.</li>
            <li>
              La Reserva es un acuerdo entre tú y el Negocio. El precio, la duración, los Abonos y la política de cancelación los define el
              Negocio y los ves antes de confirmar.
            </li>
            <li>Si no puedes ir, cancela o cambia tu hora con el enlace que te enviamos, dentro del plazo que fije el Negocio.</li>
            <li>No hagas reservas falsas ni a nombre de otra persona sin su permiso.</li>
            <li>
              Los reclamos sobre el servicio (la atención, el corte, el resultado) se dirigen al Negocio. Si tienes un problema con la
              Plataforma, escríbenos a <Mail />.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h2">11. Datos personales</h2>
          <p>
            La <Link href="/privacidad">Política de Privacidad</Link> explica qué datos tratamos, para qué, por cuánto tiempo y cómo
            ejercer tus derechos. Aquí solo se fija quién responde por cada dato:
          </p>
          <ul>
            <li>
              <b>Datos de tu Cuenta</b> (nombre, correo, inicio de sesión): PidoHora es responsable de ellos.
            </li>
            <li>
              <b>Datos de los Clientes de un Negocio</b> (Reservas, historial, notas): el Negocio es el responsable. PidoHora actúa como{' '}
              <b>encargado</b>: los trata solo por cuenta del Negocio y para prestar el servicio.
            </li>
          </ul>
          <p>Como encargado, PidoHora se compromete a:</p>
          <ol className="legal-ol">
            <li>Usar esos datos solo para prestar la Plataforma, nunca para fines propios ni para venderlos.</li>
            <li>Protegerlos con medidas de seguridad adecuadas y limitar el acceso a quien lo necesite.</li>
            <li>
              Usar proveedores que cumplan estándares similares <Tbd>lista pública de proveedores</Tbd>.
            </li>
            <li>Avisar al Negocio sin demora si ocurre una vulneración de seguridad que afecte sus datos.</li>
            <li>
              Ayudar al Negocio a responder las solicitudes de acceso, rectificación, supresión, oposición, portabilidad y bloqueo de sus
              Clientes.
            </li>
            <li>
              Al cerrar la Cuenta del Negocio, entregarle sus datos si los pide y luego eliminarlos, salvo los que la ley obligue a
              conservar.
            </li>
          </ol>
          <p>
            El Negocio, como responsable, se compromete a tratar los datos de sus Clientes conforme a la Ley 21.719 y a no usarlos para
            fines distintos de los que informó.
          </p>
        </section>

        <section>
          <h2 className="h2">12. Uso permitido</h2>
          <p>No está permitido:</p>
          <ul>
            <li>Usar PidoHora para actividades ilegales, engañosas o que dañen a otros.</li>
            <li>Ofrecer servicios prohibidos por la ley.</li>
            <li>Intentar acceder a cuentas, datos o partes de la Plataforma que no te corresponden, o afectar su funcionamiento.</li>
            <li>Revender o sublicenciar la Plataforma sin nuestro permiso.</li>
            <li>Enviar spam o mensajes no solicitados.</li>
          </ul>
        </section>

        <section>
          <h2 className="h2">13. Disponibilidad y soporte</h2>
          <p>
            Trabajamos para que PidoHora esté disponible siempre, pero puede haber interrupciones por mantenciones, fallas de proveedores
            (internet, alojamiento, WhatsApp, medios de pago) o causas fuera de nuestro control. Avisaremos las mantenciones programadas
            con anticipación cuando sea posible.
          </p>
          <p>
            <Tbd>compromiso de respaldos y de disponibilidad, solo cuando estén contratados</Tbd>
          </p>
          <p>
            Soporte: <Mail /> <Tbd>plazo de respuesta</Tbd>.
          </p>
        </section>

        <section>
          <h2 className="h2">14. Responsabilidad</h2>
          <ul>
            <li>
              PidoHora es la herramienta que conecta al Negocio con sus Clientes. No presta los servicios del Negocio y no responde por su
              calidad, por cancelaciones del Negocio ni por inasistencias de los Clientes.
            </li>
            <li>No respondemos por daños indirectos o lucro cesante derivados del uso o de la imposibilidad de usar la Plataforma.</li>
            <li>
              En todo caso, la responsabilidad de PidoHora frente a un Negocio tiene como tope{' '}
              <Tbd>lo pagado a PidoHora en los últimos 12 meses</Tbd>.
            </li>
            <li>
              Nada de esto limita los derechos que la ley no permite renunciar, ni la responsabilidad por dolo o culpa grave.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h2">15. Propiedad intelectual</h2>
          <p>La Plataforma, su marca, su diseño y su software son de PidoHora. Usar PidoHora no te da derechos sobre ellos.</p>
          <p>Los datos y el contenido del Negocio son del Negocio. Puede descargarlos mientras tenga su Cuenta activa.</p>
        </section>

        <section>
          <h2 className="h2">16. Cierre de cuenta, suspensión y término</h2>
          <ul>
            <li>
              Puedes cerrar tu Cuenta cuando quieras desde la configuración o escribiendo a <Mail />.
            </li>
            <li>
              Si un Negocio cierra su Cuenta, tiene <Tbd>30 días</Tbd> para descargar sus datos. Después se eliminan, salvo lo que la ley
              obligue a conservar.
            </li>
            <li>
              Saldo de WhatsApp no usado al cerrar: <Tbd>si se devuelve</Tbd>.
            </li>
            <li>
              Podemos suspender o cerrar una Cuenta si incumple estos Términos, entrega datos falsos o pone en riesgo a otros usuarios o a
              la Plataforma. Avisaremos antes y explicaremos el motivo, salvo que sea urgente o la ley lo impida.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h2">17. Cambios a estos Términos y a los precios</h2>
          <p>
            Si cambiamos estos Términos o los precios, te avisaremos por correo y en la Plataforma con al menos 30 días de anticipación.
            Si no estás de acuerdo, puedes cerrar tu Cuenta antes de que el cambio rija. Los cambios no afectan el saldo ni los pagos ya
            hechos.
          </p>
        </section>

        <section>
          <h2 className="h2">18. Avisos y contacto</h2>
          <p>
            Te enviaremos los avisos al correo registrado en tu Cuenta o en tu Reserva. Tú puedes escribirnos a <Mail />.
          </p>
        </section>

        <section>
          <h2 className="h2">19. Ley aplicable</h2>
          <p>
            Estos Términos se rigen por las leyes de Chile. Los derechos que te da la Ley 19.496 de Protección de los Derechos de los
            Consumidores no se pueden renunciar, y puedes acudir al SERNAC o al tribunal que corresponda según tu domicilio. En lo demás,
            son competentes los tribunales de <Tbd>comuna</Tbd>.
          </p>
        </section>
      </article>
    </div>
  );
}
