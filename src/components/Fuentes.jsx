import { FUENTES, CRITERIOS } from '../motor/index.js';
import TextoRevelado from './TextoRevelado';
import { retraso, PASO_FILA } from '../utils/revelado';

const ORDEN = ['pscr', 'nca', 'mcer', 'rae', 'rodero2016', 'brysbaert2019'];
const RETRASO_LISTA = 300;
export const TOTAL_FUENTES = ORDEN.length;

// El criterio y cómo se calcula la nota; después las fuentes. En pantallas
// anchas van las seis en una grilla de 3 × 2, todas a la vista; en las
// angostas, de a tres por pantalla y cada una se abre para leerla entera.

export default function Fuentes({ compacto }) {
  return (
    <section className="panel sources-panel" aria-labelledby="fuentes-title">
      <div className="panel-head">
        <span className="panel-mark revela" aria-hidden="true">08</span>
        <TextoRevelado className="panel-title" id="fuentes-title" texto="De dónde sale el criterio" retraso={80} />
        <p className="panel-caption revela" style={retraso(400)}>
          Ningún umbral ni descriptor sin fuente declarada
        </p>
      </div>

      <p className="sources-intro revela" style={retraso(480)}>
        La nota de cada dimensión se calcula en código con una rúbrica fija, no la
        decide el modelo: la IA recibe el resultado ya hecho y solo lo redacta. Seis
        fuentes fijan los criterios; están en la pantalla siguiente.
      </p>

      <details className="sources-method revela" style={retraso(560)} open={!compacto}>
        <summary>Cómo se calcula la nota</summary>
        <p>
          Cada indicador de la checklist declara una gravedad de 1 a 3: 3 compromete la
          comprensión del mensaje, 2 lo percibe con claridad quien escucha, 1 es un
          refinamiento. La nota de la dimensión es{' '}
          <code>10 − (gravedad marcada / gravedad total) × 9</code>, redondeada y acotada
          entre 1 y 10. Pondera por gravedad y no por cantidad, así dos fallos leves no
          pesan lo mismo que uno que rompe la inteligibilidad.
        </p>
        <p>
          En Ritmo, si cargás las palabras por minuto reales, la medición pesa la mitad de
          la nota y queda indicado como evidencia medida, no autoevaluada.
        </p>
      </details>
    </section>
  );
}

function DetalleFuente({ fuente, usan }) {
  return (
    <>
      <p className="source-cite">{fuente.cita}</p>
      <p className="source-gives">{fuente.aporta}</p>
      <p className="source-used">Aplica a: {usan.join(', ')}</p>
      {fuente.url && (
        <a className="source-link" href={fuente.url} target="_blank" rel="noreferrer noopener">
          Ver fuente <span aria-hidden="true">↗</span>
        </a>
      )}
    </>
  );
}

// `desde`/`hasta`: el tramo de fuentes de esta pantalla (por defecto, todas).
export function ListaFuentes({ compacto, desde = 0, hasta = ORDEN.length }) {
  const tramo = hasta - desde < ORDEN.length ? `${desde + 1} a ${hasta} de ${ORDEN.length}` : null;
  const idTitulo = `fuentes-${desde + 1}-title`;
  return (
    <section className="panel sources-panel" aria-labelledby={idTitulo}>
      <div className="panel-head">
        <TextoRevelado className="panel-title" id={idTitulo} texto="Las seis fuentes" retraso={80} />
        {tramo && <p className="panel-caption revela" style={retraso(240)}>{tramo}</p>}
      </div>

      <ol
        className={`sources-list${compacto ? ' sources-list--plegada' : ''}`}
        style={{ counterReset: `fuente ${desde}` }}
      >
        {ORDEN.slice(desde, hasta).map((clave, i) => {
          const fuente = FUENTES[clave];
          if (!fuente) return null;
          const usan = CRITERIOS.filter(c => c.fuentes.includes(clave)).map(c => c.bloque);
          return (
            <li className="source-item revela" key={clave} style={retraso(RETRASO_LISTA + i * PASO_FILA)}>
              {compacto ? (
                <details className="source-pliegue">
                  <summary>
                    <span className="source-short">{fuente.corto}</span>
                    <span className="source-kind">{fuente.tipo}</span>
                  </summary>
                  <DetalleFuente fuente={fuente} usan={usan} />
                </details>
              ) : (
                <>
                  <p className="source-kind">{fuente.tipo}</p>
                  <DetalleFuente fuente={fuente} usan={usan} />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
