import { useEffect, useMemo, useRef, useState } from 'react';
import { CONTACT, TVA_RATE } from '../data/config';
import { ORDERABLES } from '../data/products';
import { useCart } from '../hooks/useCart';
import { menusExpress, OCCASIONS, type ExpressMenu, type Occasion } from '../lib/express';
import { formatPrice, round2 } from '../lib/format';
import { dateMinISO } from '../lib/validation';
import { Field } from './OrderForm';

const FORM = { id: 'express-form', prefix: 'express-' };
const MIN = CONTACT.minPersonnesLivraison;
const MAX = 500;
const clampInt = (v: number) => (Number.isFinite(v) ? Math.min(MAX, Math.max(MIN, Math.round(v))) : MIN);

function Etape({ n, titre, actif, fait }: { n: number; titre: string; actif: boolean; fait: boolean }) {
  return (
    <li className={`flex items-center gap-2 ${actif ? 'text-white' : fait ? 'text-gold-light' : 'text-neutral-500'}`}>
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          actif ? 'bg-gold text-white' : fait ? 'bg-gold/20 text-gold-light' : 'border border-white/20'
        }`}
      >
        {fait ? '✓' : n}
      </span>
      <span className="hidden text-sm font-semibold sm:inline">{titre}</span>
    </li>
  );
}

function MenuCard({ m, personnes, onChoisir }: { m: ExpressMenu; personnes: number; onChoisir: () => void }) {
  return (
    <li
      className={`relative flex flex-col rounded-2xl border p-5 ${
        m.recommande ? 'border-gold bg-gradient-to-b from-gold/10 to-ink-800 shadow-xl shadow-gold/10' : 'border-white/10 bg-ink-800'
      }`}
    >
      {m.recommande && (
        <span className="absolute -top-3 left-5 rounded-full bg-gold px-3 py-1 text-xs font-bold text-white">★ Le plus choisi</span>
      )}
      <h4 className="font-display text-3xl font-extrabold leading-none text-white">{m.titre}</h4>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-300">{m.description}</p>
      <ul className="mt-3 space-y-0.5 text-xs text-neutral-400">
        {m.lignes.length > 1 &&
          m.lignes.map((l) => (
            <li key={l.id}>
              {l.quantite} × {ORDERABLES.get(l.id)?.nom}
            </li>
          ))}
      </ul>
      <div className="mt-4 border-t border-white/10 pt-4">
        <p className="text-sm text-neutral-300">Total pour {personnes} personnes</p>
        <p className="text-3xl font-extrabold text-gold">
          {formatPrice(m.totalHT)} <span className="text-base font-semibold text-neutral-300">HT</span>
        </p>
        <p className="text-sm text-neutral-400">
          soit {formatPrice(m.parPersonne)} HT / pers. · {formatPrice(round2(m.totalHT * (1 + TVA_RATE)))} TTC
        </p>
      </div>
      <button type="button" onClick={onChoisir} className={`${m.recommande ? 'btn-gold' : 'btn-outline'} mt-4 w-full`}>
        Choisir ce menu
      </button>
    </li>
  );
}

/** Commande en 3 étapes : occasion + nombre de personnes → menu proposé avec total → coordonnées */
export default function CommandeExpress() {
  const { addMany, clearCart, total, ttc, submit, status, openWhatsApp } = useCart();
  const occasions = useMemo(() => OCCASIONS(), []);
  const [etape, setEtape] = useState<1 | 2 | 3>(1);
  const [occasion, setOccasion] = useState<Occasion>(occasions[0]!.id);
  const [personnes, setPersonnes] = useState(20);
  const [choisi, setChoisi] = useState<ExpressMenu | null>(null);
  const haut = useRef<HTMLElement>(null);

  const menus = useMemo(() => menusExpress(occasion, personnes), [occasion, personnes]);
  const loading = status.state === 'loading' && status.type === 'commande';

  // Commande envoyée : on repart de zéro
  useEffect(() => {
    if (status.state === 'success') {
      setEtape(1);
      setChoisi(null);
    }
  }, [status.state]);

  const aller = (e: 1 | 2 | 3) => {
    setEtape(e);
    haut.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const choisir = (m: ExpressMenu) => {
    clearCart();
    addMany(m.lignes);
    setChoisi(m);
    aller(3);
  };

  const btnNb =
    'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 text-2xl font-bold transition hover:border-gold hover:text-gold disabled:opacity-30';

  return (
    <section id="express" ref={haut} aria-labelledby="express-titre" className="scroll-mt-4">
      <div className="rounded-3xl border border-gold/30 bg-ink-800 p-5 shadow-2xl shadow-black/30 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold">Commande en 1 minute</p>
            <h2 id="express-titre" className="section-title mt-1">
              {etape === 1 && 'Votre événement'}
              {etape === 2 && 'Votre menu'}
              {etape === 3 && 'Livraison'}
            </h2>
          </div>
          <ol className="flex items-center gap-3 sm:gap-5" aria-label="Étapes">
            <Etape n={1} titre="Événement" actif={etape === 1} fait={etape > 1} />
            <Etape n={2} titre="Menu" actif={etape === 2} fait={etape > 2} />
            <Etape n={3} titre="Livraison" actif={etape === 3} fait={false} />
          </ol>
        </div>

        {/* Étape 1 */}
        {etape === 1 && (
          <div className="mt-6 space-y-6">
            <fieldset>
              <legend className="mb-3 text-base font-semibold text-neutral-100">C’est pour quelle occasion ?</legend>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {occasions.map((o) => (
                  <label
                    key={o.id}
                    className={`flex cursor-pointer flex-col rounded-2xl border p-4 transition ${
                      occasion === o.id ? 'border-gold bg-gold/10' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="occasion"
                      value={o.id}
                      checked={occasion === o.id}
                      onChange={() => setOccasion(o.id)}
                      className="sr-only"
                    />
                    <span className="text-3xl" aria-hidden="true">
                      {o.icon}
                    </span>
                    <span className="mt-2 font-semibold text-white">{o.label}</span>
                    <span className="text-sm text-neutral-400">{o.sousTitre}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="express-personnes" className="mb-3 block text-base font-semibold text-neutral-100">
                Combien de personnes ?
              </label>
              <div className="flex items-center gap-3">
                <button type="button" className={btnNb} onClick={() => setPersonnes((p) => clampInt(p - 1))} disabled={personnes <= MIN} aria-label="Une personne de moins">
                  −
                </button>
                <input
                  id="express-personnes"
                  type="number"
                  inputMode="numeric"
                  min={MIN}
                  max={MAX}
                  value={personnes}
                  onChange={(e) => setPersonnes(clampInt(Number(e.target.value)))}
                  className="w-24 rounded-xl border border-white/15 bg-ink py-2.5 text-center text-2xl font-bold text-white focus:border-gold focus:outline-none"
                />
                <button type="button" className={btnNb} onClick={() => setPersonnes((p) => clampInt(p + 1))} disabled={personnes >= MAX} aria-label="Une personne de plus">
                  +
                </button>
                <span className="text-sm text-neutral-400">dès {MIN} pers.</span>
              </div>
            </div>

            <button type="button" onClick={() => aller(2)} className="btn-gold w-full py-4 text-lg sm:w-auto sm:px-10">
              Voir les menus proposés →
            </button>
          </div>
        )}

        {/* Étape 2 */}
        {etape === 2 && (
          <div className="mt-6">
            <p className="text-neutral-300">
              {occasions.find((o) => o.id === occasion)?.label} pour <strong className="text-white">{personnes} personnes</strong>.{' '}
              <button type="button" onClick={() => aller(1)} className="font-semibold text-gold underline underline-offset-2">
                Modifier
              </button>
            </p>
            {menus.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-white/10 p-5 text-neutral-200">
                Pas de menu prêt pour ce nombre de personnes. Composez votre commande sur la carte ou contactez-nous.
              </p>
            ) : (
              <ul className="mt-8 grid gap-5 md:grid-cols-3">
                {menus.map((m) => (
                  <MenuCard key={m.key} m={m} personnes={personnes} onChoisir={() => choisir(m)} />
                ))}
              </ul>
            )}
            {occasion === 'seminaire' && personnes < 10 && (
              <p className="mt-4 text-sm text-neutral-400">Les buffets sont proposés à partir de 10 personnes.</p>
            )}
            <p className="mt-6 text-sm text-neutral-400">
              Végétariens, sans gluten ou envie d’autre chose ? Vous pourrez ajuster après, ou{' '}
              <a href="#carte" className="font-semibold text-gold underline underline-offset-2">
                composer vous-même à la carte
              </a>
              .
            </p>
          </div>
        )}

        {/* Étape 3 */}
        {etape === 3 && (
          <form
            id={FORM.id}
            noValidate
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              void submit('commande', FORM);
            }}
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4">
              <div>
                <p className="font-semibold text-white">
                  {choisi?.titre ?? 'Votre commande'} · {personnes} pers.
                </p>
                <p className="text-sm text-neutral-300">
                  <strong className="text-gold-light">{formatPrice(total)} HT</strong> · {formatPrice(ttc)} TTC
                </p>
              </div>
              <div className="flex gap-4 text-sm font-semibold">
                <button type="button" onClick={() => aller(2)} className="text-gold underline underline-offset-2">
                  Changer de menu
                </button>
                <a href="#commande" className="text-gold underline underline-offset-2">
                  Ajuster le détail
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field idPrefix={FORM.prefix} name="entreprise" label="Entreprise" required autoComplete="organization" />
              <Field idPrefix={FORM.prefix} name="contact" label="Votre nom" required autoComplete="name" placeholder="Prénom Nom" />
              <Field idPrefix={FORM.prefix} name="tel" label="Téléphone" type="tel" required autoComplete="tel" placeholder="06 12 34 56 78" />
              <Field idPrefix={FORM.prefix} name="email" label="Email" type="email" required autoComplete="email" />
              <div className="grid grid-cols-[1.4fr_1fr] gap-3">
                <Field idPrefix={FORM.prefix} name="date" label="Date" type="date" required min={dateMinISO()} />
                <Field idPrefix={FORM.prefix} name="heure" label="Heure" type="time" required />
              </div>
              <Field idPrefix={FORM.prefix} name="adresse" label="Adresse de livraison" required autoComplete="street-address" />
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" disabled={loading} className="btn-gold py-4 text-lg sm:px-10">
                {loading ? 'Envoi…' : 'Envoyer ma commande'}
              </button>
              <button type="button" onClick={openWhatsApp} className="btn-outline py-4">
                Ou commander par WhatsApp
              </button>
            </div>
            <p className="mt-3 text-sm text-neutral-400">
              Rien à payer maintenant : nous vous confirmons la commande, paiement à réception de la facture.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
