import { useEffect, useId, useRef, useState } from 'react';
import { useCart } from '../hooks/useCart';

/** Base Adresse Nationale (Géoplateforme de l’État) : gratuite, sans clé, CORS ouvert */
const API = 'https://data.geopf.fr/geocodage/search';

interface Suggestion {
  label: string;
  contexte: string;
}

/**
 * Champ adresse avec suggestions au fil de la frappe.
 * Si l’API ne répond pas, le champ reste un champ texte normal.
 */
export default function AdresseAuto({ idPrefix }: { idPrefix: string }) {
  const { info, setField, errors } = useCart();
  const id = `${idPrefix}adresse`;
  const listId = useId();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(-1);
  const choisie = useRef(false);
  const error = errors.adresse;

  useEffect(() => {
    const q = info.adresse.trim();
    if (choisie.current || q.length < 4) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`${API}?q=${encodeURIComponent(q)}&index=address&limit=5&autocomplete=1`, { signal: ctrl.signal });
        if (!r.ok) return;
        const data = (await r.json()) as { features?: { properties?: { label?: string; context?: string } }[] };
        const list = (data.features ?? [])
          .map((f) => ({ label: f.properties?.label ?? '', contexte: f.properties?.context ?? '' }))
          .filter((s) => s.label);
        setSuggestions(list);
        setActif(-1);
        setOuvert(list.length > 0);
      } catch {
        /* hors ligne ou API indisponible : saisie libre */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [info.adresse]);

  const choisir = (s: Suggestion) => {
    choisie.current = true;
    setField('adresse', s.label);
    setOuvert(false);
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-neutral-200">
        Adresse de livraison
        <span className="text-gold" aria-hidden="true">
          {' '}
          *
        </span>
      </label>
      <input
        id={id}
        name="adresse"
        type="text"
        role="combobox"
        aria-expanded={ouvert}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={actif >= 0 ? `${listId}-${actif}` : undefined}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="street-address"
        placeholder="N°, rue, ville"
        value={info.adresse}
        onChange={(e) => {
          choisie.current = false;
          setField('adresse', e.target.value);
        }}
        onBlur={() => setTimeout(() => setOuvert(false), 150)}
        onFocus={() => suggestions.length > 0 && setOuvert(true)}
        onKeyDown={(e) => {
          if (!ouvert) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActif((a) => Math.min(suggestions.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActif((a) => Math.max(0, a - 1));
          } else if (e.key === 'Enter' && actif >= 0) {
            e.preventDefault();
            choisir(suggestions[actif]!);
          } else if (e.key === 'Escape') {
            setOuvert(false);
          }
        }}
        className={`w-full rounded-xl border bg-ink px-4 py-3 text-base text-white placeholder:text-neutral-500 transition focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold ${
          error ? 'border-red-400' : 'border-white/15'
        }`}
      />
      {ouvert && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-white/15 bg-ink-700 shadow-2xl shadow-black/60"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === actif}
              onMouseDown={(e) => {
                e.preventDefault();
                choisir(s);
              }}
              className={`cursor-pointer px-4 py-3 text-sm ${i === actif ? 'bg-gold/20' : 'hover:bg-white/5'}`}
            >
              <span className="block font-semibold text-white">{s.label}</span>
              {s.contexte && <span className="block text-xs text-neutral-400">{s.contexte}</span>}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
