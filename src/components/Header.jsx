import TextoRevelado from './TextoRevelado';
import { retraso } from '../utils/revelado';

export default function Header({ tituloLectura, onTituloLectura }) {
  return (
    <header className="hero">
      <span className="hero-seal revela" aria-hidden="true">声</span>
      <p className="hero-kicker revela" style={retraso(80)}>Curso de oratoria · Escucha activa</p>
      <TextoRevelado como="h1" texto="Checklist de Oratoria" acento="Oratoria" retraso={160} />
      <p className="hero-lead revela" style={retraso(420)}>
        Grabate leyendo, escuchate con calma y marcá lo que notás. Al final te queda
        una sola cosa concreta para trabajar en la próxima lectura.
      </p>
      <label className="reading-field revela" style={retraso(520)}>
        <span className="eyebrow">Tu práctica de hoy</span>
        <input
          className="reading-input"
          type="text"
          autoComplete="off"
          placeholder="Nombre de la lectura (opcional)"
          value={tituloLectura}
          onChange={event => onTituloLectura(event.target.value)}
        />
      </label>
    </header>
  );
}
