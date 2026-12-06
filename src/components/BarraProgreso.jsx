import usePaginador from '../hooks/usePaginador';

// Barra fija ultrafina de avance. Solo se ve en las pantallas del `grupo`
// indicado (la evaluación); el texto queda para lectores de pantalla.
export default function BarraProgreso({ seleccionados, total, grupo }) {
  const { paginas, actual } = usePaginador();
  const visible = paginas[actual]?.grupo === grupo;
  const porcentaje = total ? seleccionados / total : 0;
  const sinMarcas = seleccionados === 0;

  return (
    <section className={`progress-card${visible ? ' is-visible' : ''}`} aria-label="Avance de la checklist">
      <div className="progress-top sr-only">
        <h2 className="progress-title">Escucha con atención</h2>
        <span className="progress-count">{seleccionados} de {total}</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Puntos de escucha marcados"
        aria-valuemin="0"
        aria-valuemax={total}
        aria-valuenow={seleccionados}
      >
        <div className="progress-fill" style={{ '--p': porcentaje }} />
      </div>
      <p className="progress-note sr-only">
        {sinMarcas
          ? 'Marcá los puntos que reconocés en tu grabación.'
          : `Ya identificaste ${seleccionados} ${seleccionados === 1 ? 'punto' : 'puntos'} para trabajar.`}
      </p>
    </section>
  );
}
