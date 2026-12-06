import { createContext, useContext } from 'react';

// Estado de navegación por pantallas que publica <Paginador>.
// { actual, total, paginas, irA(idOIndice), siguiente(), anterior() }
export const ContextoPaginador = createContext(null);

export default function usePaginador() {
  const contexto = useContext(ContextoPaginador);
  if (!contexto) throw new Error('usePaginador() tiene que usarse dentro de <Paginador>.');
  return contexto;
}
