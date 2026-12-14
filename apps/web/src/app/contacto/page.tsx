import type { Metadata } from 'next';
import { ButtonLink } from '../../ds';
import { Icon } from '../../icons';

// Correo de contacto de PidoHora. Solo recibe mensajes (confirmado por Charles, 14-12-2026).
const EMAIL = 'hola@pidohora.cl';

export const metadata: Metadata = {
  title: 'Contacto',
  description: `Escríbenos a ${EMAIL}.`,
};

export default function Page() {
  return (
    <div className="container page narrow">
      <section className="soon-page card">
        <span className="soon-icon" aria-hidden="true">
          <Icon name="mail" size={30} />
        </span>
        <p className="eyebrow">Contacto</p>
        <h1 className="h1">Escríbenos</h1>
        <p className="muted soon-text">¿Tienes una pregunta o quieres usar PidoHora en tu negocio? Escríbenos a este correo.</p>
        <div className="row center">
          <ButtonLink href={`mailto:${EMAIL}`} icon="mail">
            {EMAIL}
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
