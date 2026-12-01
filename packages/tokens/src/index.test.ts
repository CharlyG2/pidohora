import { describe, expect, it } from 'vitest';

import { colors as appColors } from './app-v3';
import { cssVariables, cssVariablesText, semantic as s, softTints } from './index';

// Contraste según WCAG 2.1.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const AA = 4.5;

describe('design system v4 (web)', () => {
  it('genera las variables CSS que usa la web', () => {
    const vars = cssVariables();
    expect(vars['--accion']).toBe('#D63F35');
    expect(vars['--marca']).toBe('#FF5A4E');
    expect(vars['--fondo']).toBe('#FAF7F5');
    expect(vars['--texto']).toBe('#1F1F24');
    expect(cssVariablesText()).toContain('--accion: #D63F35;');
  });

  it('los textos se leen bien sobre el fondo, las tarjetas y la zona hundida (AA)', () => {
    for (const fg of [s.text, s.textMuted, s.textLink, s.success, s.warning, s.danger, s.info]) {
      for (const bg of [s.bg, s.surface, s.sunken]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA);
    }
  });

  it('el texto blanco se lee bien sobre botones, botón presionado, error y fondo oscuro (AA)', () => {
    for (const bg of [s.action, s.actionHover, s.actionPressed, s.danger, s.dark, s.darkRaised]) {
      expect(contrast(s.onAction, bg)).toBeGreaterThanOrEqual(AA);
    }
  });

  it('el texto sobre fondos suaves se lee bien (AA)', () => {
    expect(contrast(s.onActionSoft, s.actionSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(s.success, s.successSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(s.warning, s.warningSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(s.danger, s.dangerSoft)).toBeGreaterThanOrEqual(AA);
    for (const t of softTints) expect(contrast(t.ink, t.bg)).toBeGreaterThanOrEqual(AA);
  });

  it('el coral de marca NO se usa como texto: no tiene contraste suficiente', () => {
    expect(contrast(s.brand, s.bg)).toBeLessThan(AA);
    expect(Object.values(s).filter((v) => v === s.brand)).toHaveLength(1);
  });

  it('el error se distingue del botón (no son el mismo color)', () => {
    expect(s.danger).not.toBe(s.action);
    expect(s.danger).not.toBe(s.textLink);
  });
});

describe('paleta v3 de la app (en pausa)', () => {
  it('no cambia: la app se ve igual que cuando se guardó', () => {
    expect(appColors.primary).toBe('#5B4CF5');
    expect(appColors.mint).toBe('#12C29B');
  });
});
