import { useEffect, useId, useRef, useState } from 'react';
import '../styles/cargador.css';
import { crearEnso } from '../utils/enso';

// ── Tiempos (ms desde el montaje) ──────────────────────────────────────────
// Único lugar donde se decide la coreografía. El CSS recibe los retrasos como
// variables, así que cambiar un número acá mueve la escena entera.
// Con la fuente ya cargada: la composición completa (última flor) queda lista a
// los 2480 ms, se sostiene quieta 450 ms y la salida termina a los 4280 ms.
const DUR_LINEAS = 550;          // paso 1: las dos líneas bermellón
const T_ESCRITURA = 350;         // paso 2: primer kanji (si la fuente ya cargó)
const ESCALON_KANJI = 200;
const DUR_KANJI_TRAZO = 700;     // contorno + barrido de arriba hacia abajo
const DEMORA_RELLENO = 380;      // el relleno entra cuando el contorno ya avanzó
const DUR_RELLENO = 350;         // último kanji completo a los 1480 ms
const T_ENSO = 1100;             // paso 3: un solo gesto de pincel (termina a los 2100)
const DUR_ENSO = 1000;
const T_TALLO = 1750;            // paso 4: rama de ciruelo, solapada 350 ms con el ensō
const DUR_TALLO = 400;           // ramitas: +120 ms, terminan a los 2270
const T_FLORES = 1850;
const ESCALON_FLOR = 50;
const DUR_FLOR = 380;            // 6 flores: la última termina a los 1850 + 250 + 380 = 2480
const T_SALIDA = 2930;           // paso 5: pausa de 450 ms con todo quieto; paso 6: salida
const DUR_LOGO_FUERA = 350;
const DUR_CORTE = 450;
const DEMORA_HOJAS = 250;        // las hojas se abren apenas el corte pasó
const DUR_HOJAS = 1100;
const FIN_SALIDA = DEMORA_HOJAS + DUR_HOJAS;
const T_SALTABLE = 400;
const ESPERA_FUENTE_MAX = 350; // si la fuente tarda, los kanji salen con el serif de respaldo
const REDUCIDO_ESTATICO = 700;
const REDUCIDO_FUNDIDO = 300;

// ── Geometría (viewBox 1254 × 1254) ────────────────────────────────────────
const KANJI = [
  { char: '演', cy: 445 },
  { char: '説', cy: 622 },
  { char: '術', cy: 800 },
];
const KANJI_X = 625;
const KANJI_MEDIO_ALTO = 85;     // media altura de la franja de cada carácter
const BARRIDO = 210;             // recorrido de la máscara (alto + pluma)

// Ensō del logo: radio 258 centrado en (615, 530), grosor de 3 a 16.
const ENSO_BASE = crearEnso({ cx: 615, cy: 530, radio: 258, grosorMin: 3, grosorMax: 16 });
const ENSO = { forma: ENSO_BASE.forma, vetas: ENSO_BASE.vetas(), pelos: ENSO_BASE.pelos(), guia: ENSO_BASE.guia() };
const VETAS_GUION = ['22 7 40 5 14 9', '30 6 12 11 50 4', '9 8 26 5', '40 10 18 6', '6 5 12 4'];

// Flor de ciruelo: cinco pétalos redondos, centro pálido y estambres.
function Flor({ x, y, r, giro = 0, demora }) {
  const petalos = [];
  for (let k = 0; k < 5; k += 1) {
    const a = ((giro + k * 72) * Math.PI) / 180;
    petalos.push(
      <circle key={k} cx={x + Math.sin(a) * r * 0.52} cy={y - Math.cos(a) * r * 0.52} r={r * 0.5} />,
    );
  }
  const estambres = [];
  for (let k = 0; k < 5; k += 1) {
    const a = ((giro + 36 + k * 72) * Math.PI) / 180;
    estambres.push(
      <circle key={k} cx={x + Math.sin(a) * r * 0.3} cy={y - Math.cos(a) * r * 0.3} r={Math.max(0.9, r * 0.045)} />,
    );
  }
  return (
    <g className="cargador__flor" style={{ '--d': `${demora}ms` }}>
      <g className="cargador__petalos">{petalos}</g>
      <circle className="cargador__flor-centro" cx={x} cy={y} r={r * 0.17} />
      <g className="cargador__estambres">{estambres}</g>
    </g>
  );
}

function Pimpollo({ x, y, r, demora }) {
  return (
    <g className="cargador__flor" style={{ '--d': `${demora}ms` }}>
      <circle className="cargador__pimpollo" cx={x} cy={y} r={r} />
    </g>
  );
}

// Orden de brote: de la flor grande hacia las puntas.
const FLORES = [
  { tipo: 'flor', x: 795, y: 305, r: 35, giro: 8 },
  { tipo: 'flor', x: 926, y: 246, r: 21, giro: 30 },
  { tipo: 'flor', x: 860, y: 398, r: 18, giro: -12 },
  { tipo: 'flor', x: 752, y: 442, r: 14, giro: 20 },
  { tipo: 'pimpollo', x: 963, y: 226, r: 7 },
  { tipo: 'pimpollo', x: 781, y: 398, r: 6 },
];

const ms = (v) => `${v}ms`;

export default function Cargador({ onTermina }) {
  // trazo → escribe → sale → fin
  const [fase, setFase] = useState('trazo');
  const [reducido] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const onTerminaRef = useRef(onTermina);
  const terminoRef = useRef(false);
  const saltarRef = useRef(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  useEffect(() => {
    onTerminaRef.current = onTermina;
  });

  // Orquestador: un solo reloj, timers rastreados y limpiados (seguro con StrictMode).
  useEffect(() => {
    const inicio = performance.now();
    const timers = new Set();
    let vivo = true;
    let saliendo = false;
    let arranco = false;

    const transcurrido = () => performance.now() - inicio;
    const programar = (fn, demora) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (vivo) fn();
      }, Math.max(0, demora));
      timers.add(id);
    };
    const limpiar = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };

    const terminar = () => {
      if (terminoRef.current) return;
      terminoRef.current = true;
      setFase('fin');
      onTerminaRef.current?.();
    };

    const salir = () => {
      if (saliendo || terminoRef.current) return;
      saliendo = true;
      limpiar();
      setFase('sale');
      programar(terminar, reducido ? REDUCIDO_FUNDIDO : FIN_SALIDA);
    };

    saltarRef.current = () => {
      if (transcurrido() >= T_SALTABLE) salir();
    };
    // Atajos y Tab no saltean la animación.
    const alTeclear = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
      saltarRef.current?.();
    };
    window.addEventListener('keydown', alTeclear);

    if (reducido) {
      programar(salir, REDUCIDO_ESTATICO);
    } else {
      // Los kanji esperan a la fuente (o al tope); el resto se corre con ellos.
      const arrancar = () => {
        if (!vivo || arranco || saliendo) return;
        arranco = true;
        programar(() => {
          setFase('escribe');
          programar(salir, T_SALIDA - T_ESCRITURA);
        }, T_ESCRITURA - transcurrido());
      };
      programar(arrancar, ESPERA_FUENTE_MAX);
      const carga = document.fonts?.load?.('500 1em "Shippori Mincho"', '演説術');
      if (carga) carga.then(arrancar, arrancar);
      else arrancar();
    }

    return () => {
      vivo = false;
      limpiar();
      saltarRef.current = null;
      window.removeEventListener('keydown', alTeclear);
    };
  }, [reducido]);

  // Bloqueo de scroll mientras el telón está presente.
  const activo = fase !== 'fin';
  useEffect(() => {
    if (!activo) return undefined;
    const raiz = document.documentElement;
    const previo = raiz.style.overflow;
    raiz.style.overflow = 'hidden';
    return () => {
      raiz.style.overflow = previo;
    };
  }, [activo]);

  if (!activo) return null;

  const rel = (t) => ms(t - T_ESCRITURA); // retrasos relativos al inicio de la escritura
  const estilo = {
    '--dur-lineas': ms(DUR_LINEAS),
    '--dur-kanji': ms(DUR_KANJI_TRAZO),
    '--dur-relleno': ms(DUR_RELLENO),
    '--d-enso': rel(T_ENSO),
    '--dur-enso': ms(DUR_ENSO),
    '--d-tallo': rel(T_TALLO),
    '--dur-tallo': ms(DUR_TALLO),
    '--dur-flor': ms(DUR_FLOR),
    '--dur-logo-fuera': ms(DUR_LOGO_FUERA),
    '--dur-corte': ms(DUR_CORTE),
    '--d-hojas': ms(DEMORA_HOJAS),
    '--dur-hojas': ms(DUR_HOJAS),
    '--dur-fundido': ms(REDUCIDO_FUNDIDO),
    '--barrido': `${BARRIDO}px`,
  };

  const clases = ['cargador', `cargador--${fase}`, reducido && 'cargador--reducido'].filter(Boolean).join(' ');
  const idMascaraEnso = `${uid}-enso`;
  const idDegrade = `${uid}-degrade`;

  return (
    <div
      className={clases}
      style={estilo}
      role="status"
      aria-label="Cargando"
      onPointerDown={() => saltarRef.current?.()}
    >
      <div className="cargador__hoja cargador__hoja--izq" />
      <div className="cargador__hoja cargador__hoja--der" />

      <div className="cargador__escena">
        <svg className="cargador__logo" viewBox="0 0 1254 1254" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={idDegrade} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" />
              <stop offset={(KANJI_MEDIO_ALTO * 2 - 10) / BARRIDO} stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            {KANJI.map((k, i) => (
              <mask key={k.char} id={`${uid}-k${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
                <rect
                  className="cargador__barrido"
                  style={{ '--d': ms(i * ESCALON_KANJI) }}
                  x="440"
                  y={k.cy - KANJI_MEDIO_ALTO - BARRIDO}
                  width="370"
                  height={BARRIDO}
                  fill={`url(#${idDegrade})`}
                />
              </mask>
            ))}
            <mask id={idMascaraEnso} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
              <path className="cargador__enso-guia" d={ENSO.guia} pathLength="1" />
            </mask>
          </defs>

          {/* Paso 1: líneas del eje */}
          <line className="cargador__linea cargador__linea--sup" x1="627" y1="105" x2="627" y2="235" vectorEffect="non-scaling-stroke" />
          <line className="cargador__linea cargador__linea--inf" x1="627" y1="910" x2="627" y2="1080" vectorEffect="non-scaling-stroke" />

          {/* Paso 3: ensō (detrás de los kanji) */}
          <g mask={`url(#${idMascaraEnso})`}>
            <path className="cargador__enso" d={ENSO.forma} />
            {ENSO.pelos.map((d) => (
              <path key={d} className="cargador__enso-pelo" d={d} />
            ))}
            {ENSO.vetas.map((d, i) => (
              <path key={d} className="cargador__enso-veta" d={d} strokeDasharray={VETAS_GUION[i]} />
            ))}
          </g>

          {/* Paso 2: kanji */}
          {KANJI.map((k, i) => {
            const demora = i * ESCALON_KANJI;
            return (
              <g key={k.char} mask={`url(#${uid}-k${i})`}>
                <text
                  className="cargador__kanji cargador__kanji--relleno"
                  style={{ '--d': ms(demora + DEMORA_RELLENO) }}
                  x={KANJI_X}
                  y={k.cy}
                >
                  {k.char}
                </text>
                <text className="cargador__kanji cargador__kanji--trazo" style={{ '--d': ms(demora) }} x={KANJI_X} y={k.cy}>
                  {k.char}
                </text>
              </g>
            );
          })}

          {/* Paso 4: rama de ciruelo */}
          <g className="cargador__rama">
            <path className="cargador__tallo" pathLength="1" d="M955 235 Q925 250 902 282 L872 318 Q850 338 822 360 L790 400 Q768 428 740 460" />
            <path className="cargador__ramita" pathLength="1" d="M872 318 Q846 304 820 307" />
            <path className="cargador__ramita" pathLength="1" d="M902 282 Q905 264 918 252" />
            <path className="cargador__ramita" pathLength="1" d="M822 360 Q840 372 851 389" />
            {FLORES.map((f, i) => {
              const demora = T_FLORES - T_ESCRITURA + i * ESCALON_FLOR;
              return f.tipo === 'flor' ? (
                <Flor key={i} x={f.x} y={f.y} r={f.r} giro={f.giro} demora={demora} />
              ) : (
                <Pimpollo key={i} x={f.x} y={f.y} r={f.r} demora={demora} />
              );
            })}
          </g>
        </svg>
      </div>

      <div className="cargador__corte" aria-hidden="true" />
    </div>
  );
}
