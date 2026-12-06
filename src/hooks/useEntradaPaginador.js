import { useEffect } from 'react';

// Rueda, touch y teclado → pasos del paginador.
// `refControl.current` expone: bloqueado(), enTransicion(), paso(sentido),
// irAExtremo(sentido), paginaActiva(). Se lee siempre lo último vía ref, así
// los listeners se registran una sola vez.

const UMBRAL_RUEDA = 50;             // px acumulados para pasar de pantalla
const SILENCIO_INERCIA = 180;        // ms sin rueda para aceptar un gesto nuevo
const PX_POR_LINEA = 40;             // deltaMode 1 (Firefox con mouse)
const UMBRAL_SWIPE = 48;             // px de recorrido vertical
const DISTANCIA_MINIMA_FLICK = 20;   // px: un flick rápido cuenta aunque sea corto
const VELOCIDAD_FLICK = 0.45;        // px/ms
const DURACION_MAX_SWIPE = 700;      // ms
const TOLERANCIA_BORDE = 2;          // px: scrollTop fraccionario en pantallas HiDPI
const PASO_FLECHA = 80;              // px de scroll interno con ↑/↓
const PROPORCION_PAGINA = 0.85;      // scroll interno con PageUp/PageDown/Espacio

const CAMPOS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
// Capas que manejan sus propios gestos (el recorrido): ni la rueda, ni el
// swipe ni las teclas que nacen adentro cambian de pantalla.
const ZONA_LIBRE = '[data-sin-paginar]';
// Con foco en estos, Espacio los activa: no se roba.
const ACTIVABLES_CON_ESPACIO = 'button, a[href], summary, [role="button"], [role="checkbox"]';
const TECLAS_PASO = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
const TECLAS_EXTREMO = { Home: -1, End: 1 };

const enZonaLibre = objetivo => objetivo instanceof Element && objetivo.closest(ZONA_LIBRE) !== null;
const sinMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function normalizarDelta(evento) {
  if (evento.deltaMode === 1) return evento.deltaY * PX_POR_LINEA;
  if (evento.deltaMode === 2) return evento.deltaY * window.innerHeight;
  return evento.deltaY;
}

function esScrolleable(el) {
  if (el.scrollHeight - el.clientHeight <= TOLERANCIA_BORDE) return false;
  const { overflowY } = getComputedStyle(el);
  return overflowY === 'auto' || overflowY === 'scroll';
}

// ¿Algún contenedor entre `desde` y el body puede scrollear todavía en ese sentido?
export function puedeScrollear(desde, sentido) {
  for (let el = desde instanceof Element ? desde : null; el && el !== document.body; el = el.parentElement) {
    if (!esScrolleable(el)) continue;
    if (sentido > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - TOLERANCIA_BORDE) return true;
    if (sentido < 0 && el.scrollTop > TOLERANCIA_BORDE) return true;
  }
  return false;
}

// Rueda: acumula deltaY hasta el umbral. Después de un cambio (o de scroll
// interno) exige SILENCIO_INERCIA ms sin eventos: la cola de inercia de un
// flick de trackpad nunca salta una segunda pantalla.
function crearManejadorRueda(refControl) {
  const estado = { acumulado: 0, ultimo: 0, esperandoSilencio: false };

  return function alGirarRueda(evento) {
    if (evento.ctrlKey || enZonaLibre(evento.target)) return; // pinch-zoom del trackpad o capa propia
    const control = refControl.current;
    const ahora = performance.now();
    const silencio = ahora - estado.ultimo;
    estado.ultimo = ahora;
    if (control.bloqueado()) return;

    const delta = normalizarDelta(evento);
    if (delta === 0 || Math.abs(evento.deltaX) > Math.abs(evento.deltaY)) return;

    if (puedeScrollear(evento.target, delta)) {
      // Scroll interno: el borde se cruza recién con un gesto nuevo.
      estado.acumulado = 0;
      estado.esperandoSilencio = true;
      return;
    }

    // El gesto es del paginador: sin rebote elástico ni encadenado de scroll.
    evento.preventDefault();

    if (control.enTransicion()) {
      estado.acumulado = 0;
      estado.esperandoSilencio = true;
      return;
    }
    if (estado.esperandoSilencio) {
      if (silencio < SILENCIO_INERCIA) return;
      estado.esperandoSilencio = false;
    }
    if (silencio >= SILENCIO_INERCIA || Math.sign(delta) !== Math.sign(estado.acumulado)) estado.acumulado = 0;

    estado.acumulado += delta;
    if (Math.abs(estado.acumulado) < UMBRAL_RUEDA) return;
    control.paso(Math.sign(estado.acumulado));
    estado.acumulado = 0;
    estado.esperandoSilencio = true;
  };
}

// Touch: swipe vertical. Si al empezar el gesto había scroll interno
// disponible en ese sentido, era scroll y no cambio de pantalla.
function crearManejadoresTouch(refControl) {
  let inicio = null;

  const alTocar = (evento) => {
    if (evento.touches.length !== 1 || enZonaLibre(evento.target)) { inicio = null; return; }
    const toque = evento.touches[0];
    inicio = {
      x: toque.clientX,
      y: toque.clientY,
      tiempo: performance.now(),
      puedeSubir: puedeScrollear(evento.target, -1),
      puedeBajar: puedeScrollear(evento.target, 1),
    };
  };

  const alSoltar = (evento) => {
    const gesto = inicio;
    inicio = null;
    const control = refControl.current;
    if (!gesto || control.bloqueado() || control.enTransicion()) return;

    const toque = evento.changedTouches[0];
    const dy = gesto.y - toque.clientY;
    const dx = gesto.x - toque.clientX;
    const duracion = performance.now() - gesto.tiempo;
    if (duracion > DURACION_MAX_SWIPE || Math.abs(dx) >= Math.abs(dy)) return;

    const distancia = Math.abs(dy);
    const esFlick = distancia >= DISTANCIA_MINIMA_FLICK && distancia / Math.max(duracion, 1) >= VELOCIDAD_FLICK;
    if (distancia < UMBRAL_SWIPE && !esFlick) return;

    const sentido = Math.sign(dy);
    if (sentido > 0 ? gesto.puedeBajar : gesto.puedeSubir) return;
    control.paso(sentido);
  };

  const alCancelar = () => { inicio = null; };
  return { alTocar, alSoltar, alCancelar };
}

function scrollearAdentro(pagina, tecla, sentido) {
  const distancia = tecla.startsWith('Arrow') ? PASO_FLECHA : pagina.clientHeight * PROPORCION_PAGINA;
  pagina.scrollBy({ top: sentido * distancia, behavior: sinMovimiento() ? 'auto' : 'smooth' });
}

// Teclado: ↓/PageDown/Espacio siguiente, ↑/PageUp anterior, Inicio/Fin.
// Si la pantalla scrollea por dentro, las teclas primero la recorren.
function crearManejadorTeclado(refControl) {
  return function alPresionarTecla(evento) {
    const control = refControl.current;
    if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    if (control.bloqueado()) return;
    const destino = evento.target instanceof Element ? evento.target : null;
    if (destino?.closest(CAMPOS) || enZonaLibre(destino)) return;

    const extremo = TECLAS_EXTREMO[evento.key];
    if (extremo) {
      evento.preventDefault();
      if (!evento.repeat && !control.enTransicion()) control.irAExtremo(extremo);
      return;
    }

    const sentido = TECLAS_PASO[evento.key];
    if (!sentido) return;
    if (evento.key === ' ' && destino?.closest(ACTIVABLES_CON_ESPACIO)) return;
    evento.preventDefault();

    const pagina = control.paginaActiva();
    if (pagina && puedeScrollear(pagina, sentido)) {
      scrollearAdentro(pagina, evento.key, sentido);
      return;
    }
    if (!evento.repeat && !control.enTransicion()) control.paso(sentido);
  };
}

export default function useEntradaPaginador(refControl) {
  useEffect(() => {
    const alGirarRueda = crearManejadorRueda(refControl);
    const { alTocar, alSoltar, alCancelar } = crearManejadoresTouch(refControl);
    const alPresionarTecla = crearManejadorTeclado(refControl);

    // La rueda va con passive: false porque llama a preventDefault cuando el
    // gesto cambia de pantalla (o es inercia ignorada): así no hay rebote
    // elástico ni encadenado hacia otro contenedor. Cuando hay scroll interno
    // disponible no se toca el evento. Touch no cancela nada: passive.
    window.addEventListener('wheel', alGirarRueda, { passive: false });
    window.addEventListener('touchstart', alTocar, { passive: true });
    window.addEventListener('touchend', alSoltar, { passive: true });
    window.addEventListener('touchcancel', alCancelar, { passive: true });
    window.addEventListener('keydown', alPresionarTecla);
    return () => {
      window.removeEventListener('wheel', alGirarRueda);
      window.removeEventListener('touchstart', alTocar);
      window.removeEventListener('touchend', alSoltar);
      window.removeEventListener('touchcancel', alCancelar);
      window.removeEventListener('keydown', alPresionarTecla);
    };
  }, [refControl]);
}
