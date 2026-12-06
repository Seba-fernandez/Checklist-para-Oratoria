import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { bloques } from '../data/bloques';
import { evaluar } from '../motor/index.js';

const TITULOS = {
  AREA: 'Área crítica',
  'QUE PASA': 'Qué está pasando',
  'PARA LA PROXIMA': 'Para la próxima grabación',
  CRITERIO: 'Criterio aplicado',
};
const DURACION_GUARDADO = 2500;
const FORMATO_FECHA = { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' };

async function pedirIA(payload) {
  const response = await fetch('/api/diagnostico', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `No se pudo completar el análisis (${response.status}).`);
  return data.texto || '';
}

// Separa el texto del modelo en las cuatro secciones que pide el prompt.
// Cada parte: { clave, titulo, lineas } (lineas sin vacías ni negritas).
function partir(texto) {
  const limpiar = cuerpo => cuerpo.split('\n').map(linea => linea.replace(/\*\*/g, '').trim()).filter(Boolean);
  const cortes = [...texto.matchAll(/^##\s*(.+?)\s*$/gm)];
  if (!cortes.length) return texto.trim() ? [{ clave: null, titulo: null, lineas: limpiar(texto) }] : [];
  return cortes.map((corte, i) => {
    const desde = corte.index + corte[0].length;
    const hasta = i + 1 < cortes.length ? cortes[i + 1].index : texto.length;
    const clave = corte[1].toUpperCase();
    return { clave, titulo: TITULOS[clave] || corte[1], lineas: limpiar(texto.slice(desde, hasta)) };
  });
}

/**
 * Diagnóstico de la checklist. La rúbrica se calcula en el navegador al
 * instante; la redacción con IA se pide cada vez que `activo` pasa a true.
 * La última redacción queda aunque el resultado se oculte: de ahí sale el
 * consejo que acompaña la próxima práctica (en el recorrido).
 */
export default function useDiagnostico({ activo, checks, diag, ppm, tituloLectura, sesiones, onGuardar }) {
  // Los ítems marcados llevan el índice: es lo que la rúbrica usa para
  // ponderar por gravedad.
  const marcados = useMemo(() => bloques.flatMap(bloque => bloque.items
    .map((texto, idx) => ({ bloque: bloque.name, idx, texto }))
    .filter(item => checks[`${bloque.id}-${item.idx}`])), [checks]);
  const rubrica = useMemo(() => evaluar(marcados, { ppm }), [marcados, ppm]);

  const [redaccion, setRedaccion] = useState({ estado: 'inactiva', texto: '', error: '' });
  const [intento, setIntento] = useState(0);
  const [guardado, setGuardado] = useState('libre'); // 'libre' | 'guardando' | 'guardado'
  const [errorGuardado, setErrorGuardado] = useState('');
  const timerGuardado = useRef(0);

  // El pedido usa lo marcado al momento de evaluar: cualquier cambio oculta el resultado.
  const datos = useRef(null);
  datos.current = { marcados, diag, ppm, tituloLectura, sesiones, rubrica, onGuardar };

  useEffect(() => () => window.clearTimeout(timerGuardado.current), []);

  // Antes de pintar el resultado, ya en 'cargando': nunca muestra la redacción anterior.
  useLayoutEffect(() => {
    if (!activo) return undefined;
    let vigente = true;
    const { marcados: lista, diag: notas, ppm: velocidad, tituloLectura: titulo } = datos.current;
    setRedaccion(previa => ({ ...previa, estado: 'cargando', error: '' }));
    setGuardado('libre');
    setErrorGuardado('');
    pedirIA({ tipo: 'diagnostico', marcados: lista, diag: notas, ppm: velocidad, titulo })
      .then(texto => vigente && setRedaccion({ estado: 'lista', texto, error: '' }))
      .catch(error => vigente && setRedaccion(previa => ({ ...previa, estado: 'error', error: error.message })));
    return () => { vigente = false; };
  }, [activo, intento]);

  const partes = useMemo(() => partir(redaccion.texto), [redaccion.texto]);

  // Consejo para la próxima práctica: área y acción de la última redacción.
  const consejo = useMemo(() => {
    const proxima = partes.find(parte => parte.clave === 'PARA LA PROXIMA');
    if (!proxima?.lineas.length) return null;
    const area = partes.find(parte => parte.clave === 'AREA');
    return { area: area?.lineas.join(' ') || '', texto: proxima.lineas.join(' ') };
  }, [partes]);

  async function guardar() {
    if (guardado !== 'libre') return;
    const {
      marcados: lista, diag: notas, ppm: velocidad, tituloLectura: titulo, sesiones: historial, rubrica: notasRubrica, onGuardar: alGuardar,
    } = datos.current;
    setGuardado('guardando');
    setErrorGuardado('');
    try {
      let texto = (await pedirIA({
        tipo: 'progreso',
        marcados: lista,
        ppm: velocidad,
        titulo,
        historial: historial || [],
      })).trim();
      texto = texto.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');

      let parsed;
      try { parsed = JSON.parse(texto); }
      catch { parsed = null; }

      // Si el modelo falla, la sesión se guarda igual con las notas de la
      // rúbrica: el historial no depende de la IA.
      const progreso = parsed?.progreso || Object.fromEntries(
        notasRubrica.criterios.map(c => [c.bloque, { nota: c.nota, tendencia: 'estable', detalle: c.descriptor }])
      );

      alGuardar({
        titulo: titulo || `Lectura ${Date.now()}`,
        fecha: new Date().toLocaleString('es-AR', FORMATO_FECHA),
        area: parsed?.area || notasRubrica.areaCritica.bloque,
        resumen: parsed?.resumen || '',
        items: lista.map(item => `[${item.bloque}] ${item.texto}`),
        notas: [notas.problema, notas.ejemplo, notas.correccion].filter(Boolean).join(' · '),
        global: notasRubrica.global,
        ppm: notasRubrica.ppm?.ppm ?? null,
        progreso,
      });
      setGuardado('guardado');
      window.clearTimeout(timerGuardado.current);
      timerGuardado.current = window.setTimeout(() => setGuardado('libre'), DURACION_GUARDADO);
    } catch (exception) {
      setErrorGuardado(exception.message);
      setGuardado('libre');
    }
  }

  return {
    rubrica,
    estado: redaccion.estado,
    error: redaccion.error,
    partes,
    consejo,
    reintentar: () => setIntento(valor => valor + 1),
    guardar,
    guardado,
    errorGuardado,
  };
}
