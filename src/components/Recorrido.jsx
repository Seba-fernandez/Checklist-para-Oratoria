import { useEffect, useRef, useState } from 'react';
import { claseNota } from './claseNota';
import '../styles/recorrido.css';

const TENDENCIAS = {
  mejorando: { icono: '↗', color: '#526e43' },
  estable: { icono: '→', color: '#9a743d' },
  empeorando: { icono: '↘', color: '#a84935' },
};
const HOVER_FINO = '(hover: hover) and (pointer: fine)';

const cuentaPracticas = n => (n === 1 ? '1 práctica guardada' : `${n} prácticas guardadas`);

function Score({ nombre, nota, tendencia, detalle }) {
  const estado = TENDENCIAS[tendencia] || TENDENCIAS.estable;
  return (
    <div className="history-score" title={detalle || undefined}>
      <span className="history-score-name">{nombre}</span>
      <div className="score-track"><div className={`score-fill nota-${claseNota(nota)}`} style={{ '--p': Math.min(1, Math.max(0, Number(nota) / 10)) || 0 }} /></div>
      <span className="history-score-value">{nota}</span>
      <span className="history-trend" style={{ color: estado.color }} aria-label={tendencia || 'estable'}>{estado.icono}</span>
    </div>
  );
}

// Qué practicar ahora: el consejo del último diagnóstico de esta visita o, si
// no hay, el área y el resumen de la última práctica guardada.
function Foco({ consejo, ultima }) {
  const foco = consejo
    ? { titulo: consejo.area, texto: consejo.texto, origen: 'De tu último diagnóstico' }
    : ultima && { titulo: ultima.area, texto: ultima.resumen, origen: `De tu práctica del ${ultima.fecha}` };
  if (!foco?.titulo && !foco?.texto) return null;
  return (
    <section className="recorrido__foco" aria-labelledby="recorrido-foco">
      <h3 className="recorrido__kicker" id="recorrido-foco">Para tu próxima grabación</h3>
      {foco.titulo && <p className="recorrido__foco-area">{foco.titulo}</p>}
      {foco.texto && <p className="recorrido__foco-texto">{foco.texto}</p>}
      <p className="recorrido__foco-origen">{foco.origen}</p>
    </section>
  );
}

function Sesion({ sesion, numero, abierta, onAlternar, onBorrar }) {
  return (
    <article className="history-session">
      <button type="button" className="history-session-toggle" aria-expanded={abierta} onClick={onAlternar}>
        <span className="history-session-top"><span>Práctica {numero}</span><span>{sesion.fecha}</span></span>
        <span className="history-session-name">{sesion.titulo || 'Lectura sin título'}</span>
        <span className="history-session-area">
          <span aria-hidden="true">{abierta ? '−' : '+'}</span> {sesion.area}
          {Number.isFinite(sesion.global) && <em className="history-session-tag">{sesion.global}/10</em>}
          {Number.isFinite(sesion.ppm) && <em className="history-session-tag">{sesion.ppm} ppm</em>}
        </span>
      </button>

      {abierta && (
        <div className="history-detail">
          {sesion.resumen && <p>{sesion.resumen}</p>}
          {sesion.progreso && (
            <details>
              <summary>Evaluación por área</summary>
              {Object.entries(sesion.progreso).map(([bloque, data]) => data ? (
                <Score key={bloque} nombre={bloque} nota={data.nota || 0} tendencia={data.tendencia} />
              ) : null)}
            </details>
          )}
          {sesion.items?.length > 0 && (
            <details>
              <summary>Puntos marcados ({sesion.items.length})</summary>
              <ul>{sesion.items.map((item, itemIndex) => <li key={`${item}-${itemIndex}`}>{item}</li>)}</ul>
            </details>
          )}
          {sesion.notas && (
            <details>
              <summary>Tus notas</summary>
              <p>{sesion.notas}</p>
            </details>
          )}
          <button
            type="button"
            className="history-delete"
            onClick={() => {
              if (window.confirm('¿Borrar esta práctica del historial?')) onBorrar(sesion.id);
            }}
          >
            Borrar práctica
          </button>
        </div>
      )}
    </article>
  );
}

/**
 * Tu recorrido: una pestaña de papel en el borde que se despliega como una
 * hoja. Con mouse se abre al apuntarla; con touch o teclado, al tocarla.
 * No se cierra sola (ni al salir el mouse ni al tocar afuera): solo con ×,
 * Esc o la pestaña. No es modal: no atrapa el foco. Adentro, la rueda, el
 * swipe y las flechas son de la hoja, no del paginador (data-sin-paginar).
 */
export default function Recorrido({ sesiones, consejo, onBorrar }) {
  const [abierto, setAbierto] = useState(false);
  const [sesionAbierta, setSesionAbierta] = useState(null);
  const refPestana = useRef(null);
  // Abierta al apuntarla y el puntero sigue ahí: el clic que suele venir
  // después no la cierra.
  const abiertoPorHover = useRef(false);

  const progreso = sesiones[0]?.progreso || null;

  function cerrar() {
    setAbierto(false);
    refPestana.current?.focus();
  }

  useEffect(() => {
    if (!abierto) return undefined;
    const alPresionarTecla = (evento) => {
      if (evento.key !== 'Escape') return;
      setAbierto(false);
      refPestana.current?.focus();
    };
    document.addEventListener('keydown', alPresionarTecla);
    return () => document.removeEventListener('keydown', alPresionarTecla);
  }, [abierto]);

  function alApuntar() {
    if (abierto || !window.matchMedia(HOVER_FINO).matches) return;
    abiertoPorHover.current = true;
    setAbierto(true);
  }

  function alTocarPestana() {
    if (abiertoPorHover.current) {
      abiertoPorHover.current = false;
      return;
    }
    setAbierto(valor => !valor);
  }

  return (
    <div className={`recorrido${abierto ? ' recorrido--abierto' : ''}`}>
      <button
        ref={refPestana}
        type="button"
        className="recorrido__pestana"
        aria-expanded={abierto}
        aria-controls="recorrido-hoja"
        aria-label={`Tu recorrido, ${cuentaPracticas(sesiones.length)}`}
        onMouseEnter={alApuntar}
        onMouseLeave={() => { abiertoPorHover.current = false; }}
        onClick={alTocarPestana}
      >
        <span className="recorrido__sello" aria-hidden="true">録</span>
        <span className="recorrido__rotulo" aria-hidden="true"><span className="recorrido__tu">Tu </span>recorrido</span>
      </button>

      <section
        id="recorrido-hoja"
        className="recorrido__hoja"
        aria-labelledby="recorrido-titulo"
        data-sin-paginar=""
        inert={abierto ? undefined : ''}
      >
        <header className="recorrido__cabeza">
          <h2 className="recorrido__titulo" id="recorrido-titulo">Tu recorrido</h2>
          <p className="recorrido__cuenta">{cuentaPracticas(sesiones.length)}</p>
          <button type="button" className="recorrido__cerrar" aria-label="Cerrar tu recorrido" onClick={cerrar}>
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="recorrido__cuerpo">
          <Foco consejo={consejo} ultima={sesiones[0]} />

          {progreso && (
            <section className="history-progress" aria-labelledby="recorrido-progreso">
              <h3 className="recorrido__kicker" id="recorrido-progreso">Progreso de tu práctica</h3>
              {Object.entries(progreso).map(([bloque, data]) => data?.nota ? (
                <Score key={bloque} nombre={bloque} nota={data.nota} tendencia={data.tendencia} detalle={data.detalle} />
              ) : null)}
            </section>
          )}

          {sesiones.length === 0 ? (
            <p className="history-empty">Cuando guardes una práctica, la vas a encontrar acá.</p>
          ) : (
            <div className="history-list">
              {sesiones.map((sesion, index) => (
                <Sesion
                  key={sesion.id}
                  sesion={sesion}
                  numero={sesiones.length - index}
                  abierta={sesionAbierta === sesion.id}
                  onAlternar={() => setSesionAbierta(actual => (actual === sesion.id ? null : sesion.id))}
                  onBorrar={onBorrar}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
