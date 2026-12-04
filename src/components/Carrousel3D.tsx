import { useEffect, useRef, useState } from 'react';

interface Plat {
  src: string;
  nom: string;
  prix: string;
}

const PLATS: Plat[] = [
  { src: '/plateaux/shawarma.jpg', nom: 'Plateau Shawarma', prix: '15,90 € HT' },
  { src: '/produits/salade-mechouia.jpg', nom: 'Salade mechouia', prix: '6 € HT les 200 g' },
  { src: '/produits/sfiha-viande.jpg', nom: 'Sfiha viande', prix: '6,50 € HT les 4' },
  { src: '/plateaux/vegetarienne.jpg', nom: 'Assiette végétarienne', prix: '12,90 € HT' },
  { src: '/produits/falafel.jpg', nom: 'Falafels', prix: '6,50 € HT les 4' },
  { src: '/produits/baklawa.jpg', nom: 'Baklawa', prix: '4 € HT les 3' },
];

const PAS = 360 / PLATS.length;
const VITESSE = 9; // degrés par seconde en rotation automatique

/**
 * Carrousel 3D en CSS pur (aucune librairie) : les plats tournent lentement,
 * on peut les faire pivoter au doigt / à la souris. Mouvement coupé si
 * l'utilisateur a demandé « réduire les animations ».
 */
export default function Carrousel3D() {
  const anneau = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const drag = useRef<{ x: number; a: number } | null>(null);
  const pauseJusqua = useRef(0);
  const [face, setFace] = useState(0);

  useEffect(() => {
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let avant = performance.now();

    const rendre = () => {
      if (anneau.current) anneau.current.style.transform = `translateZ(calc(var(--rayon) * -1)) rotateY(${angle.current}deg)`;
      const i = ((Math.round(-angle.current / PAS) % PLATS.length) + PLATS.length) % PLATS.length;
      setFace((f) => (f === i ? f : i));
    };

    const boucle = (t: number) => {
      const dt = Math.min(t - avant, 64) / 1000;
      avant = t;
      if (!reduit && !drag.current && t > pauseJusqua.current) angle.current -= VITESSE * dt;
      rendre();
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);

    const visible = () => (avant = performance.now());
    document.addEventListener('visibilitychange', visible);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, a: angle.current };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag.current) angle.current = drag.current.a + (e.clientX - drag.current.x) * 0.35;
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    angle.current = Math.round(angle.current / PAS) * PAS; // s'aligne sur le plat le plus proche
    pauseJusqua.current = performance.now() + 2500;
  };

  const plat = PLATS[face]!;

  return (
    <figure className="relative mx-auto w-full max-w-[460px] select-none">
      <div
        className="relative h-[330px] cursor-grab touch-pan-y [perspective:1100px] active:cursor-grabbing sm:h-[400px]"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="img"
        aria-label="Nos plats en 3D : plateau shawarma, salade mechouia, sfiha, assiette végétarienne, falafels, baklawa"
      >
        <div className="absolute left-1/2 top-1/2 h-[250px] w-[180px] -translate-x-1/2 -translate-y-1/2 [--rayon:170px] [transform-style:preserve-3d] sm:h-[300px] sm:w-[210px] sm:[--rayon:200px]">
        <div ref={anneau} className="absolute inset-0 [transform-style:preserve-3d]">
          {PLATS.map((p, i) => (
            <div
              key={p.src}
              className="absolute inset-0 overflow-hidden rounded-t-full rounded-b-3xl border-2 border-gold bg-ink-800 shadow-2xl [backface-visibility:hidden]"
              style={{ transform: `rotateY(${i * PAS}deg) translateZ(var(--rayon))` }}
            >
              <img src={p.src} alt="" draggable={false} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
        </div>
        {/* Reflet au sol */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 h-8 w-3/4 -translate-x-1/2 rounded-[50%] bg-gold/25 blur-2xl" />
      </div>
      <figcaption
        aria-live="polite"
        className="absolute -bottom-3 left-1/2 w-max -translate-x-1/2 rounded-full bg-gold px-5 py-2 text-sm font-bold text-white shadow-lg"
      >
        {plat.nom}, {plat.prix}
      </figcaption>
    </figure>
  );
}
