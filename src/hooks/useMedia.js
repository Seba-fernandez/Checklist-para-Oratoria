import { useEffect, useState } from 'react';

// ¿La media query coincide ahora? Se actualiza al rotar o redimensionar.
export default function useMedia(consulta) {
  const [coincide, setCoincide] = useState(() => window.matchMedia(consulta).matches);

  useEffect(() => {
    const media = window.matchMedia(consulta);
    const actualizar = () => setCoincide(media.matches);
    actualizar();
    media.addEventListener('change', actualizar);
    return () => media.removeEventListener('change', actualizar);
  }, [consulta]);

  return coincide;
}
