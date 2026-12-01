/**
 * Design system de PidoHora (v4, "coral cálido + carbón"), aprobado por Charles el 2026-12-01.
 *
 * Tres capas, como en Figma:
 * 1. Primitivos: la paleta completa con su escala (coral, neutro, verde…). No se usan directo en pantallas.
 * 2. Semánticos: el ROL de cada color (acción, texto, fondo, error…). Es lo que usan los componentes.
 *    Cambiar un rol (por ejemplo, el color de los botones) se hace aquí y cambia en toda la web.
 * 3. Componentes: en apps/web/src/ds/ (Botón, Campo, Etiqueta, Chip, Tarjeta…).
 *
 * Reglas de la paleta:
 * - Marca #FF5A4E: solo logo, fondos e ilustraciones. Como texto NO tiene contraste (2,88:1).
 * - Botón #D63F35 con texto blanco: 4,54:1 (AA).
 * - Texto en color (links, precios destacados): coral-700 #B3322A, 5,78:1 sobre el fondo.
 * - Una sola familia tipográfica (Plus Jakarta Sans) con varios pesos; el máximo acordado son 2.
 *
 * La app móvil (en pausa) conserva su paleta anterior en ./app-v3.ts.
 */

// ───────────── 1. Primitivos ─────────────

export const primitives = {
  coral: {
    50: '#FFF1EF',
    100: '#FFE2DE',
    200: '#FFC4BD',
    300: '#FF9A8F',
    400: '#FF7468',
    500: '#FF5A4E', // Marca
    600: '#D63F35', // Botón
    700: '#B3322A',
    800: '#8C2720',
    900: '#5E1A15',
  },
  neutral: {
    0: '#FFFFFF',
    50: '#FAF7F5', // Fondo
    100: '#F3EEEB',
    200: '#E8E1DD',
    300: '#D4CBC6',
    400: '#A79E99',
    500: '#7A726E',
    600: '#5C5552',
    700: '#403B39',
    800: '#2B2828',
    900: '#1F1F24', // Oscuro (carbón)
  },
  green: { 50: '#E8F6EE', 500: '#2FA36B', 600: '#1F7A4D', 700: '#17603C' },
  amber: { 50: '#FFF4DC', 500: '#F2A516', 700: '#8A5300' },
  raspberry: { 50: '#FDEBEF', 600: '#A8123E', 700: '#860E31' },
  blue: { 50: '#EAF2FD', 700: '#1D5FBF' },
} as const;

const { coral, neutral, green, amber, raspberry, blue } = primitives;

// ───────────── 2. Semánticos ─────────────

export const semantic = {
  // Marca
  brand: coral[500],
  brandSoft: coral[50],
  // Acción principal (botones, selección)
  action: coral[600],
  actionHover: coral[700],
  actionPressed: coral[800],
  onAction: neutral[0],
  actionSoft: coral[50],
  actionSoftHover: coral[100],
  onActionSoft: coral[700],
  // Texto
  text: neutral[900],
  textMuted: neutral[600],
  textSubtle: neutral[500], // solo textos de ayuda grandes o íconos; no para texto pequeño importante
  textLink: coral[700],
  textOnDark: neutral[0],
  // Superficies
  bg: neutral[50],
  surface: neutral[0],
  sunken: neutral[100],
  dark: neutral[900],
  darkRaised: neutral[800],
  border: neutral[200],
  borderStrong: neutral[300],
  focus: coral[600],
  // Estados (siempre acompañados de ícono o texto, nunca solo color)
  success: green[600],
  successSoft: green[50],
  successFill: green[500],
  warning: amber[700],
  warningSoft: amber[50],
  danger: raspberry[600],
  dangerHover: raspberry[700],
  dangerSoft: raspberry[50],
  info: blue[700],
  infoSoft: blue[50],
  rating: amber[500],
} as const;

/** Colores para distinguir a cada profesional en la agenda. */
export const teamColors = ['#3B82F6', '#EC4899', '#F97316', '#12A37F', '#7C5CF5', '#C27803'] as const;

/** Radios de las esquinas, en px. */
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Escala de espaciados, en px (múltiplos de 4). */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;

/** Tipografía: una sola familia, varios pesos. */
export const font = {
  family: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 },
  size: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, '2xl': 28, '3xl': 36, '4xl': 48 },
  lineHeight: { tight: 1.15, snug: 1.3, normal: 1.5 },
} as const;

export const shadows = {
  card: '0 1px 2px rgba(31,31,36,0.05), 0 4px 14px rgba(31,31,36,0.06)',
  float: '0 12px 32px rgba(31,31,36,0.16)',
} as const;

export const motion = { fast: '120ms', normal: '200ms', easing: 'cubic-bezier(0.2, 0, 0, 1)' } as const;

/** Degradados de las fotos de relleno, mientras no haya fotos reales (tonos cálidos de la paleta). */
export const photoGradients: readonly (readonly [string, string])[] = [
  ['#FF5A4E', '#FFB067'],
  ['#2B2828', '#D63F35'],
  ['#FF7468', '#F2A516'],
  ['#B3322A', '#FF9A8F'],
  ['#403B39', '#FF7468'],
];

/** Fondos suaves para tarjetas pequeñas (rubros) y su color de texto, con contraste AA. */
export const softTints = [
  { bg: coral[50], ink: coral[700] },
  { bg: green[50], ink: green[700] },
  { bg: amber[50], ink: amber[700] },
  { bg: neutral[100], ink: neutral[700] },
  { bg: blue[50], ink: blue[700] },
] as const;

// ───────────── Variables CSS para la web ─────────────

/** Variables CSS (`var(--accion)`, etc.) generadas desde los semánticos. */
export function cssVariables(): Record<string, string> {
  const s = semantic;
  return {
    '--marca': s.brand,
    '--marca-suave': s.brandSoft,
    '--accion': s.action,
    '--accion-hover': s.actionHover,
    '--accion-presionada': s.actionPressed,
    '--sobre-accion': s.onAction,
    '--accion-suave': s.actionSoft,
    '--accion-suave-hover': s.actionSoftHover,
    '--sobre-accion-suave': s.onActionSoft,
    '--texto': s.text,
    '--texto-2': s.textMuted,
    '--texto-3': s.textSubtle,
    '--texto-link': s.textLink,
    '--texto-sobre-oscuro': s.textOnDark,
    '--fondo': s.bg,
    '--tarjeta': s.surface,
    '--hundido': s.sunken,
    '--oscuro': s.dark,
    '--oscuro-2': s.darkRaised,
    '--borde': s.border,
    '--borde-fuerte': s.borderStrong,
    '--foco': s.focus,
    '--exito': s.success,
    '--exito-suave': s.successSoft,
    '--exito-relleno': s.successFill,
    '--pend': s.warning,
    '--pend-suave': s.warningSoft,
    '--error': s.danger,
    '--error-hover': s.dangerHover,
    '--error-suave': s.dangerSoft,
    '--info': s.info,
    '--info-suave': s.infoSoft,
    '--estrella': s.rating,
    '--sombra': shadows.card,
    '--sombra-flot': shadows.float,
    '--r-sm': `${radius.sm}px`,
    '--r-md': `${radius.md}px`,
    '--r-lg': `${radius.lg}px`,
    '--r-xl': `${radius.xl}px`,
    '--fuente': font.family,
    '--rapido': motion.fast,
    '--normal': motion.normal,
    '--curva': motion.easing,
  };
}

/** Las variables CSS como texto, listas para un bloque `:root { … }`. */
export function cssVariablesText(): string {
  return Object.entries(cssVariables())
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ');
}
