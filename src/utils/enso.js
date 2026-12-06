// Ensō (円相) de pincel: forma rellena con grosor variable, más vetas de
// pincel seco (kasure), pelos sueltos y una guía central para revelarlo con
// una máscara. Lo usan el cargador (grande) y el botón de diagnóstico (32×32).

// Generador pseudoaleatorio con semilla: el ensō sale igual en cada carga.
function azar(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INICIO = 28;               // grados, sentido reloj desde las 12 (≈ la 1)
const BARRIDO = 325;             // recorre antihorario y deja el hueco a las 1–2
const RADIO_BASE = 258;          // radio de referencia de las constantes del temblor

const angulo = (s) => ((INICIO - BARRIDO * s) * Math.PI) / 180;
// Cuánto "seca" está la pincelada: sube en la cola y un poco al arrancar.
const sequedad = (s) => Math.max(0, (s - 0.7) / 0.3) ** 1.5 + Math.max(0, (0.08 - s) / 0.08);

/**
 * @param {object} o
 * @param {number} o.cx, o.cy   centro
 * @param {number} o.radio      radio medio
 * @param {number} o.grosorMin  grosor en los extremos
 * @param {number} o.grosorMax  grosor máximo (abajo a la izquierda, mitad del gesto)
 * @param {number} [o.ruido=1]  escala del temblor del borde
 * @param {number} [o.semilla=11]
 * @param {number} [o.pasos=260]
 * @param {number} [o.decimales=1]
 */
export function crearEnso({ cx, cy, radio, grosorMin, grosorMax, ruido = 1, semilla = 11, pasos = 260, decimales = 1 }) {
  const k = radio / RADIO_BASE;
  // Radio con un temblor leve de mano y una deriva hacia adentro al final.
  const radioEn = (s) =>
    radio + k * (3 * Math.sin(2 * Math.PI * (1.2 * s + 0.15)) + 1.6 * Math.sin(2 * Math.PI * 3.4 * s) - 5 * s);
  const grosor = (s) =>
    s <= 0 || s >= 1 ? grosorMin : grosorMin + (grosorMax - grosorMin) * Math.pow(Math.sin(Math.PI * s), 1.1);
  const punto = (s, desplazamiento) => {
    const a = angulo(s);
    const r = radioEn(s) + desplazamiento;
    return [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
  };
  const fmt = ([x, y]) => `${x.toFixed(decimales)} ${y.toFixed(decimales)}`;
  const trazoPorOffset = (s0, s1, fraccion, n = 60) => {
    const pts = [];
    for (let i = 0; i <= n; i += 1) {
      const s = s0 + ((s1 - s0) * i) / n;
      pts.push(punto(s, (fraccion * grosor(s)) / 2));
    }
    return `M${pts.map(fmt).join(' L')}`;
  };

  const rnd = azar(semilla);
  const exterior = [];
  const interior = [];
  for (let i = 0; i <= pasos; i += 1) {
    const s = i / pasos;
    const g = grosor(s);
    const r = ruido * (0.5 + 2.2 * sequedad(s));
    exterior.push(punto(s, g / 2 + (rnd() - 0.5) * r));
    interior.push(punto(s, -g / 2 + (rnd() - 0.5) * r));
  }
  const forma = `M${exterior.map(fmt).join(' L')} L${interior.reverse().map(fmt).join(' L')}Z`;

  // Kasure (飛白): vetas de papel dentro del trazo donde el pincel se seca.
  const vetas = () => [
    trazoPorOffset(0.66, 0.99, -0.5),
    trazoPorOffset(0.72, 0.995, 0.25),
    trazoPorOffset(0.8, 0.99, 0.62),
    trazoPorOffset(0.52, 0.7, 0.45),
    trazoPorOffset(0.005, 0.07, -0.2, 12),
  ];
  // Pelos sueltos del pincel que escapan del final.
  const pelos = () => [trazoPorOffset(0.94, 1.025, 0.75, 16), trazoPorOffset(0.95, 1.035, -0.8, 16)];
  const guia = () => trazoPorOffset(-0.01, 1.04, 0, 140);

  return { forma, vetas, pelos, guia };
}
