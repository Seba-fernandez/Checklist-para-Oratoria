import TextoRevelado from './TextoRevelado';
import { retraso, PASO_FILA } from '../utils/revelado';

const RETRASO_CAMPOS = 420;

const CAMPOS = [
  { key: 'problema', label: 'Qué te llamó la atención', placeholder: 'Ej.: bajo la voz al terminar las oraciones', type: 'input' },
  { key: 'ejemplo', label: 'Un momento concreto', placeholder: 'Ej.: en el minuto 1:20 corté la frase sin pausa', type: 'input' },
  { key: 'correccion', label: 'Qué querés probar la próxima vez', placeholder: 'Ej.: marcar cada coma antes de empezar a leer', type: 'textarea' },
];

// `children`: la fila de acciones (Limpiar / Ver mi diagnóstico), que App pasa
// para que el CTA quede en la misma pantalla que las notas.
export default function Diagnostico({ valores, onChange, children }) {
  return (
    <section className="panel diagnostic-panel" aria-labelledby="diagnostico-title">
      <div className="panel-head">
        <span className="panel-mark revela" aria-hidden="true">07</span>
        <TextoRevelado className="panel-title" id="diagnostico-title" texto="Tus notas de escucha" retraso={80} />
        <p className="panel-caption revela" style={retraso(340)}>Opcional · ayudan a dar contexto al análisis con IA</p>
      </div>
      <div className="diagnostic-fields">
        {CAMPOS.map(({ key, label, placeholder, type }, i) => (
          <div className="field-group revela" key={key} style={retraso(RETRASO_CAMPOS + i * PASO_FILA)}>
            <label className="field-label" htmlFor={`nota-${key}`}>{label}</label>
            {type === 'textarea' ? (
              <textarea id={`nota-${key}`} className="text-field" autoComplete="off" placeholder={placeholder} value={valores[key]} onChange={event => onChange(key, event.target.value)} />
            ) : (
              <input id={`nota-${key}`} className="text-field" type="text" autoComplete="off" placeholder={placeholder} value={valores[key]} onChange={event => onChange(key, event.target.value)} />
            )}
          </div>
        ))}
      </div>
      <div className="revela" style={retraso(RETRASO_CAMPOS + CAMPOS.length * PASO_FILA)}>{children}</div>
    </section>
  );
}
