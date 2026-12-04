import { useEffect, useRef } from 'react';

type Media =
  | { type: 'video'; src: string; poster: string; titre: string }
  | { type: 'image'; src: string; titre: string };

const MEDIAS: Media[] = [
  { type: 'video', src: '/realisations/plateaux-repas.mp4', poster: '/realisations/plateaux-repas.jpg', titre: 'Plateaux garnis pour un déjeuner d’équipe' },
  { type: 'video', src: '/realisations/buffet-entreprise.mp4', poster: '/realisations/buffet-entreprise.jpg', titre: 'Buffet installé dans les locaux d’un client' },
  { type: 'image', src: '/realisations/plateau-fruits.jpg', titre: 'Plateaux de fruits frais et dattes' },
  { type: 'image', src: '/realisations/plateau-patisseries.jpg', titre: 'Plateau de pâtisseries orientales' },
  { type: 'image', src: '/realisations/mignardises.jpg', titre: 'Mignardises et mini tartelettes' },
  { type: 'image', src: '/realisations/plateau-fromages.jpg', titre: 'Plateau de fromages' },
];

/** Vidéo muette en boucle, lancée seulement quand elle est visible (économise la data mobile) */
function AutoVideo({ src, poster, titre }: { src: string; poster: string; titre: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.4 });
    obs.observe(v);
    return () => obs.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={titre}
      className="h-full w-full object-cover"
    />
  );
}

/** Photos et vidéos de vraies prestations */
export default function Realisations() {
  return (
    <section id="realisations" aria-labelledby="realisations-titre" className="scroll-mt-20">
      <h2 id="realisations-titre" className="section-title">
        Nos réalisations
      </h2>
      <p className="mt-2 text-neutral-300">Des commandes livrées à nos clients entreprises, telles qu’elles arrivent sur la table.</p>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {MEDIAS.map((m) => (
          <li
            key={m.src}
            className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-ink-800 ${
              m.type === 'video' ? 'row-span-2 aspect-[3/4] sm:aspect-auto' : 'aspect-square'
            }`}
          >
            {m.type === 'video' ? (
              <AutoVideo src={m.src} poster={m.poster} titre={m.titre} />
            ) : (
              <img src={m.src} alt={m.titre} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            )}
            <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8 text-xs font-semibold text-white sm:text-sm">
              {m.titre}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
