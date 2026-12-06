import Item from './Item';
import TextoRevelado from './TextoRevelado';
import { retraso, PASO_FILA } from '../utils/revelado';

// Escalonado de la entrada (ms): numeral, título, bajada y luego los ítems.
const RETRASO_TITULO = 80;
const RETRASO_BAJADA = 300;
const RETRASO_ITEMS = 380;

// Cada bloque es una pantalla del paginador: sus piezas se revelan cuando su
// página se activa (texto-revelado.css).
export default function Bloque({ bloque, checks, onToggle }) {
  const count = bloque.items.filter((_, i) => checks[`${bloque.id}-${i}`]).length;

  return (
    <section className="block-card" aria-labelledby={`bloque-${bloque.id}`}>
      <div className="block-head">
        <span className="block-index revela" aria-hidden="true">0{bloque.id}</span>
        <TextoRevelado className="block-title" id={`bloque-${bloque.id}`} texto={bloque.name} retraso={RETRASO_TITULO} />
        <p className="block-subtitle revela" style={retraso(RETRASO_BAJADA)}>{bloque.subtitle}</p>
        <span
          className={`block-count revela${count ? ' is-active' : ''}`}
          style={retraso(RETRASO_BAJADA)}
          aria-label={`${count} de ${bloque.items.length} marcados`}
        >
          {count} / {bloque.items.length}
        </span>
      </div>
      <div className="block-items">
        {bloque.items.map((texto, i) => (
          <Item
            key={texto}
            texto={texto}
            retrasoMs={RETRASO_ITEMS + i * PASO_FILA}
            checked={!!checks[`${bloque.id}-${i}`]}
            onToggle={() => onToggle(bloque.id, i)}
          />
        ))}
      </div>
    </section>
  );
}
