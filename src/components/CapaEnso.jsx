import usePaginador from '../hooks/usePaginador';
import '../styles/capa-enso.css';

// Ensō de continuidad: una capa fija detrás de las páginas que se reacomoda
// en cada cambio de pantalla. Las posiciones se repiten cada POSICIONES.length
// páginas; el giro se acumula para que siempre gire hacia el mismo lado.
const POSICIONES = [
  { x: 18, y: -8, escala: 1 },
  { x: -24, y: 10, escala: 0.8 },
  { x: 22, y: 16, escala: 1.14 },
  { x: -14, y: -16, escala: 0.92 },
  { x: 0, y: 0, escala: 1.3 },
  { x: 26, y: -14, escala: 0.86 },
  { x: -20, y: 14, escala: 1.06 },
];
const GIRO_POR_PAGINA = 52; // grados

export default function CapaEnso() {
  const { actual } = usePaginador();
  const { x, y, escala } = POSICIONES[actual % POSICIONES.length];
  const estilo = {
    '--enso-x': `${x}vw`,
    '--enso-y': `${y}vh`,
    '--enso-escala': escala,
    '--enso-giro': `${actual * GIRO_POR_PAGINA}deg`,
  };

  return (
    <div className="capa-enso" aria-hidden="true">
      <svg className="capa-enso__circulo" style={estilo} viewBox="0 0 100 100" focusable="false">
        <path d="M50 0.5 A49.5 49.5 0 1 1 26.15 6.62" />
      </svg>
    </div>
  );
}
