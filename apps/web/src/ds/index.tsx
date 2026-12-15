// Componentes base del design system de PidoHora (v4).
// Los colores, radios y tipografía vienen de @pidohora/tokens (variables CSS); el aspecto vive en
// styles.css con las clases que usa cada componente. Las pantallas nuevas deben usar estos componentes
// en vez de escribir clases a mano, para que todo se vea y se comporte igual.

import Link from 'next/link';
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const VARIANT: Record<ButtonVariant, string> = {
  primary: '',
  secondary: 'sec',
  outline: 'white',
  ghost: 'ghost',
  danger: 'danger-fill',
};

function buttonClass(variant: ButtonVariant, size: ButtonSize, full?: boolean, className?: string) {
  return cx('btn', VARIANT[variant], size === 'sm' && 'sm', full && 'full', className);
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; full?: boolean; icon?: IconName; children: ReactNode };

/** Botón para acciones dentro de la página (guardar, confirmar, abrir un panel). */
export function Button({ variant = 'primary', size = 'md', full, icon, children, className, type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, full, className)} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
    </button>
  );
}

/** Mismo aspecto que Button, pero lleva a otra página (para que el navegador y Google lo entiendan como link). */
export function ButtonLink({ variant = 'primary', size = 'md', full, icon, children, href, className, ...rest }: Common & { href: string; className?: string; 'aria-label'?: string }) {
  const isExternal = /^(https?:\/\/|mailto:)/.test(href);
  const cls = buttonClass(variant, size, full, className);
  const content = (
    <>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
    </>
  );
  return isExternal ? (
    <a className={cls} href={href} {...rest}>
      {content}
    </a>
  ) : (
    <Link className={cls} href={href} {...rest}>
      {content}
    </Link>
  );
}

export type BadgeTone = 'brand' | 'dark' | 'info' | 'success' | 'warning' | 'danger';
const BADGE: Record<BadgeTone, string> = { brand: 'promo', dark: 'new', info: 'info', success: 'ok', warning: 'warn', danger: 'bad' };

/** Etiqueta corta de estado (Nuevo, -20 %, Confirmada…). Siempre con texto, nunca solo color. */
export function Badge({ tone = 'info', icon, children }: { tone?: BadgeTone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={cx('badge', BADGE[tone])}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

/** Opción que se prende y apaga (filtros, rubros). */
export function Chip({ selected, children, ...rest }: { selected?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cx('chip', selected && 'on')} aria-pressed={selected} {...rest}>
      {children}
    </button>
  );
}

/** Contenedor blanco con sombra suave. */
export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('card', className)}>{children}</As>;
}

/** Campo de texto con etiqueta, ayuda y mensaje de error accesibles. */
export function Field({ label, hint, error, ...input }: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('field', error && 'err')}>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={describedBy} {...input} />
      {hint && !error && (
        <span id={`${id}-hint`} className="muted small">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-err`} className="field-error small" role="alert">
          <Icon name="x" size={14} /> {error}
        </span>
      )}
    </div>
  );
}

/** Mensaje destacado: aviso, error o éxito. */
export function Alert({ tone = 'warning', children }: { tone?: 'warning' | 'danger' | 'success' | 'info'; children: ReactNode }) {
  const cls = { warning: 'note', danger: 'alert err', success: 'alert ok', info: 'alert info' }[tone];
  return (
    <div className={cls} role={tone === 'danger' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
