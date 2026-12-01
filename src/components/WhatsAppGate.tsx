import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useCart } from '../hooks/useCart';
import { isPhone } from '../lib/validation';
import Icon from './Icon';

/** Petite fenêtre avant WhatsApp : nom/entreprise + téléphone, pour retrouver chaque commande dans l’espace admin */
export default function WhatsAppGate() {
  const { whatsappGate, closeWhatsAppGate, confirmWhatsApp, info } = useCart();
  const uid = useId();
  const [nom, setNom] = useState('');
  const [tel, setTel] = useState('');
  const [erreur, setErreur] = useState('');
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!whatsappGate) return;
    setNom(info.entreprise || info.contact);
    setTel(info.tel);
    setErreur('');
    setTimeout(() => firstRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeWhatsAppGate();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [whatsappGate]);

  if (!whatsappGate) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) return setErreur('Indiquez votre nom ou celui de votre entreprise.');
    if (!isPhone(tel)) return setErreur('Indiquez un numéro de téléphone valide.');
    confirmWhatsApp(nom, tel);
  };

  const champ =
    'w-full rounded-xl border border-white/15 bg-ink px-4 py-3 text-base text-white placeholder:text-neutral-500 focus:border-gold focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
      onClick={closeWhatsAppGate}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-titre`}
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-gold/40 bg-ink-800 p-6 shadow-2xl"
      >
        <h2 id={`${uid}-titre`} className="font-display text-2xl font-extrabold text-white">
          Dernière étape avant WhatsApp
        </h2>
        <p className="mt-1 text-sm text-neutral-300">Pour qu’on retrouve votre commande et vous rappelle si besoin.</p>

        <label htmlFor={`${uid}-nom`} className="mt-5 mb-1.5 block text-sm font-medium text-neutral-200">
          Nom ou entreprise
        </label>
        <input
          ref={firstRef}
          id={`${uid}-nom`}
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          autoComplete="organization"
          placeholder="Ex. : Société Dupont"
          className={champ}
        />

        <label htmlFor={`${uid}-tel`} className="mt-4 mb-1.5 block text-sm font-medium text-neutral-200">
          Téléphone
        </label>
        <input
          id={`${uid}-tel`}
          value={tel}
          onChange={(e) => setTel(e.target.value)}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="06 12 34 56 78"
          className={champ}
        />

        {erreur && (
          <p role="alert" className="mt-3 text-sm text-amber-300">
            {erreur}
          </p>
        )}

        <button type="submit" className="btn-whatsapp mt-5 w-full">
          <Icon name="chat" /> Continuer sur WhatsApp
        </button>
        <button type="button" onClick={closeWhatsAppGate} className="mt-3 w-full text-sm text-neutral-400 hover:text-white">
          Annuler
        </button>
      </form>
    </div>
  );
}
