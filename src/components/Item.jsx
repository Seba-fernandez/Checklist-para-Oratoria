import { retraso } from '../utils/revelado';

// El tilde se dibuja siempre en el DOM; el CSS lo revela con stroke-dashoffset.
// `retrasoMs` es la demora de su entrada (texto-revelado.css).
export default function Item({ texto, checked, onToggle, retrasoMs = 0 }) {
  return (
    <button type="button" className="check-item revela" aria-pressed={checked} onClick={onToggle} style={retraso(retrasoMs)}>
      <span className="check-box" aria-hidden="true">
        <svg width="11" height="9" viewBox="0 0 12 10" fill="none"><path d="M1 5L4.5 8.5L11 1" pathLength="1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="check-label">{texto}</span>
    </button>
  );
}
