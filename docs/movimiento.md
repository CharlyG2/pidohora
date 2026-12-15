# Movimiento (animaciones) de la web

Diciembre 2026. Pedido de Charles: "la página está muy seca". Objetivo: que la web se sienta viva, sin distraer ni ponerse lenta.

## Dónde está

- `apps/web/src/motion.css`: todas las animaciones y transiciones.
- `apps/web/src/motion.ts`: aparición al bajar (IntersectionObserver), fundido al cambiar de página y sombra del encabezado. Se enciende en `shell.tsx` con `useMotion(pathname)`.
- Sin librerías nuevas: CSS y APIs del navegador bastan.

## Qué se mueve

| Lugar | Efecto |
| --- | --- |
| Hero de Inicio, Para negocios y Precios | Entrada escalonada (etiqueta, título, texto, buscador, chips). Brillo coral de fondo que se desplaza lento (14 s). Subrayado coral que se dibuja bajo "cerca de ti" / "sin contestar mensajes". |
| Para negocios | La agenda de ejemplo entra girando y flota; las reservas aparecen una a una y su check "salta". |
| Secciones | Títulos, tarjetas, categorías, ofertas, comunas, beneficios, pasos, paquetes y resultados aparecen al bajar, en cascada. |
| Tarjetas y botones | Se elevan un poco al pasar el mouse; los botones se "hunden" al presionar; el ícono de la categoría gira levemente. |
| Ventanas (elegir comuna, cancelar hora) | El fondo se oscurece y la ventana sube. |
| Menú del celular | Baja suave. |
| Preguntas frecuentes | La respuesta aparece con fundido. |
| Reserva lista | El check salta y deja una onda verde. |
| Cambio de página | Fundido corto (240 ms). |

## Reglas

1. **Accesibilidad:** si la persona activó "reducir movimiento" en su sistema, nada se desplaza (`prefers-reduced-motion`). También se apagan los efectos de hover que ya existían y el scroll suave del carrusel.
2. **Rendimiento:** solo se anima `opacity` y `transform` (lo único que el navegador mueve sin redibujar). Excepción: el subrayado del hero, una sola vez al cargar.
3. **Nunca esconder contenido sin red:** solo se esconde lo que está más abajo de la pantalla al cargar. Si el JavaScript falla, todo queda visible. Al imprimir, todo visible.
4. **Tiempos:** entradas de 0,5 a 0,8 s; microinteracciones de 120 a 260 ms; cascada de 70 ms entre elementos (máximo 8).
5. **Colores:** el movimiento no agrega colores: usa los del design system (coral solo como fondo/acento de marca).

## Cambio relacionado

`Modal` (en `ui.tsx`) ahora se dibuja directo en `<body>` con `createPortal`. Antes, la ventana "¿Dónde quieres reservar?" abierta desde el encabezado quedaba cortada arriba de la pantalla, porque el encabezado usa `backdrop-filter` y eso hace que lo "fijo" se mida contra él. Hallazgo del QA de este cambio.
