import type { Metadata } from 'next';
import Link from 'next/link';

// TEXTO PROVISIONAL (15-12-2026). El texto y el diseño finales los define Charles, con revisión de un abogado
// (Ley 19.628 y Ley 21.719). Aquí solo se describe lo que la web hace hoy de verdad.
const EMAIL = 'hola@pidohora.cl';

export const metadata: Metadata = {
  title: 'Privacidad',
  description: 'Qué datos guarda PidoHora cuando reservas, para qué los usa y cómo pedir que los corrijamos o borremos.',
};

export default function Page() {
  return (
    <div className="container page narrow">
      <article className="card legal">
        <header>
          <p className="eyebrow">Privacidad</p>
          <h1 className="h1">Privacidad y tratamiento de datos</h1>
          <p className="muted legal-note small">Texto provisional de la versión de prueba. La versión final se publicará antes de abrir PidoHora a negocios reales.</p>
        </header>

        <section>
          <h2 className="h2">Qué datos guardamos</h2>
          <p>Cuando reservas una hora guardamos:</p>
          <ul>
            <li>Tu nombre y tu correo.</li>
            <li>Tu teléfono, si lo escribes (algunos negocios lo piden).</li>
            <li>Tu reserva: el negocio, los servicios, el profesional, el día y la hora.</li>
            <li>La fecha en que aceptaste esta política.</li>
          </ul>
          <p>
            Para reservar sin crear una cuenta, tu navegador guarda una sesión de invitado. Así puedes ver tus horas en{' '}
            <Link href="/mis-horas">Mis horas</Link> desde el mismo navegador.
          </p>
        </section>

        <section>
          <h2 className="h2">Para qué los usamos</h2>
          <ul>
            <li>Crear tu reserva y dejarte verla, cambiarla o cancelarla.</li>
            <li>Que el negocio sepa a quién atiende y pueda ubicarte si algo cambia.</li>
            <li>Evitar reservas falsas (por ejemplo, con la verificación &quot;no soy un robot&quot;).</li>
          </ul>
          <p>No te enviamos promociones si no lo aceptas aparte, y no vendemos tus datos.</p>
        </section>

        <section>
          <h2 className="h2">Quién los ve</h2>
          <ul>
            <li>El negocio donde reservas: solo ve las reservas que hiciste en ese negocio.</li>
            <li>PidoHora, para que el servicio funcione.</li>
          </ul>
          <p>
            Guardamos los datos en Supabase, con servidores en São Paulo (Brasil). La verificación &quot;no soy un robot&quot; la hace
            Cloudflare Turnstile.
          </p>
        </section>

        <section>
          <h2 className="h2">Tus derechos</h2>
          <p>
            Puedes pedir ver, corregir o borrar tus datos, u oponerte a que los usemos. Escríbenos a{' '}
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>
        </section>
      </article>
    </div>
  );
}
