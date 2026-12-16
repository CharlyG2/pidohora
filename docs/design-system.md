# Design system de PidoHora (v4, web)

Aprobado por Charles el 2026-12-01: **coral cálido + carbón**. Referencia: AgendaPro, pero con identidad propia.

## Capas

1. **Primitivos** (`packages/tokens/src/index.ts`, `primitives`): la paleta completa con escalas
   (coral 50–900, neutro cálido 0–900, verde, ámbar, frambuesa, azul).
2. **Semánticos** (`semantic`): el rol de cada color. Las pantallas y componentes solo usan estos,
   como variables CSS (`var(--accion)`, `var(--texto)`…).
3. **Componentes** (`apps/web/src/ds/`): `Button`, `ButtonLink`, `Badge`, `Chip`, `Card`, `Field`, `Alert`.

## Paleta base

| Rol | Color | Uso |
| --- | --- | --- |
| Marca | `#FF5A4E` | Logo, fondos, ilustraciones. **Nunca como texto** (2,88:1). |
| Acción (botón) | `#D63F35` + texto blanco | Botones principales, selección (4,54:1 AA). |
| Texto en color | `#B3322A` | Links, día de hoy, precios destacados (5,78:1). |
| Oscuro (carbón) | `#1F1F24` | Texto principal, fondo del inicio, chips seleccionados. |
| Fondo | `#FAF7F5` | Fondo de todas las páginas. |
| Error | `#A8123E` | Distinto del botón, siempre con ícono o texto. |
| Éxito / Pendiente | `#1F7A4D` / `#8A5300` | Estados, siempre con texto. |

Una prueba automática (`packages/tokens/src/index.test.ts`) verifica que cada combinación de texto y fondo
cumpla contraste AA (4,5:1) y que el coral de marca no se use como texto.

## Tipografía

Una sola familia: **Plus Jakarta Sans** (400 a 800). El máximo acordado son 2 familias; hoy se usa 1.

## Reglas

- No escribir colores sueltos (`#…`) en pantallas ni en `styles.css`: usar variables.
- Ningún estado se comunica solo con color: siempre con texto o ícono.
- Pantallas nuevas usan los componentes de `src/ds/`; las existentes se migran al tocarlas.
- Movimiento: animaciones y transiciones solo en `src/motion.css` y respetando "reducir movimiento". Ver [movimiento.md](movimiento.md).

La app móvil (en pausa) conserva su paleta anterior (violeta + menta) en `packages/tokens/src/app-v3.ts`.
