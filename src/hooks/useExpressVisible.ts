import { useEffect, useState } from 'react';

/** Vrai quand la commande express est à l’écran : les éléments flottants masqueraient ses boutons */
export function useExpressVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById('express');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { rootMargin: '0px 0px -15% 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return visible;
}
