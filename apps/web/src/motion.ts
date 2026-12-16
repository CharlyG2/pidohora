'use client';

import { useEffect, useRef } from 'react';

/**
 * Movimiento de la web (dic 2026): aparición suave de las secciones al bajar, transición entre páginas
 * y sombra del encabezado al hacer scroll. Sin dependencias: IntersectionObserver + CSS (src/motion.css).
 *
 * Reglas:
 * - Si la persona pidió "reducir movimiento" en su sistema, no se hace nada (todo aparece quieto).
 * - Solo se esconde (para luego mostrar) lo que está más abajo de la pantalla al cargar: lo que ya se ve
 *   nunca parpadea. Si algo falla, el contenido queda visible (lo escondido es ".reveal" sin ".in").
 * - Solo se animan opacidad y desplazamiento (transform), que no fuerzan a redibujar la página.
 */

/** Bloques que aparecen enteros. */
const SINGLE = [
  '.section-head',
  '.section > .h1',
  '.section > .muted.center',
  '.promo-band',
  '.app-band',
  '.price-close',
  '.free-table-wrap',
  '.receipt-card',
  '.mk-split > *',
  '.packs-split > *',
  '.biz-benefits > h2',
  '.steps-band .h1',
  '.faq',
  '.results-head',
  '.empty',
].join(',');

/** Grupos cuyos elementos aparecen uno tras otro (efecto cascada). */
const GROUPS = [
  '.cats',
  '.offers',
  '.new-cards',
  '.rail',
  '.comuna-chips',
  '.benefit-list',
  '.timeline',
  '.pack-list',
  '.grid-cards',
  '.plans',
  '.results',
  '.features',
].join(',');

const MAX_STAGGER = 8;

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Marca y observa lo que debe aparecer al bajar. Devuelve la función para limpiar. */
function setupReveal(root: HTMLElement) {
  if (!('IntersectionObserver' in window)) return () => {};
  const vh = window.innerHeight;
  const timers: number[] = [];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement;
          el.classList.add('in');
          io.unobserve(el);
          // Terminada la entrada, se quitan las marcas: la tarjeta vuelve a sus transiciones normales (hover rápido).
          const i = Number(el.style.getPropertyValue('--i')) || 0;
          timers.push(window.setTimeout(() => {
            el.classList.remove('reveal', 'in');
            el.style.removeProperty('--i');
          }, 700 + i * 70));
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  const mark = (el: Element, i = 0) => {
    if (el.classList.contains('reveal')) return;
    // Lo que ya está en pantalla (o arriba) no se esconde: evita parpadeos.
    if (el.getBoundingClientRect().top < vh * 0.92) return;
    (el as HTMLElement).style.setProperty('--i', String(Math.min(i, MAX_STAGGER)));
    el.classList.add('reveal');
    io.observe(el);
  };
  root.querySelectorAll(SINGLE).forEach((el) => mark(el));
  root.querySelectorAll(GROUPS).forEach((group) => {
    // En un carrusel horizontal, la cascada es por columna visible (los de más a la derecha no esperan).
    const cols = group.classList.contains('rail') ? 4 : Infinity;
    Array.from(group.children).forEach((child, i) => mark(child, i % cols));
  });
  return () => {
    io.disconnect();
    timers.forEach((t) => window.clearTimeout(t));
  };
}

/** Enciende el movimiento de la página. Se llama una vez desde el marco (Shell) con la ruta actual. */
export function useMotion(pathname: string) {
  const first = useRef(true);

  // Aparición al bajar + transición entre páginas.
  useEffect(() => {
    if (reducedMotion()) return;
    const main = document.getElementById('contenido');
    if (!main) return;
    if (!first.current) {
      // Al cambiar de página, el contenido entra con un fundido corto (240 ms).
      main.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    }
    first.current = false;
    // Espera un cuadro para medir con la página ya pintada.
    let cleanup = () => {};
    const raf = requestAnimationFrame(() => {
      cleanup = setupReveal(main);
    });
    return () => {
      cancelAnimationFrame(raf);
      cleanup();
    };
  }, [pathname]);

  // Sombra del encabezado cuando la página ya bajó un poco.
  useEffect(() => {
    const bar = document.querySelector('.topbar');
    if (!bar) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      bar.classList.toggle('scrolled', window.scrollY > 4);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
}

/** "smooth" o "auto" según la preferencia de movimiento (para scrollBy / scrollIntoView). */
export function scrollBehavior(): ScrollBehavior {
  return reducedMotion() ? 'auto' : 'smooth';
}
