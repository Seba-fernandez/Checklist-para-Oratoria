import { useEffect, useRef, useState } from 'react';
import { bloques } from './data/bloques';
import Header from './components/Header';
import Bloque from './components/Bloque';
import Diagnostico from './components/Diagnostico';
import Resultado, { ResultadoNotas, ResultadoTrabajo, ResultadoPorque } from './components/Resultado';
import Recorrido from './components/Recorrido';
import Medicion from './components/Medicion';
import Fuentes, { ListaFuentes, TOTAL_FUENTES } from './components/Fuentes';
import Cargador from './components/Cargador';
import EscenaIntro, { ESCENAS_INTRO } from './components/Intro';
import BotonDiagnostico from './components/BotonDiagnostico';
import Paginador from './components/Paginador';
import CapaEnso from './components/CapaEnso';
import BarraProgreso from './components/BarraProgreso';
import useDiagnostico from './hooks/useDiagnostico';
import useMedia from './hooks/useMedia';

const DIAGNOSTICO_VACIO = { problema: '', ejemplo: '', correccion: '' };
const MEDICION_VACIA = { palabras: '', minutos: '', segundos: '' };
const CLAVE_HISTORIAL = 'oratoria-historial';
const DURACION_AVISO = 2200;
const GRUPOS = { bienvenida: 'Bienvenida', evaluacion: 'Evaluación', cierre: 'Cierre' };
const PAGINA_PORTADA = 'portada';
const PAGINA_RESULTADO = 'resultado';
// Desde acá el resultado y las fuentes entran a varias columnas en una sola
// pantalla; más chico, se reparten en pantallas consecutivas.
const CONSULTA_ANCHA = '(min-width: 1200px) and (min-height: 760px)';
const IDS_INTRO = ESCENAS_INTRO.map((_, i) => `intro-${i + 1}`);
const MITAD_FUENTES = Math.ceil(TOTAL_FUENTES / 2);

// Palabras por minuto a partir de lo que cargo el alumno. Si falta un dato,
// devuelve undefined y el criterio de Ritmo queda solo autoevaluado.
function calcularPpm({ palabras, minutos, segundos }) {
  const p = Number(palabras);
  const seg = Number(minutos || 0) * 60 + Number(segundos || 0);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(seg) || seg < 10) return undefined;
  return (p / seg) * 60;
}

function cargarSesiones() {
  try {
    const guardado = localStorage.getItem(CLAVE_HISTORIAL);
    if (!guardado) return [];
    const datos = JSON.parse(guardado);
    return Array.isArray(datos) ? datos.filter(Boolean) : [];
  } catch {
    // JSON corrupto: se guarda aparte en vez de descartarlo en silencio, porque
    // el efecto de abajo pisaria el historial con [] y se perderia entero.
    try {
      const crudo = localStorage.getItem(CLAVE_HISTORIAL);
      if (crudo) localStorage.setItem(`${CLAVE_HISTORIAL}-corrupto`, crudo);
    } catch { /* el navegador no deja escribir: no hay nada mas que hacer */ }
    return [];
  }
}

export default function App() {
  const [checks, setChecks] = useState({});
  const [diag, setDiag] = useState(DIAGNOSTICO_VACIO);
  const [mostrarResultado, setMostrar] = useState(false);
  const [tituloLectura, setTituloLectura] = useState('');
  const [medicion, setMedicion] = useState(MEDICION_VACIA);
  const [sesiones, setSesiones] = useState(cargarSesiones);
  const [cargando, setCargando] = useState(true);
  const [hintResaltado, setHintResaltado] = useState(false);
  const compacto = !useMedia(CONSULTA_ANCHA);
  const refPaginador = useRef(null);
  const refPrimario = useRef(null);
  const timerHint = useRef(0);
  const frameTemblor = useRef(0);

  useEffect(() => () => {
    window.clearTimeout(timerHint.current);
    window.cancelAnimationFrame(frameTemblor.current);
  }, []);

  // No reescribir el storage en el primer render: si la carga fallo, meteria [] encima.
  const primerRender = useRef(true);
  useEffect(() => {
    if (primerRender.current) { primerRender.current = false; return; }
    try {
      localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(sesiones));
    } catch {
      // La checklist sigue funcionando aunque el navegador no permita guardar.
    }
  }, [sesiones]);

  const ppm = calcularPpm(medicion);

  const totalItems = bloques.reduce((total, bloque) => total + bloque.items.length, 0);
  const seleccionados = Object.values(checks).filter(Boolean).length;
  const sinMarcas = seleccionados === 0;

  const diagnostico = useDiagnostico({
    activo: mostrarResultado, checks, diag, ppm, tituloLectura, sesiones, onGuardar: guardarSesion,
  });

  const irA = destino => refPaginador.current?.irA(destino);
  const irAPortada = () => irA(PAGINA_PORTADA);

  function toggle(blockId, itemIdx) {
    const key = `${blockId}-${itemIdx}`;
    setChecks(prev => ({ ...prev, [key]: !prev[key] }));
    setMostrar(false);
  }

  function guardarSesion(sesion) {
    setSesiones(prev => [{ ...sesion, id: Date.now() }, ...prev]);
  }

  function borrarSesion(id) {
    setSesiones(prev => prev.filter(sesion => sesion.id !== id));
  }

  function resetAll() {
    setChecks({});
    setDiag(DIAGNOSTICO_VACIO);
    setTituloLectura('');
    setMedicion(MEDICION_VACIA);
    setMostrar(false);
    irAPortada();
  }

  // La página del resultado recién existe en el próximo render: el paginador
  // deja el destino pendiente y navega cuando aparece.
  function evaluar() {
    setMostrar(true);
    irA(PAGINA_RESULTADO);
  }

  // Primario sin marcas: no evalúa; tiembla (como el botón flotante) y resalta el aviso.
  function intentarEvaluar() {
    if (!sinMarcas) {
      evaluar();
      return;
    }
    const boton = refPrimario.current;
    if (boton) {
      window.cancelAnimationFrame(frameTemblor.current);
      boton.classList.remove('button--tiembla');
      frameTemblor.current = window.requestAnimationFrame(() => boton.classList.add('button--tiembla'));
    }
    setHintResaltado(true);
    window.clearTimeout(timerHint.current);
    timerHint.current = window.setTimeout(() => setHintResaltado(false), DURACION_AVISO);
  }

  const acciones = (
    <>
      <div className="action-row">
        <button type="button" className="button button-quiet" onClick={resetAll}>Limpiar</button>
        <button
          ref={refPrimario}
          type="button"
          className="button button-primary"
          onClick={intentarEvaluar}
          onAnimationEnd={e => e.target === e.currentTarget && e.currentTarget.classList.remove('button--tiembla')}
          aria-disabled={sinMarcas}
          aria-describedby={sinMarcas ? 'action-hint' : undefined}
        >
          Ver mi diagnóstico <span aria-hidden="true">↗</span>
        </button>
      </div>
      {sinMarcas && (
        <p id="action-hint" className={`action-hint${hintResaltado ? ' is-resaltado' : ''}`}>
          Marcá al menos un punto para habilitar el diagnóstico.
        </p>
      )}
    </>
  );

  const paginas = [
    ...ESCENAS_INTRO.map((escena, i) => ({
      id: IDS_INTRO[i],
      etiqueta: escena.kicker,
      grupo: GRUPOS.bienvenida,
      propioAvance: escena.cierre,
      contenido: <EscenaIntro escena={escena} onEmpezar={irAPortada} />,
    })),
    {
      id: PAGINA_PORTADA,
      etiqueta: 'Portada',
      grupo: GRUPOS.evaluacion,
      contenido: <Header tituloLectura={tituloLectura} onTituloLectura={setTituloLectura} />,
    },
    ...bloques.map(bloque => ({
      id: `bloque-${bloque.id}`,
      etiqueta: bloque.name,
      grupo: GRUPOS.evaluacion,
      contenido: <Bloque bloque={bloque} checks={checks} onToggle={toggle} />,
    })),
    {
      id: 'velocidad',
      etiqueta: 'Velocidad de lectura',
      grupo: GRUPOS.evaluacion,
      contenido: (
        <Medicion
          valores={medicion}
          ppm={ppm}
          onChange={(key, value) => {
            setMedicion(prev => ({ ...prev, [key]: value }));
            setMostrar(false);
          }}
        />
      ),
    },
    {
      id: 'notas',
      etiqueta: 'Tus notas',
      grupo: GRUPOS.evaluacion,
      contenido: (
        <Diagnostico
          valores={diag}
          onChange={(key, value) => {
            setDiag(prev => ({ ...prev, [key]: value }));
            setMostrar(false);
          }}
        >
          {acciones}
        </Diagnostico>
      ),
    },
    ...(!mostrarResultado ? [] : compacto ? [
      {
        id: PAGINA_RESULTADO,
        etiqueta: 'Tu diagnóstico',
        grupo: GRUPOS.cierre,
        contenido: <ResultadoNotas diagnostico={diagnostico} />,
      },
      {
        id: `${PAGINA_RESULTADO}-trabajo`,
        etiqueta: 'Qué trabajar',
        grupo: GRUPOS.cierre,
        contenido: <ResultadoTrabajo diagnostico={diagnostico} />,
      },
      {
        id: `${PAGINA_RESULTADO}-porque`,
        etiqueta: 'Por qué pasa',
        grupo: GRUPOS.cierre,
        contenido: <ResultadoPorque diagnostico={diagnostico} />,
      },
    ] : [
      {
        id: PAGINA_RESULTADO,
        etiqueta: 'Tu diagnóstico',
        grupo: GRUPOS.cierre,
        ancha: true,
        contenido: <Resultado diagnostico={diagnostico} />,
      },
    ]),
    {
      id: 'fuentes',
      etiqueta: 'Fuentes',
      grupo: GRUPOS.cierre,
      contenido: <Fuentes compacto={compacto} />,
    },
    ...(compacto ? [
      {
        id: 'fuentes-lista',
        etiqueta: 'Fuentes, 1 a 3',
        grupo: GRUPOS.cierre,
        contenido: <ListaFuentes compacto desde={0} hasta={MITAD_FUENTES} />,
      },
      {
        id: 'fuentes-lista-2',
        etiqueta: 'Fuentes, 4 a 6',
        grupo: GRUPOS.cierre,
        contenido: <ListaFuentes compacto desde={MITAD_FUENTES} hasta={TOTAL_FUENTES} />,
      },
    ] : [
      {
        id: 'fuentes-lista',
        etiqueta: 'Las seis fuentes',
        grupo: GRUPOS.cierre,
        ancha: true,
        contenido: <ListaFuentes />,
      },
    ]),
  ];

  // El botón flotante sobra en la bienvenida y en el resultado mismo.
  const ocultoEn = new Set([...IDS_INTRO, ...paginas.filter(p => p.id.startsWith(PAGINA_RESULTADO)).map(p => p.id)]);

  return (
    <>
      {cargando && <Cargador onTermina={() => setCargando(false)} />}
      {/* Mientras el cargador tapa la pantalla, el resto no recibe foco ni se anuncia. */}
      <div inert={cargando ? '' : undefined} aria-hidden={cargando || undefined}>
        <Paginador ref={refPaginador} paginas={paginas} bloqueado={cargando} fondo={<CapaEnso />}>
          <BarraProgreso seleccionados={seleccionados} total={totalItems} grupo={GRUPOS.evaluacion} />
          <BotonDiagnostico marcados={seleccionados} total={totalItems} ocultoEn={ocultoEn} onEvaluar={evaluar} />
        </Paginador>
        <Recorrido sesiones={sesiones} consejo={diagnostico.consejo} onBorrar={borrarSesion} />
      </div>
    </>
  );
}
