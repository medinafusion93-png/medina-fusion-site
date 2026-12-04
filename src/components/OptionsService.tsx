import type { ReactNode } from 'react';
import { ORDERABLES } from '../data/products';
import { useCart } from '../hooks/useCart';
import { formatPrice } from '../lib/format';
import { CHAUFFE_PLAT_OFFERT_ID } from '../lib/offres';

export interface OptionsDevis {
  serveur: boolean;
  heures: number;
  deco: boolean;
}

export const SERVEUR_POUR = 15;
export const SERVEUR_HEURES_MIN = 4;
const PERS_PAR_CHAUFFE_PLAT = 20;

/** Précision ajoutée aux remarques : le panier ne contient que le total d’heures */
export function noteOptionsDevis(o: OptionsDevis, personnes: number): string {
  if (!o.serveur) return '';
  const n = Math.ceil(personnes / SERVEUR_POUR);
  return `Service : ${n} serveur${n > 1 ? 's' : ''} × ${o.heures} h`;
}

function Ligne({
  coche,
  onChange,
  titre,
  detail,
  prix,
  disabled,
  children,
}: {
  coche: boolean;
  onChange?: (v: boolean) => void;
  titre: string;
  detail: string;
  prix: ReactNode;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <label className={`flex gap-3 ${disabled ? '' : 'cursor-pointer'}`}>
        <input
          type="checkbox"
          checked={coche}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold transition peer-focus-visible:ring-2 peer-focus-visible:ring-gold-light ${
            coche ? 'border-gold bg-gold text-white' : 'border-white/30 text-transparent'
          }`}
        >
          ✓
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold text-white">{titre}</span>
            <span className="text-sm font-semibold text-gold-light">{prix}</span>
          </span>
          <span className="mt-0.5 block text-sm text-neutral-400">{detail}</span>
        </span>
      </label>
      {children}
    </li>
  );
}

/** « Compléter votre commande » : vaisselle, chauffe-plats, serveurs, décoration */
export default function OptionsService({
  personnes,
  devis,
  setDevis,
}: {
  personnes: number;
  devis: OptionsDevis;
  setDevis: (o: OptionsDevis) => void;
}) {
  const { quantities, lines, setQuantity } = useCart();
  const kit = ORDERABLES.get('kit-buffet-complet');
  const chauffe = ORDERABLES.get('chauffe-plat');
  const offerts = lines.find((l) => l.id === CHAUFFE_PLAT_OFFERT_ID)?.quantite ?? 0;
  const nbChauffe = Math.ceil(personnes / PERS_PAR_CHAUFFE_PLAT);
  const nbServeurs = Math.ceil(personnes / SERVEUR_POUR);
  const serveur = ORDERABLES.get('service-serveur');
  const deco = ORDERABLES.get('decoration-buffet');
  const majServeur = (o: OptionsDevis) => {
    setDevis(o);
    setQuantity('service-serveur', o.serveur ? nbServeurs * o.heures : 0);
  };
  const btn =
    'flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-lg font-bold text-neutral-200 hover:border-gold disabled:opacity-30';

  return (
    <fieldset className="mb-6 rounded-2xl border border-white/10 bg-ink p-4 sm:p-5">
      <legend className="sr-only">Compléter votre commande</legend>
      <p className="mb-4 font-display text-2xl font-extrabold leading-none text-white">Compléter votre commande</p>
      <ul className="divide-y divide-white/10">
        {kit && (
          <Ligne
            coche={(quantities[kit.id] ?? 0) > 0}
            onChange={(v) => setQuantity(kit.id, v ? personnes : 0)}
            titre="Vaisselle & service de table"
            detail="Assiettes compostables, couverts en bois, serviettes, gobelets, nappes et ustensiles de service"
            prix={
              <>
                {formatPrice(kit.prix * personnes)}
                <span className="font-normal text-neutral-400"> · {formatPrice(kit.prix)}/pers.</span>
              </>
            }
          />
        )}
        {chauffe &&
          (offerts > 0 ? (
            <Ligne
              coche
              disabled
              titre="Maintien au chaud"
              detail={`${offerts} chauffe-plat${offerts > 1 ? 's' : ''} installé${offerts > 1 ? 's' : ''} sur place et récupéré${offerts > 1 ? 's' : ''} après l’événement`}
              prix="Offert"
            />
          ) : (
            <Ligne
              coche={(quantities[chauffe.id] ?? 0) > 0}
              onChange={(v) => setQuantity(chauffe.id, v ? nbChauffe : 0)}
              titre="Maintien au chaud"
              detail={`${nbChauffe} chauffe-plat${nbChauffe > 1 ? 's' : ''} installé${nbChauffe > 1 ? 's' : ''} sur place, récupéré${nbChauffe > 1 ? 's' : ''} après l’événement (2 à 3 h au chaud)`}
              prix={formatPrice(chauffe.prix * nbChauffe)}
            />
          ))}
        {serveur && (
        <Ligne
          coche={devis.serveur}
          onChange={(v) => majServeur({ ...devis, serveur: v })}
          titre="Serveur sur place"
          detail={`${nbServeurs} serveur${nbServeurs > 1 ? 's' : ''} (1 pour ${SERVEUR_POUR} invités) · ${formatPrice(serveur.prix)} par serveur et par heure, ${SERVEUR_HEURES_MIN} h minimum`}
          prix={formatPrice(serveur.prix * nbServeurs * devis.heures)}
        >
          {devis.serveur && (
            <div className="ml-9 mt-3 flex items-center gap-3">
              <span className="text-sm text-neutral-300">Durée</span>
              <button
                type="button"
                className={btn}
                onClick={() => majServeur({ ...devis, heures: Math.max(SERVEUR_HEURES_MIN, devis.heures - 1) })}
                disabled={devis.heures <= SERVEUR_HEURES_MIN}
                aria-label="Une heure de moins"
              >
                −
              </button>
              <span className="w-10 text-center font-bold text-white" aria-live="polite">
                {devis.heures} h
              </span>
              <button
                type="button"
                className={btn}
                onClick={() => majServeur({ ...devis, heures: Math.min(12, devis.heures + 1) })}
                aria-label="Une heure de plus"
              >
                +
              </button>
            </div>
          )}
        </Ligne>
        )}
        {deco && (
          <Ligne
            coche={(quantities[deco.id] ?? 0) > 0}
            onChange={(v) => setQuantity(deco.id, v ? personnes : 0)}
            titre="Décoration du buffet"
            detail="Nappes, présentoirs, compositions florales et fruits de décoration"
            prix={
              <>
                {formatPrice(deco.prix * personnes)}
                <span className="font-normal text-neutral-400"> · {formatPrice(deco.prix)}/pers.</span>
              </>
            }
          />
        )}
      </ul>
    </fieldset>
  );
}
