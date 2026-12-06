import { Fragment } from 'react';
import { retraso as demora } from '../utils/revelado';
import '../styles/texto-revelado.css';

/**
 * Título que entra palabra por palabra: cada palabra sube desde debajo de su
 * línea, dentro de una máscara. El lector de pantalla lee el texto entero
 * (aria-label); las palabras partidas quedan ocultas para no deletrearlas.
 * @param como    etiqueta del encabezado ('h1', 'h2'…)
 * @param texto   el título, tal cual
 * @param acento  palabra que va en bermellón (opcional)
 * @param retraso demora de la primera palabra, en ms
 */
export default function TextoRevelado({ como: Etiqueta = 'h2', texto, acento, retraso = 0, className = '', ...resto }) {
  const palabras = texto.split(' ').filter(Boolean);
  return (
    <Etiqueta {...resto} className={`texto-revelado ${className}`.trim()} aria-label={texto} style={demora(retraso)}>
      {palabras.map((palabra, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="texto-revelado__mascara" aria-hidden="true">
            <span
              className={`texto-revelado__palabra${palabra === acento ? ' texto-revelado__palabra--acento' : ''}`}
              style={{ '--i': i }}
            >
              {palabra}
            </span>
          </span>
        </Fragment>
      ))}
    </Etiqueta>
  );
}
