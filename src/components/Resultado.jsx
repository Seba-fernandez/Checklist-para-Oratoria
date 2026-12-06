import { bloques } from '../data/bloques';
import { FUENTES } from '../motor/index.js';
import { claseNota } from './claseNota';
import TextoRevelado from './TextoRevelado';
import { retraso, PASO_FILA } from '../utils/revelado';

// El resultado se lee sin scroll largo. En pantallas anchas es una sola
// pantalla: notas a un lado, la redacción en una grilla de 2 × 2 al otro.
// En las angostas son tres: las notas; qué trabajar (y guardar); por qué pasa.
// Todas reciben `diagnostico` (hooks/useDiagnostico).

const ORDEN = ['AREA', 'PARA LA PROXIMA', 'QUE PASA', 'CRITERIO'];
const DEL_PORQUE = ['QUE PASA', 'CRITERIO'];
const RETRASO_SECCIONES = 260;

const posicion = clave => (ORDEN.includes(clave) ? ORDEN.indexOf(clave) : ORDEN.length);
const ordenar = partes => [...partes].sort((a, b) => posicion(a.clave) - posicion(b.clave));

function Notas({ rubrica }) {
  const porBloque = new Map(rubrica.criterios.map(c => [c.bloque, c]));
  return (
    <div className="result-notas">
      <header className="result-head">
        <span className="result-stamp revela" aria-hidden="true">声</span>
        <div className="result-overline revela" style={retraso(80)}>Rúbrica aplicada · {rubrica.totalMarcados} puntos marcados</div>
        <TextoRevelado className="result-title" id="resultado-title" texto="Tu diagnóstico" retraso={160} />
        <span className="result-global revela" style={retraso(320)} aria-label={`Nota global ${rubrica.global} sobre 10`}>
          <strong>{rubrica.global}</strong><span>/10</span>
        </span>
      </header>

      <div className="result-scores revela" style={retraso(400)} aria-label="Nota por dimensión">
        {bloques.map(bloque => {
          const c = porBloque.get(bloque.name);
          if (!c) return null;
          return (
            <div className="result-score" key={bloque.id}>
              <span className="result-score-name">
                {bloque.name}
                <em>{c.nivel}</em>
              </span>
              <div className="score-track">
                <div className={`score-fill nota-${claseNota(c.nota)}`} style={{ '--p': Math.min(1, Math.max(0, c.nota / 10)) }} />
              </div>
              <span className="result-score-nota">{c.nota}</span>
            </div>
          );
        })}
      </div>

      {rubrica.ppm && (
        <p className="result-measure revela" style={retraso(460)}>
          Velocidad medida: <strong>{rubrica.ppm.ppm} ppm</strong> ({rubrica.ppm.estado}).
          Franja óptima {rubrica.ppm.optimo[0]}–{rubrica.ppm.optimo[1]} ppm.
        </p>
      )}
    </div>
  );
}

// Encabezado de las pantallas angostas 2 y 3.
function Cabeza({ id, titulo, bajada }) {
  return (
    <header className="result-head result-head--paso">
      <TextoRevelado className="result-title" id={id} texto={titulo} retraso={80} />
      <p className="panel-caption revela" style={retraso(240)}>{bajada}</p>
    </header>
  );
}

function Secciones({ partes }) {
  return (
    <div className="result-sections">
      {partes.map((parte, i) => (
        <section className="result-section revela" key={parte.clave ?? i} style={retraso(RETRASO_SECCIONES + i * PASO_FILA)}>
          {parte.titulo && <h3 className="result-section-title">{parte.titulo}</h3>}
          {parte.lineas.map((linea, j) => <p key={j}>{linea}</p>)}
        </section>
      ))}
    </div>
  );
}

// Redacción en curso o fallida. La rúbrica no depende de la IA.
function Espera({ diagnostico, conReintento }) {
  const { estado, error, rubrica, reintentar } = diagnostico;
  if (estado === 'cargando') {
    return <div className="result-loading"><span className="loading-dot" aria-hidden="true" /> Redactando sobre la rúbrica…</div>;
  }
  if (estado !== 'error' || !conReintento) return null;
  const area = rubrica.areaCritica;
  return (
    <div className="result-error" role="alert">
      <p>{error}</p>
      <p className="result-fallback">
        Las notas igual son válidas: se calculan con la rúbrica, no con la IA. El área a
        trabajar es <strong>{area.bloque}</strong>. {area.correccion}
      </p>
      <button type="button" className="button button-quiet" onClick={reintentar}>Reintentar redacción</button>
    </div>
  );
}

// Criterio, fuentes y evidencia del área crítica (de la rúbrica, no de la IA).
function Criterio({ area, retrasoMs }) {
  const fuentesArea = area.fuentes.map(k => FUENTES[k]?.corto).filter(Boolean).join(' · ');
  return (
    <footer className="result-foot revela" style={retraso(retrasoMs)}>
      <span className="result-crit">[{area.id}] {area.competencia}</span>
      <span className="result-src">{fuentesArea}</span>
      <span className="result-ev">Evidencia: {area.evidencia}</span>
    </footer>
  );
}

// Guardar la práctica en el recorrido: recién cuando la redacción llegó.
function Guardar({ diagnostico, retrasoMs }) {
  const { estado, guardar, guardado, errorGuardado } = diagnostico;
  if (estado !== 'lista') return null;
  return (
    <div className="save-row revela" style={retraso(retrasoMs)}>
      <button type="button" className="button button-save" onClick={guardar} disabled={guardado !== 'libre'}>
        {guardado === 'guardando' ? 'Guardando…' : guardado === 'guardado' ? 'Guardado en tu recorrido' : 'Guardar esta práctica'}
      </button>
      {errorGuardado && <p className="result-save-error" role="alert">{errorGuardado}</p>}
    </div>
  );
}

// Pantalla ancha: todo junto.
export default function Resultado({ diagnostico }) {
  const partes = diagnostico.estado === 'lista' ? ordenar(diagnostico.partes) : [];
  return (
    <section className="result-grid" aria-labelledby="resultado-title">
      <Notas rubrica={diagnostico.rubrica} />
      <div className="result-lectura">
        <Espera diagnostico={diagnostico} conReintento />
        <Secciones partes={partes} />
        <Criterio area={diagnostico.rubrica.areaCritica} retrasoMs={RETRASO_SECCIONES + partes.length * PASO_FILA} />
        <Guardar diagnostico={diagnostico} retrasoMs={RETRASO_SECCIONES + (partes.length + 1) * PASO_FILA} />
      </div>
    </section>
  );
}

// Pantallas angostas: 1 · notas.
export function ResultadoNotas({ diagnostico }) {
  return (
    <section className="result-wrap" aria-labelledby="resultado-title">
      <Notas rubrica={diagnostico.rubrica} />
    </section>
  );
}

// 2 · qué trabajar: área crítica, la acción para la próxima y guardar.
export function ResultadoTrabajo({ diagnostico }) {
  const partes = diagnostico.estado === 'lista'
    ? ordenar(diagnostico.partes).filter(parte => !DEL_PORQUE.includes(parte.clave))
    : [];
  return (
    <section className="result-wrap" aria-labelledby="resultado-trabajo-title">
      <Cabeza id="resultado-trabajo-title" titulo="Qué trabajar" bajada="Una sola cosa, para la próxima grabación" />
      <Espera diagnostico={diagnostico} conReintento />
      <Secciones partes={partes} />
      <Guardar diagnostico={diagnostico} retrasoMs={RETRASO_SECCIONES + partes.length * PASO_FILA} />
    </section>
  );
}

// 3 · por qué pasa y de qué criterio sale.
export function ResultadoPorque({ diagnostico }) {
  const partes = diagnostico.estado === 'lista'
    ? ordenar(diagnostico.partes).filter(parte => DEL_PORQUE.includes(parte.clave))
    : [];
  return (
    <section className="result-wrap" aria-labelledby="resultado-porque-title">
      <Cabeza id="resultado-porque-title" titulo="Por qué pasa" bajada="Y de dónde sale este diagnóstico" />
      <Espera diagnostico={diagnostico} />
      <Secciones partes={partes} />
      <Criterio area={diagnostico.rubrica.areaCritica} retrasoMs={RETRASO_SECCIONES + partes.length * PASO_FILA} />
    </section>
  );
}
