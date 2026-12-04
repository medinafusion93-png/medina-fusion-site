import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ORDERABLES } from '../data/products';
import { clamp, step, toLines, totals, type Quantities } from '../lib/cart';
import { appliquerOffres } from '../lib/offres';
import { lireRef } from '../lib/prospection-ref';
import { buildPayload, enregistrerDemande, mailtoUrl, postToWebhook, whatsappUrl } from '../lib/order';
import { isPhone, validate, type FieldErrors } from '../lib/validation';
import type { CartLine, CustomerInfo, OrderType, SubmitStatus } from '../types';

const STORAGE_KEY = 'mf-cart-v1';

const EMPTY_INFO: CustomerInfo = {
  entreprise: '',
  contact: '',
  email: '',
  tel: '',
  date: '',
  heure: '',
  adresse: '',
  parrain: '',
  notes: '',
};

export interface OrderContextValue {
  quantities: Quantities;
  lines: CartLine[];
  count: number;
  /** Montant HT */
  total: number;
  tva: number;
  ttc: number;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  setQuantity: (id: string, value: number) => void;
  /** Ajoute plusieurs articles d’un coup (menu du simulateur) */
  addMany: (lines: { id: string; quantite: number }[]) => void;
  clearCart: () => void;

  info: CustomerInfo;
  setField: (field: keyof CustomerInfo, value: string) => void;
  errors: FieldErrors;

  status: SubmitStatus;
  resetStatus: () => void;
  /** `form` : formulaire à faire défiler en cas d’erreur (par défaut le formulaire complet) */
  submit: (type: OrderType, form?: { id: string; prefix: string }, extra?: { notes?: string }) => Promise<void>;
  openWhatsApp: () => void;
  /** Fenêtre « nom + téléphone » affichée avant WhatsApp si ces infos manquent */
  whatsappGate: boolean;
  closeWhatsAppGate: () => void;
  confirmWhatsApp: (nom: string, tel: string) => void;
}

export const OrderContext = createContext<OrderContextValue | null>(null);

function loadQuantities(): Quantities {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Quantities = {};
    for (const [id, q] of Object.entries(parsed)) {
      const item = ORDERABLES.get(id);
      if (item && typeof q === 'number') {
        const v = clamp(q, item.min);
        if (v > 0) out[id] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

const FORM_ID = 'commande';

function focusForm(errors: FieldErrors, form = { id: FORM_ID, prefix: 'field-' }) {
  const first = Object.keys(errors)[0];
  const el = first ? document.getElementById(`${form.prefix}${first}`) : null;
  document.getElementById(form.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (el instanceof HTMLElement) setTimeout(() => el.focus({ preventScroll: true }), 400);
}

export function OrderProvider({ children }: { children: ReactNode }) {
  const [quantities, setQuantities] = useState<Quantities>(loadQuantities);
  const [info, setInfo] = useState<CustomerInfo>(EMPTY_INFO);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>({ state: 'idle' });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(quantities));
    } catch {
      /* stockage indisponible : le panier reste en mémoire */
    }
  }, [quantities]);

  const update = useCallback((id: string, fn: (current: number, min?: number) => number) => {
    const item = ORDERABLES.get(id);
    if (!item) return;
    setQuantities((prev) => {
      const next = fn(prev[id] ?? 0, item.min);
      const copy = { ...prev };
      if (next > 0) copy[id] = next;
      else delete copy[id];
      return copy;
    });
  }, []);

  const increment = useCallback((id: string) => update(id, (c, min) => step(c, 1, min)), [update]);
  const decrement = useCallback((id: string) => update(id, (c, min) => step(c, -1, min)), [update]);
  const setQuantity = useCallback(
    (id: string, value: number) => update(id, (_c, min) => clamp(value, min)),
    [update],
  );
  const addMany = useCallback((items: { id: string; quantite: number }[]) => {
    setQuantities((prev) => {
      const copy = { ...prev };
      for (const { id, quantite } of items) {
        const item = ORDERABLES.get(id);
        if (!item || quantite <= 0) continue;
        copy[id] = clamp((copy[id] ?? 0) + quantite, item.min);
      }
      return copy;
    });
  }, []);
  const clearCart = useCallback(() => setQuantities({}), []);

  const lines = useMemo(() => appliquerOffres(toLines(quantities, ORDERABLES)), [quantities]);
  const { count, total, tva, ttc } = useMemo(() => totals(lines), [lines]);

  const setField = useCallback((field: keyof CustomerInfo, value: string) => {
    setInfo((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  }, []);

  const submit = useCallback(
    async (type: OrderType, form?: { id: string; prefix: string }, extra?: { notes?: string }) => {
      if (status.state === 'loading') return;
      if (type === 'commande' && lines.length === 0) {
        setStatus({ state: 'invalid', message: 'Votre panier est vide : ajoutez au moins un article.' });
        document.getElementById('carte')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const errs = validate(info, type);
      setErrors(errs);
      if (Object.keys(errs).length > 0) {
        setStatus({
          state: 'invalid',
          message:
            type === 'degustation'
              ? 'Pour demander une dégustation, indiquez votre entreprise et un email ou un téléphone.'
              : 'Merci de compléter les champs indiqués.',
        });
        focusForm(errs, form);
        return;
      }

      // Options « sur devis » de la commande express : ajoutées en tête des remarques
      const infoEnvoi = extra?.notes ? { ...info, notes: [extra.notes, info.notes.trim()].filter(Boolean).join(' | ') } : info;
      const payload = buildPayload(infoEnvoi, type === 'commande' ? lines : [], type === 'commande' ? total : 0, type, lireRef());
      setStatus({ state: 'loading', type });
      // Espace admin : en parallèle, sans jamais bloquer ni retarder le client
      void enregistrerDemande(payload);
      const ok = await postToWebhook(payload);
      if (ok) {
        setStatus({ state: 'success', type, ...(form?.id === 'express-form' ? { source: 'express' as const } : {}) });
        if (type === 'commande') setQuantities({});
      } else {
        setStatus({ state: 'fallback', type });
        window.location.href = mailtoUrl(payload);
      }
    },
    [info, lines, total, status.state],
  );

  const [whatsappGate, setWhatsappGate] = useState(false);

  const sendWhatsApp = useCallback(
    (i: CustomerInfo) => {
      const payload = buildPayload(i, lines, total, 'commande', lireRef());
      // Trace dans l’espace admin (coordonnées toujours présentes à ce stade)
      void enregistrerDemande({ ...payload, notes: ['[Envoyée via WhatsApp]', payload.notes].filter(Boolean).join(' ') });
      window.open(whatsappUrl(payload), '_blank', 'noopener');
      // La commande est partie dans le message WhatsApp : on repart d'un panier vide
      setQuantities({});
      setWhatsappGate(false);
    },
    [lines, total],
  );

  const openWhatsApp = useCallback(() => {
    if (lines.length === 0) {
      setStatus({ state: 'invalid', message: 'Votre panier est vide : ajoutez au moins un article.' });
      return;
    }
    const aUnNom = !!(info.entreprise.trim() || info.contact.trim());
    if (!aUnNom || !isPhone(info.tel)) {
      setWhatsappGate(true);
      return;
    }
    sendWhatsApp(info);
  }, [info, lines, sendWhatsApp]);

  const confirmWhatsApp = useCallback(
    (nom: string, tel: string) => {
      const next: CustomerInfo = {
        ...info,
        entreprise: info.entreprise.trim() || nom.trim(),
        tel: tel.trim(),
      };
      setInfo(next);
      sendWhatsApp(next);
    },
    [info, sendWhatsApp],
  );

  const closeWhatsAppGate = useCallback(() => setWhatsappGate(false), []);

  const resetStatus = useCallback(() => setStatus({ state: 'idle' }), []);

  const value = useMemo<OrderContextValue>(
    () => ({
      quantities,
      lines,
      count,
      total,
      tva,
      ttc,
      increment,
      decrement,
      setQuantity,
      addMany,
      clearCart,
      info,
      setField,
      errors,
      status,
      resetStatus,
      submit,
      openWhatsApp,
      whatsappGate,
      closeWhatsAppGate,
      confirmWhatsApp,
    }),
    [quantities, lines, count, total, tva, ttc, increment, decrement, setQuantity, addMany, clearCart, info, setField, errors, status, resetStatus, submit, openWhatsApp, whatsappGate, closeWhatsAppGate, confirmWhatsApp],
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}
