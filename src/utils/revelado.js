// Demora de entrada de una pieza (ms) para el revelado de texto-revelado.css.
// Cada pantalla arma su propio escalonado: kicker, título, cuerpo, ítems.
export const retraso = ms => ({ '--d': `${ms}ms` });

// Escalonado entre filas de una lista (ms).
export const PASO_FILA = 70;
