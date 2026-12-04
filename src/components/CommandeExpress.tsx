import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CONTACT, TVA_RATE } from '../data/config';
import { ORDERABLES } from '../data/products';
import { useCart } from '../hooks/useCart';
import { CRENEAUX, fichierAgenda, IMAGE_MENU, menusExpress, OCCASIONS, prochainsJours, type ExpressMenu, type Occasion } from '../lib/express';
import { formatPrice, round2 } from '../lib/format';
import { dateMinISO } from '../lib/validation';
import type { CustomerInfo } from '../types';
import { Field } from './OrderForm';
import AdresseAuto from './AdresseAuto';
import OptionsService, { noteOptionsDevis, SERVEUR_HEURES_MIN, type OptionsDevis } from './OptionsService';
import SafeImage from './SafeImage';

const FORM = { id: 'express-form', prefix: 'express-' };
const MIN = CONTACT.minPersonnesLivraison;
const MAX = 500;
const clampInt = (v: number) => (Number.isFinite(v) ? Math.min(MAX, Math.max(MIN, Math.round(v))) : MIN);

const ETAPES = ['Événement', 'Menu', 'Livraison'] as const;
const PERSONNES_RAPIDES = [10, 20, 30, 50];

type Etape = 1 | 2 | 3 | 4;

function Progression({ etape }: { etape: Etape }) {
  return (
    <div className="mt-5" aria-label={etape === 4 ? 'Commande envoyée' : `Étape ${etape} sur 3 : ${ETAPES[etape - 1]}`}>
      <div className="grid grid-cols-3 gap-1.5">
        {ETAPES.map((nom, i) => (
          <div key={nom}>
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gold"
                initial={false}
                animate={{ width: i < etape ? '100%' : '0%' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className={`mt-2 text-xs font-semibold uppercase tracking-wider ${i < etape ? 'text-gold-light' : 'text-neutral-500'}`}>
              {nom}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Choix en un clic (dates, heures) + « Autre » pour une saisie libre */
function ChoixRapide({
  champ,
  label,
  options,
  autre,
}: {
  champ: 'date' | 'heure';
  label: string;
  options: { valeur: string; haut?: string; bas: string }[];
  autre: { type: 'date' | 'time'; min?: string };
}) {
  const { info, setField, errors } = useCart();
  const valeur = info[champ];
  const [libre, setLibre] = useState(!!valeur && !options.some((o) => o.valeur === valeur));
  const error = errors[champ];
  const id = `express-${champ}`;
  const chip = (on: boolean) =>
    `flex shrink-0 flex-col items-center justify-center rounded-2xl border px-3.5 py-2 text-sm font-semibold leading-tight transition ${
      on ? 'border-gold bg-gold text-white' : 'border-white/15 text-neutral-200 hover:border-gold'
    }`;

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="min-w-0">
      <p id={`${id}-label`} className="mb-2 text-sm font-medium text-neutral-200">
        {label}
        <span className="text-gold" aria-hidden="true">
          {' '}
          *
        </span>
      </p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {options.map((o, i) => (
          <button
            key={o.valeur}
            id={i === 0 ? id : undefined}
            type="button"
            aria-pressed={!libre && valeur === o.valeur}
            onClick={() => {
              setLibre(false);
              setField(champ, o.valeur);
            }}
            className={chip(!libre && valeur === o.valeur)}
          >
            {o.haut && <span className="text-[11px] font-medium uppercase opacity-80">{o.haut}</span>}
            <span>{o.bas}</span>
          </button>
        ))}
        <button type="button" aria-pressed={libre} onClick={() => setLibre(true)} className={chip(libre)}>
          {autre.type === 'date' && <span className="text-[11px] font-medium uppercase opacity-80">Autre</span>}
          <span>{autre.type === 'date' ? 'date' : 'Autre'}</span>
        </button>
      </div>
      {libre && (
        <input
          type={autre.type}
          min={autre.min}
          value={valeur}
          aria-label={label}
          onChange={(e) => setField(champ, e.target.value)}
          className="mt-2 w-full min-w-0 rounded-xl border border-white/15 bg-ink px-4 py-3 text-base text-white [color-scheme:dark] focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
        />
      )}
      {error && (
        <p className="mt-1.5 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function telechargerAgenda(info: CustomerInfo, titre: string) {
  const ics = fichierAgenda({
    titre: `Livraison Medina Fusion Traiteur : ${titre}`,
    dateISO: info.date,
    heure: info.heure,
    adresse: info.adresse,
    description: `Commande ${titre}. Contact Medina Fusion : ${CONTACT.whatsappAffiche}`,
  });
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'livraison-medina-fusion.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Recap {
  titre: string;
  personnes: number;
  total: number;
  ttc: number;
  info: CustomerInfo;
  image?: string;
}

function MenuCard({ m, personnes, onChoisir }: { m: ExpressMenu; personnes: number; onChoisir: () => void }) {
  return (
    <li
      className={`group relative flex flex-col overflow-hidden rounded-3xl border transition ${
        m.recommande ? 'border-gold shadow-2xl shadow-gold/15' : 'border-white/10 hover:border-white/25'
      } bg-ink`}
    >
      <div className="relative h-40 overflow-hidden">
        <SafeImage src={IMAGE_MENU[m.key]} alt="" className="h-full w-full transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
        {m.recommande && (
          <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-lg">
            Recommandé
          </span>
        )}
        <h4 className="absolute bottom-3 left-5 right-5 font-display text-3xl font-extrabold leading-none text-white">{m.titre}</h4>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <p className="text-sm leading-relaxed text-neutral-300">{m.description}</p>
        {m.contenu && (
          <ul className="mt-3 space-y-1.5 text-sm text-neutral-200">
            {m.contenu.map((c) => (
              <li key={c} className="flex gap-2">
                <span aria-hidden="true" className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gold/20 text-[10px] font-bold text-gold">
                  ✓
                </span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        )}
        {!m.contenu && m.lignes.length > 1 && (
          <ul className="mt-3 space-y-1 text-sm text-neutral-400">
            {m.lignes.map((l) => (
              <li key={l.id} className="flex gap-2">
                <span className="w-8 shrink-0 text-right font-semibold text-gold-light">{l.quantite}×</span>
                <span>{ORDERABLES.get(l.id)?.nom}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-neutral-400">{personnes} personnes</p>
              <p className="text-3xl font-extrabold leading-tight text-white">
                {formatPrice(m.totalHT)}
                <span className="ml-1 text-sm font-semibold text-neutral-400">HT</span>
              </p>
            </div>
            <p className="pb-1 text-right text-sm text-neutral-400">
              <span className="block font-semibold text-gold-light">{formatPrice(m.parPersonne)} / pers.</span>
              {formatPrice(round2(m.totalHT * (1 + TVA_RATE)))} TTC
            </p>
          </div>
          <button type="button" onClick={onChoisir} className={`${m.recommande ? 'btn-gold' : 'btn-outline'} mt-4 w-full py-3.5`}>
            Choisir ce menu
          </button>
        </div>
      </div>
    </li>
  );
}

/** Commande en 3 étapes : occasion + nombre de personnes → menu proposé avec total → coordonnées */
export default function CommandeExpress() {
  const { addMany, clearCart, total, ttc, submit, status, openWhatsApp } = useCart();
  const occasions = useMemo(() => OCCASIONS(), []);
  const { info } = useCart();
  const [etape, setEtape] = useState<Etape>(1);
  const [occasion, setOccasion] = useState<Occasion>(occasions[0]!.id);
  const [personnes, setPersonnes] = useState(20);
  const [choisi, setChoisi] = useState<ExpressMenu | null>(null);
  const [vege, setVege] = useState(0);
  const [devis, setDevis] = useState<OptionsDevis>({ serveur: false, heures: SERVEUR_HEURES_MIN, deco: false });
  const [recap, setRecap] = useState<Recap | null>(null);
  const envoi = useRef<Recap | null>(null);
  const jours = useMemo(() => prochainsJours(dateMinISO(), 6), []);
  const haut = useRef<HTMLElement>(null);

  const menus = useMemo(() => menusExpress(occasion, personnes, occasion === 'dejeuner' ? vege : 0), [occasion, personnes, vege]);
  const loading = status.state === 'loading' && status.type === 'commande';

  // Commande envoyée : on repart de zéro
  useEffect(() => {
    if (status.state === 'success' && status.source === 'express' && envoi.current) {
      setRecap(envoi.current);
      envoi.current = null;
      setChoisi(null);
      aller(4);
    }
  }, [status.state]);

  function aller(e: Etape) {
    setEtape(e);
    haut.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const choisir = (m: ExpressMenu) => {
    clearCart();
    addMany(m.lignes);
    setChoisi(m);
    setDevis({ serveur: false, heures: SERVEUR_HEURES_MIN, deco: false });
    aller(3);
  };

  const btnNb =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-neutral-200 transition hover:bg-white/10 hover:text-gold disabled:opacity-30';

  return (
    <section id="express" ref={haut} aria-labelledby="express-titre" className="scroll-mt-4">
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-ink-700 to-ink-800 p-5 shadow-2xl shadow-black/40 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
            </span>
            Commande en 1 minute
          </p>
          <h2 id="express-titre" className="mt-2 font-display text-4xl font-extrabold leading-none text-white sm:text-5xl">
            {etape === 1 && 'Votre événement'}
            {etape === 2 && 'Votre menu'}
            {etape === 3 && 'Livraison'}
            {etape === 4 && 'Merci !'}
          </h2>
          <Progression etape={etape} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={etape}
          className="relative"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
        {/* Étape 1 */}
        {etape === 1 && (
          <div className="mt-7 space-y-7">
            <fieldset>
              <legend className="mb-3 text-base font-semibold text-neutral-100">C’est pour quelle occasion ?</legend>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {occasions.map((o) => {
                  const actif = occasion === o.id;
                  return (
                    <label
                      key={o.id}
                      className={`group relative block aspect-[4/3] cursor-pointer overflow-hidden rounded-2xl ring-2 ring-offset-2 ring-offset-ink-800 transition has-[:focus-visible]:ring-gold-light sm:aspect-[5/4] ${
                        actif ? 'ring-gold' : 'ring-transparent'
                      }`}
                    >
                      <input
                        type="radio"
                        name="occasion"
                        value={o.id}
                        checked={actif}
                        onChange={() => setOccasion(o.id)}
                        className="sr-only"
                      />
                      <img
                        src={o.image}
                        alt=""
                        loading="lazy"
                        className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${actif ? '' : 'opacity-70 saturate-[0.8]'}`}
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                      <span
                        className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                          actif ? 'border-gold bg-gold text-white' : 'border-white/70 bg-black/20 text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                      <span className="absolute inset-x-3 bottom-2.5">
                        <span className="block font-display text-2xl font-extrabold leading-none text-white">{o.label}</span>
                        <span className="mt-0.5 block text-xs font-medium text-neutral-200">{o.sousTitre}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="express-personnes" className="mb-3 block text-base font-semibold text-neutral-100">
                Combien de personnes ?
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-white/15 bg-ink p-1">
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
                    className="w-16 bg-transparent text-center text-2xl font-bold text-white focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button type="button" className={btnNb} onClick={() => setPersonnes((p) => clampInt(p + 1))} disabled={personnes >= MAX} aria-label="Une personne de plus">
                    +
                  </button>
                </div>
                <div className="flex gap-2">
                  {PERSONNES_RAPIDES.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPersonnes(n)}
                      aria-pressed={personnes === n}
                      className={`h-10 rounded-full px-3.5 text-sm font-semibold transition ${
                        personnes === n ? 'bg-gold text-white' : 'border border-white/15 text-neutral-300 hover:border-gold'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-neutral-400">Livraison dès {MIN} personnes.</p>
            </div>

            <button type="button" onClick={() => aller(2)} className="btn-gold w-full py-4 text-lg sm:w-auto sm:px-12">
              Voir les menus proposés
              <span aria-hidden="true" className="ml-2">→</span>
            </button>
          </div>
        )}

        {/* Étape 2 */}
        {etape === 2 && (
          <div className="mt-7">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white">{occasions.find((o) => o.id === occasion)?.label}</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white">{personnes} personnes</span>
              <button type="button" onClick={() => aller(1)} className="px-2 font-semibold text-gold underline underline-offset-4">
                Modifier
              </button>
            </div>
            {occasion === 'dejeuner' && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-ink/60 px-4 py-3">
                <span className="text-sm font-medium text-neutral-200">Dont végétariens</span>
                <div className="flex items-center rounded-full border border-white/15 bg-ink p-0.5">
                  <button type="button" className={btnNb} onClick={() => setVege((v) => Math.max(0, v - 1))} disabled={vege <= 0} aria-label="Un végétarien de moins">
                    −
                  </button>
                  <span className="w-8 text-center text-lg font-bold text-white" aria-live="polite">
                    {Math.min(vege, personnes)}
                  </span>
                  <button type="button" className={btnNb} onClick={() => setVege((v) => Math.min(personnes, v + 1))} disabled={vege >= personnes} aria-label="Un végétarien de plus">
                    +
                  </button>
                </div>
                <span className="text-xs text-neutral-400">Assiettes végétariennes à la place des plateaux viande</span>
              </div>
            )}
            {menus.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-white/10 p-5 text-neutral-200">
                Pas de menu prêt pour ce nombre de personnes. Composez votre commande sur la carte ou contactez-nous.
              </p>
            ) : (
              <ul className="mt-6 grid gap-5 md:grid-cols-3">
                {menus.map((m) => (
                  <MenuCard key={m.key} m={m} personnes={personnes} onChoisir={() => choisir(m)} />
                ))}
              </ul>
            )}
            {occasion === 'seminaire' && personnes < 10 && (
              <p className="mt-4 text-sm text-neutral-400">Les buffets sont proposés à partir de 10 personnes.</p>
            )}
            <p className="mt-6 text-sm text-neutral-400">
              Sans gluten, allergies ou envie d’autre chose ? Précisez-le à l’étape suivante, ou{' '}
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
            className="mt-7"
            onSubmit={(e) => {
              e.preventDefault();
              envoi.current = {
                titre: choisi?.titre ?? 'Votre commande',
                personnes,
                total,
                ttc,
                info,
                image: choisi ? IMAGE_MENU[choisi.key] : undefined,
              };
              void submit('commande', FORM, { notes: noteOptionsDevis(devis, personnes) });
            }}
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ink p-3 pr-4">
              <div className="flex items-center gap-3">
                <SafeImage src={choisi ? IMAGE_MENU[choisi.key] : undefined} alt="" className="h-14 w-14 shrink-0 rounded-xl" />
                <div>
                <p className="font-semibold text-white">
                  {choisi?.titre ?? 'Votre commande'} · {personnes} pers.
                </p>
                <p className="text-sm text-neutral-300">
                  <strong className="text-gold-light">{formatPrice(total)} HT</strong> · {formatPrice(ttc)} TTC
                </p>
                </div>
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

            <OptionsService personnes={personnes} devis={devis} setDevis={setDevis} />

            <p className="mb-4 font-display text-2xl font-extrabold leading-none text-white">Vos coordonnées</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              <Field idPrefix={FORM.prefix} name="entreprise" label="Entreprise" required autoComplete="organization" />
              <Field idPrefix={FORM.prefix} name="contact" label="Votre nom" required autoComplete="name" placeholder="Prénom Nom" />
              <Field idPrefix={FORM.prefix} name="tel" label="Téléphone" type="tel" required autoComplete="tel" placeholder="06 12 34 56 78" />
              <Field idPrefix={FORM.prefix} name="email" label="Email" type="email" required autoComplete="email" />
              <div className="sm:col-span-2">
                <ChoixRapide
                  champ="date"
                  label="Jour de livraison"
                  options={jours.map((j) => ({ valeur: j.iso, haut: j.jour, bas: j.date }))}
                  autre={{ type: 'date', min: dateMinISO() }}
                />
              </div>
              <div className="sm:col-span-2">
                <ChoixRapide
                  key={occasion}
                  champ="heure"
                  label="Heure de livraison"
                  options={CRENEAUX[occasion].map((h) => ({ valeur: h, bas: h.replace(':', 'h') }))}
                  autre={{ type: 'time' }}
                />
              </div>
              <div className="sm:col-span-2">
                <AdresseAuto idPrefix={FORM.prefix} />
              </div>
              <div className="sm:col-span-2">
                <Field idPrefix={FORM.prefix} name="notes" label="Précisions (facultatif)" placeholder="Allergies, sans gluten, étage, code d’accès…" />
              </div>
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

        {/* Étape 4 : confirmation */}
        {etape === 4 && recap && (
          <div className="mt-7">
            <div className="flex items-start gap-4">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.1 }}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gold text-2xl font-bold text-white shadow-lg shadow-gold/30"
                aria-hidden="true"
              >
                ✓
              </motion.span>
              <div>
                <p className="text-lg font-semibold text-white">Votre commande est bien envoyée.</p>
                <p className="mt-1 text-neutral-300">
                  Nous vous rappelons rapidement pour la confirmer. Un récapitulatif part aussi à <strong className="text-white">{recap.info.email}</strong>.
                </p>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-ink">
              <div className="flex items-center gap-3 border-b border-white/10 p-3">
                <SafeImage src={recap.image} alt="" className="h-14 w-14 shrink-0 rounded-xl" />
                <div>
                  <p className="font-semibold text-white">
                    {recap.titre} · {recap.personnes} pers.
                  </p>
                  <p className="text-sm text-neutral-300">
                    <strong className="text-gold-light">{formatPrice(recap.total)} HT</strong> · {formatPrice(recap.ttc)} TTC
                  </p>
                </div>
              </div>
              <dl className="grid gap-3 p-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-neutral-400">Livraison</dt>
                  <dd className="mt-0.5 font-semibold text-white first-letter:uppercase">
                    {new Date(`${recap.info.date}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à{' '}
                    {recap.info.heure.replace(':', 'h')}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wider text-neutral-400">Adresse</dt>
                  <dd className="mt-0.5 font-semibold text-white">{recap.info.adresse}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => telechargerAgenda(recap.info, recap.titre)} className="btn-gold py-3.5 sm:px-8">
                Ajouter à mon agenda
              </button>
              <a href={`https://wa.me/${CONTACT.whatsappIntl}`} target="_blank" rel="noopener noreferrer" className="btn-outline py-3.5 sm:px-8">
                Une question ? WhatsApp
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setRecap(null);
                aller(1);
              }}
              className="mt-5 text-sm font-semibold text-gold underline underline-offset-4"
            >
              Passer une autre commande
            </button>
          </div>
        )}
        </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
