import {
  forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { ContextoPaginador } from '../hooks/usePaginador';
import useEntradaPaginador from '../hooks/useEntradaPaginador';
import '../styles/paginador.css';

// Tiempos de la transición (ms); deben coincidir con paginador.css.
const DURACION_SALIDA = 800;
const DURACION_ENTRADA = 900;
const DEMORA_ENTRADA = 120;
const DURACION_REDUCIDA = 200;

const dosCifras = n => String(n).padStart(2, '0');
const sinMovimiento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const duracionBloqueo = () => (sinMovimiento() ? DURACION_REDUCIDA : DEMORA_ENTRADA + DURACION_ENTRADA);
const duracionSalida = () => (sinMovimiento() ? DURACION_REDUCIDA : DURACION_SALIDA);

function resolverIndice(paginas, destino) {
  if (typeof destino === 'number') {
    return Number.isInteger(destino) && destino >= 0 && destino < paginas.length ? destino : -1;
  }
  return paginas.findIndex(pagina => pagina.id === destino);
}

// Índice de la página actual. Si su id desapareció de la lista (p. ej. se
// ocultó el resultado), se queda en la misma posición, acotada al total.
function indiceActual(paginas, idActual, ultimoIndice) {
  const indice = paginas.findIndex(pagina => pagina.id === idActual);
  return indice >= 0 ? indice : Math.max(0, Math.min(ultimoIndice, paginas.length - 1));
}

// Páginas consecutivas del mismo grupo: [{ nombre, paginas: [{ id, etiqueta, indice }] }].
function agrupar(paginas) {
  return paginas.reduce((grupos, pagina, indice) => {
    const ultimo = grupos[grupos.length - 1];
    const marca = { id: pagina.id, etiqueta: pagina.etiqueta, indice };
    if (ultimo?.nombre === pagina.grupo) ultimo.paginas.push(marca);
    else grupos.push({ nombre: pagina.grupo, paginas: [marca] });
    return grupos;
  }, []);
}

// Mobile: anterior + 07 / 15. Desktop: 07 / 15 · etiqueta y el mapa de marcas
// por grupo, cada una lleva a su pantalla.
function Indicador({ paginas, actual, onIr, onAnterior }) {
  const total = paginas.length;
  const grupos = useMemo(() => agrupar(paginas), [paginas]);

  return (
    <nav className="paginador-indicador" aria-label="Pantallas">
      <button
        type="button"
        className="paginador-indicador__boton"
        aria-label="Pantalla anterior"
        disabled={actual === 0}
        onClick={onAnterior}
      >
        <span aria-hidden="true">↑</span>
      </button>
      <p className="paginador-indicador__estado">
        <span className="paginador-indicador__numero" aria-hidden="true">
          {dosCifras(actual + 1)} / {dosCifras(total)}
        </span>
        <span className="sr-only">Pantalla {actual + 1} de {total}: </span>
        <span className="paginador-indicador__etiqueta">{paginas[actual].etiqueta}</span>
      </p>
      <ol className="paginador-mapa">
        {grupos.map(grupo => (
          <li
            key={grupo.nombre}
            className="paginador-mapa__grupo"
            data-actual={grupo.paginas.some(marca => marca.indice === actual) || undefined}
          >
            <ol className="paginador-mapa__marcas" aria-label={grupo.nombre}>
              {grupo.paginas.map(marca => (
                <li key={marca.id}>
                  <button
                    type="button"
                    className="paginador-mapa__marca"
                    data-etiqueta={marca.etiqueta}
                    data-vista={marca.indice < actual || undefined}
                    aria-label={marca.etiqueta}
                    aria-current={marca.indice === actual ? 'step' : undefined}
                    onClick={() => onIr(marca.indice)}
                  />
                </li>
              ))}
            </ol>
            <span className="paginador-mapa__nombre" aria-hidden="true">{grupo.nombre}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

// "Siguiente · Claridad ↓": dice adónde lleva. No aparece en la última
// pantalla ni en las que traen su propio botón para avanzar.
function Siguiente({ pagina, onSiguiente }) {
  return (
    <button type="button" className="paginador-siguiente" onClick={onSiguiente}>
      <span className="paginador-siguiente__kicker">Siguiente</span>
      <span className="paginador-siguiente__destino">
        {pagina.etiqueta}
        <span className="paginador-siguiente__flecha" aria-hidden="true">↓</span>
      </span>
    </button>
  );
}

/**
 * Navegación por pantallas de 100dvh, de a una, como una presentación.
 * @param paginas   [{ id, etiqueta, grupo, contenido, ancha?, propioAvance? }] en orden
 *                  ancha: contenido a dos o tres columnas; propioAvance: la
 *                  pantalla trae su botón para seguir (sin "Siguiente").
 * @param bloqueado sin gestos y sin la entrada de la primera pantalla (cargador)
 * @param fondo     capas fijas detrás de las páginas (con acceso al contexto)
 * @param children  capas fijas delante (con acceso al contexto)
 * El ref expone { irA, siguiente, anterior } para quien está fuera del contexto.
 * irA con un id que todavía no existe queda pendiente hasta que se renderice.
 */
const Paginador = forwardRef(function Paginador({ paginas, bloqueado = false, fondo, children }, ref) {
  const [idActual, setIdActual] = useState(() => paginas[0]?.id);
  const [idSaliente, setIdSaliente] = useState(null);
  const [direccion, setDireccion] = useState('adelante');
  const [fase, setFase] = useState('entra');
  const [anuncio, setAnuncio] = useState('');

  const ultimoIndice = useRef(0);
  const finTransicion = useRef(0);
  const timerSalida = useRef(0);
  const destinoPendiente = useRef(null);
  const idEnfocado = useRef(null);
  const nodos = useRef(new Map());
  const estado = useRef({ paginas, actual: 0, bloqueado });

  const total = paginas.length;
  const actual = indiceActual(paginas, idActual, ultimoIndice.current);
  const paginaActual = paginas[actual];
  const paginaSiguiente = paginas[actual + 1];
  const idVisible = paginaActual?.id;

  useLayoutEffect(() => {
    ultimoIndice.current = actual;
    estado.current = { paginas, actual, bloqueado };
  });

  const irA = useCallback((destino) => {
    const { paginas: lista, actual: desde } = estado.current;
    const indice = resolverIndice(lista, destino);
    if (indice < 0) {
      if (typeof destino === 'string') destinoPendiente.current = destino;
      return;
    }
    destinoPendiente.current = null;
    if (indice === desde) return;

    window.clearTimeout(timerSalida.current);
    setDireccion(indice > desde ? 'adelante' : 'atras');
    setIdSaliente(lista[desde].id);
    setIdActual(lista[indice].id);
    setFase('entra');
    estado.current = { ...estado.current, actual: indice };
    finTransicion.current = performance.now() + duracionBloqueo();
    timerSalida.current = window.setTimeout(() => setIdSaliente(null), duracionSalida());
  }, []);

  const siguiente = useCallback(() => irA(estado.current.actual + 1), [irA]);
  const anterior = useCallback(() => irA(estado.current.actual - 1), [irA]);

  useImperativeHandle(ref, () => ({ irA, siguiente, anterior }), [irA, siguiente, anterior]);

  // Destino pedido antes de que su página existiera (resultado recién mostrado).
  useEffect(() => {
    const pendiente = destinoPendiente.current;
    if (pendiente && resolverIndice(paginas, pendiente) >= 0) irA(pendiente);
  }, [paginas, irA]);

  useEffect(() => () => window.clearTimeout(timerSalida.current), []);

  // 'entra' es la posición de partida: se fuerza el cálculo de estilos con ese
  // estado y, antes de pintar, pasa a 'activa' para que el CSS transicione.
  // Sin rAF: no depende de que la pestaña esté al frente. Con el cargador
  // puesto, la primera pantalla espera.
  useLayoutEffect(() => {
    if (bloqueado || fase !== 'entra') return;
    nodos.current.get(idVisible)?.getBoundingClientRect();
    setFase('activa');
  }, [bloqueado, fase, idVisible]);

  // Solo la página actual es interactiva. `inert` por atributo: React 18 no
  // conoce la prop y avisaría.
  useLayoutEffect(() => {
    nodos.current.forEach((nodo, id) => nodo.toggleAttribute('inert', id !== idVisible));
  });

  // Al cambiar de página: scroll interno al borde de llegada, foco y anuncio.
  // La primera activación no mueve el foco (también bajo StrictMode).
  useLayoutEffect(() => {
    const nodo = nodos.current.get(idVisible);
    if (!nodo || idEnfocado.current === idVisible) return;
    nodo.scrollTop = direccion === 'atras' ? nodo.scrollHeight : 0;
    const esPrimera = idEnfocado.current === null;
    idEnfocado.current = idVisible;
    if (esPrimera) return;
    nodo.focus({ preventScroll: true });
    setAnuncio(`Pantalla ${actual + 1} de ${total}: ${paginaActual.etiqueta}`);
  }, [idVisible, direccion, actual, total, paginaActual]);

  const refControl = useRef(null);
  refControl.current = {
    bloqueado: () => estado.current.bloqueado,
    enTransicion: () => performance.now() < finTransicion.current,
    paso: sentido => irA(estado.current.actual + sentido),
    irAExtremo: sentido => irA(sentido < 0 ? 0 : estado.current.paginas.length - 1),
    paginaActiva: () => nodos.current.get(estado.current.paginas[estado.current.actual]?.id) ?? null,
  };
  useEntradaPaginador(refControl);

  const registrar = useCallback((id, nodo) => {
    if (nodo) nodos.current.set(id, nodo);
    else nodos.current.delete(id);
  }, []);

  const estadoDe = (id) => {
    if (id === idVisible) return fase;
    return id === idSaliente ? 'sale' : 'oculta';
  };

  const contexto = useMemo(
    () => ({ actual, total, paginas, irA, siguiente, anterior }),
    [actual, total, paginas, irA, siguiente, anterior],
  );

  return (
    <ContextoPaginador.Provider value={contexto}>
      <main className="paginador">
        {fondo}
        {paginas.map(pagina => (
          <section
            key={pagina.id}
            ref={nodo => registrar(pagina.id, nodo)}
            className={`pagina${pagina.ancha ? ' pagina--ancha' : ''}`}
            data-pagina={pagina.id}
            data-estado={estadoDe(pagina.id)}
            data-direccion={direccion}
            aria-hidden={pagina.id === idVisible ? undefined : 'true'}
            aria-label={pagina.etiqueta}
            tabIndex={-1}
          >
            <div className="pagina__contenido">{pagina.contenido}</div>
          </section>
        ))}
        {paginaActual && (
          <div className="paginador-pie">
            <Indicador paginas={paginas} actual={actual} onIr={irA} onAnterior={anterior} />
            <div className="paginador-pie__centro">
              {paginaSiguiente && !paginaActual.propioAvance && (
                <Siguiente pagina={paginaSiguiente} onSiguiente={siguiente} />
              )}
            </div>
          </div>
        )}
        <p className="sr-only" aria-live="polite">{anuncio}</p>
        {children}
      </main>
    </ContextoPaginador.Provider>
  );
});

export default Paginador;
