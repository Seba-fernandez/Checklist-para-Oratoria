import { useCallback, useEffect, useRef, useState } from 'react';
import usePaginador from '../hooks/usePaginador';
import '../styles/boton-diagnostico.css';
import { crearEnso } from '../utils/enso';

const AVISO = 'Completá la evaluación';
const DURACION_AVISO = 2200;

// Ensō de pincel a escala 40×40: fino en los extremos, más grueso abajo a la
// izquierda y con el hueco arriba a la derecha (mismo gesto que el cargador).
// Alrededor, un anillo fino que se llena con lo marcado.
const ICONO_ENSO = crearEnso({ cx: 20, cy: 20, radio: 11, grosorMin: 1, grosorMax: 4.6, ruido: 0.05, pasos: 72, decimales: 2 }).forma;

/**
 * Botón fijo que lleva al diagnóstico. Dice qué hace ("Ver diagnóstico") y el
 * anillo muestra cuánto de la checklist está marcado.
 * Sin puntos marcados no usa `disabled` (debe poder clickearse): tiembla y avisa.
 * @param ocultoEn ids de las pantallas donde sobra (bienvenida y resultado)
 */
export default function BotonDiagnostico({ marcados, total, ocultoEn, onEvaluar }) {
  const { paginas, actual } = usePaginador();
  const [aviso, setAviso] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  const botonRef = useRef(null);
  const timerAviso = useRef(0);
  const frameTemblor = useRef(0);
  const frameAnuncio = useRef(0);

  const habilitado = marcados > 0;
  const oculto = ocultoEn.has(paginas[actual]?.id);

  // Limpieza de timer y frame pendientes al desmontar
  useEffect(() => () => {
    window.clearTimeout(timerAviso.current);
    window.cancelAnimationFrame(frameTemblor.current);
    window.cancelAnimationFrame(frameAnuncio.current);
  }, []);

  // Reinicia el temblor: quita la clase y la vuelve a poner en el próximo frame
  const temblar = useCallback(() => {
    const el = botonRef.current;
    if (!el) return;
    window.cancelAnimationFrame(frameTemblor.current);
    el.classList.remove('bd__btn--tiembla');
    frameTemblor.current = window.requestAnimationFrame(() => {
      el.classList.add('bd__btn--tiembla');
    });
  }, []);

  function manejarClic() {
    if (habilitado) {
      onEvaluar();
      return;
    }
    temblar();
    setAviso(true);
    // Vaciar y reescribir en el próximo frame: así re-anuncia aunque se toque dos veces seguidas.
    setAnuncio('');
    window.cancelAnimationFrame(frameAnuncio.current);
    frameAnuncio.current = window.requestAnimationFrame(() => setAnuncio(AVISO));
    window.clearTimeout(timerAviso.current);
    timerAviso.current = window.setTimeout(() => {
      setAviso(false);
      setAnuncio('');
    }, DURACION_AVISO);
  }

  const etiqueta = habilitado
    ? `Ver diagnóstico, ${marcados} de ${total} puntos marcados`
    : 'Ver diagnóstico, todavía sin puntos marcados';

  return (
    <div className={`bd${oculto ? ' bd--oculto' : ''}`} inert={oculto ? '' : undefined}>
      <button
        ref={botonRef}
        type="button"
        className="bd__btn"
        aria-disabled={!habilitado}
        aria-label={etiqueta}
        onClick={manejarClic}
        onAnimationEnd={(e) => e.target === e.currentTarget && e.currentTarget.classList.remove('bd__btn--tiembla')}
      >
        <span className="bd__disco">
          <svg className="bd__icono" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" focusable="false">
            <circle className="bd__anillo-fondo" cx="20" cy="20" r="18" />
            <circle
              className="bd__anillo"
              cx="20"
              cy="20"
              r="18"
              pathLength="1"
              style={{ '--p': total ? marcados / total : 0 }}
            />
            <path className="bd__enso" d={ICONO_ENSO} />
          </svg>
        </span>
        <span className="bd__texto bd__texto--largo" aria-hidden="true">Ver diagnóstico</span>
        <span className="bd__texto bd__texto--corto" aria-hidden="true">Diagnóstico</span>
      </button>

      {/* Globito visual; el anuncio para lector de pantalla va en la región live */}
      <div className={`bd__aviso${aviso ? ' bd__aviso--visible' : ''}`} aria-hidden="true">{AVISO}</div>
      <div className="bd__sr sr-only" aria-live="polite">{anuncio}</div>
    </div>
  );
}
