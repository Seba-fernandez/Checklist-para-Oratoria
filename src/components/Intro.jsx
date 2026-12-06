import { useEffect, useState } from 'react';
import '../styles/intro.css';
import TextoRevelado from './TextoRevelado';
import usePaginador from '../hooks/usePaginador';
import { retraso, PASO_FILA } from '../utils/revelado';

// Presentación: cinco pantallas del paginador. Cada escena revela sus piezas
// cuando su página pasa a 'activa' (texto-revelado.css).

// Escalonado de la entrada (ms): kicker, título palabra por palabra, cuerpo y
// luego una fila cada PASO_FILA.
const RETRASO_TITULO = 100;
const RETRASO_CUERPO = 480;
const CLAVE_PISTA = 'oratoria-pista-vista';

function leerPistaVista() {
  try { return localStorage.getItem(CLAVE_PISTA) === '1'; }
  catch { return false; }
}

export const ESCENAS_INTRO = [
  {
    kanji: '一',
    kicker: 'Bienvenida',
    titulo: 'Qué bueno que estés acá.',
    cuerpo: 'Este es un lugar para practicar tu forma de hablar en voz alta. A tu ritmo, sin nadie mirando.',
    pista: true,
  },
  {
    kanji: '二',
    kicker: 'Antes de arrancar',
    titulo: 'Tené a mano',
    lista: [
      'Un texto corto para leer en voz alta. Uno o dos minutos alcanza.',
      'El celu para grabarte.',
      'Auriculares, si tenés. Se escucha mucho mejor.',
      'Diez minutos tranquilos.',
    ],
  },
  {
    kanji: '三',
    kicker: 'Cómo funciona',
    titulo: 'Leé, escuchate y marcá.',
    numerada: true,
    lista: [
      'Grabate leyendo el texto.',
      'Escuchate con atención, como si fuera otra persona.',
      'Marcá en la lista lo que notás.',
    ],
  },
  {
    kanji: '四',
    kicker: 'El diagnóstico',
    titulo: 'Después, la IA te devuelve una mirada.',
    cuerpo: 'Con lo que marcaste, te da un puntaje para cada parte de tu forma de hablar. Los criterios salen de libros y estudios de oratoria, que están citados al final. Y te deja una sola cosa para trabajar la próxima vez.',
  },
  {
    kanji: '五',
    kicker: 'Para empezar',
    titulo: 'No hace falta que salga perfecto.',
    cuerpo: 'La idea es escucharte un poco mejor cada vez.',
    cierre: true,
  },
];

function Lista({ items, numerada }) {
  const Etiqueta = numerada ? 'ol' : 'ul';
  return (
    <Etiqueta className="intro-lista">
      {items.map((texto, i) => (
        <li key={texto} className="revela intro-lista__item" style={retraso(RETRASO_CUERPO + i * PASO_FILA)}>
          <span className="intro-lista__marca" aria-hidden="true">{numerada ? i + 1 : null}</span>
          <span>{texto}</span>
        </li>
      ))}
    </Etiqueta>
  );
}

// Escena 1: atajo a la evaluación y, solo en la primera visita, cómo se pasa
// de pantalla. La indicación se apaga con la primera navegación y no vuelve.
function Pista({ onEmpezar, estilo }) {
  const { actual } = usePaginador();
  const [vistaAntes] = useState(leerPistaVista);
  const [vista, setVista] = useState(vistaAntes);

  useEffect(() => {
    if (vista || actual === 0) return;
    try { localStorage.setItem(CLAVE_PISTA, '1'); }
    catch { /* sin storage la pista vuelve a aparecer: no rompe nada */ }
    setVista(true);
  }, [actual, vista]);

  return (
    <div className="revela intro-pista" style={estilo}>
      {!vistaAntes && (
        <p className={`intro-pista__texto${vista ? ' is-vista' : ''}`} aria-hidden="true">
          Deslizá, usá la rueda o las flechas
        </p>
      )}
      <button type="button" className="intro-pista__saltar" onClick={onEmpezar}>
        Ir directo a la evaluación
      </button>
    </div>
  );
}

// `onEmpezar`: lleva a la portada de la evaluación.
export default function EscenaIntro({ escena, onEmpezar }) {
  const pasoFinal = RETRASO_CUERPO + (escena.lista ? escena.lista.length : 1) * PASO_FILA;

  return (
    <article className="intro-escena">
      <div className="intro-escena__contenido">
        <p className="revela intro-kicker">
          <span className="intro-kicker__kanji">{escena.kanji}</span>
          <span className="intro-kicker__sep"> · </span>
          {escena.kicker}
        </p>
        <TextoRevelado className="intro-titulo" texto={escena.titulo} retraso={RETRASO_TITULO} />
        {escena.cuerpo && (
          <p className="revela intro-cuerpo" style={retraso(RETRASO_CUERPO)}>{escena.cuerpo}</p>
        )}
        {escena.lista && <Lista items={escena.lista} numerada={escena.numerada} />}
        {escena.cierre && (
          <div className="revela" style={retraso(pasoFinal)}>
            <button type="button" className="intro-empezar" onClick={onEmpezar}>
              Empezar la evaluación <span className="intro-empezar__flecha" aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>

      {escena.pista && <Pista onEmpezar={onEmpezar} estilo={retraso(pasoFinal + PASO_FILA)} />}
    </article>
  );
}
