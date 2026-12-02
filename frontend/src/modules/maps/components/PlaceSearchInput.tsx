import { useId, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { Crosshair, MapPin, X } from 'lucide-react';
import type { GeoPoint } from '@qvg/shared';
import { Spinner } from '@/components/feedback/Spinner';
import { inputClassName } from '@/components/forms/Field';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { usePlaceSuggestions } from '../hooks/usePlaceSuggestions';
import type { PlaceSuggestion } from '../types/maps.types';

interface PlaceSearchInputProps {
  label: string;
  placeholder: string;
  value: GeoPoint | null;
  onSelect: (point: GeoPoint | null) => void;
  /** Exibe o botão "usar minha localização". */
  onUseLocation?: () => void;
  locating?: boolean;
  markerClassName?: string;
  /** "compact": linha de 48px do cartão de busca sobre o mapa (rótulo pequeno + valor 15/600, sem borda). */
  variant?: 'default' | 'compact';
  /** Ação extra à direita (ex.: remover parada). */
  trailing?: ReactNode;
}

/** Campo de pesquisa de endereço/estabelecimento com sugestões enquanto digita. */
export function PlaceSearchInput({ label, placeholder, value, onSelect, onUseLocation, locating, markerClassName, variant = 'default', trailing }: PlaceSearchInputProps) {
  const compact = variant === 'compact';
  const id = useId();
  const listId = `${id}-list`;
  const online = useOnlineStatus();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const { suggestions, loading, error } = usePlaceSuggestions(editing ? query : '');

  const showList = editing && query.trim().length >= 3 && (suggestions.length > 0 || loading || error);

  async function choose(suggestion: PlaceSuggestion) {
    setResolving(true);
    setResolveError(null);
    try {
      onSelect(await suggestion.resolve());
      setEditing(false);
      setQuery('');
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : 'Não foi possível usar este local.');
    } finally {
      setResolving(false);
    }
  }

  return (
    <div className="relative">
      {!compact && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-bold text-ink-2">
          {label}
        </label>
      )}
      <div className={clsx('relative flex items-center', compact && 'h-12 flex-col items-stretch justify-center')}>
        {compact ? (
          <label htmlFor={id} className="text-[11px] font-semibold text-ink-3">
            {label}
          </label>
        ) : (
          <MapPin size={18} className={clsx('pointer-events-none absolute left-3', markerClassName)} aria-hidden />
        )}
        <input
          id={id}
          role="combobox"
          aria-expanded={Boolean(showList)}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          disabled={!online && !value}
          placeholder={online ? placeholder : 'Pesquisa indisponível offline'}
          className={
            compact
              ? clsx('w-full truncate bg-transparent pr-9 text-[15px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink-3', resolveError && 'text-danger')
              : clsx(inputClassName(Boolean(resolveError)), 'pl-10', onUseLocation ? 'pr-20' : 'pr-10')
          }
          value={editing ? query : (value?.label ?? '')}
          onFocus={() => {
            setEditing(true);
            setQuery('');
            setActive(-1);
          }}
          onBlur={() => setTimeout(() => setEditing(false), 150)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') setActive((i) => Math.min(i + 1, suggestions.length - 1));
            else if (event.key === 'ArrowUp') setActive((i) => Math.max(i - 1, 0));
            else if (event.key === 'Enter') {
              event.preventDefault();
              const chosen = suggestions[active] ?? suggestions[0];
              if (chosen) void choose(chosen);
            } else if (event.key === 'Escape') setEditing(false);
          }}
        />
        <div className={clsx('absolute flex items-center', compact ? 'right-0 bottom-1.5' : 'right-1.5')}>
          {resolving && <Spinner size="sm" />}
          {value && !editing && (
            <button type="button" aria-label={`Limpar ${label.toLowerCase()}`} onClick={() => onSelect(null)} className={clsx('grid place-items-center rounded-lg text-ink-3 hover:text-ink', compact ? 'size-8' : 'size-9')}>
              <X size={16} />
            </button>
          )}
          {onUseLocation && (
            <button
              type="button"
              aria-label="Usar minha localização atual"
              title="Usar minha localização atual"
              onClick={onUseLocation}
              disabled={locating}
              className="grid size-9 place-items-center rounded-lg text-accent-text hover:bg-accent-soft disabled:opacity-50"
            >
              {locating ? <Spinner size="sm" /> : <Crosshair size={18} />}
            </button>
          )}
          {trailing}
        </div>
      </div>

      {resolveError && <p className="mt-1 text-xs text-danger">{resolveError}</p>}

      {showList && (
        <ul id={listId} role="listbox" className={clsx('absolute z-30 mt-1 max-h-72 overflow-auto rounded-2xl border border-line bg-surface py-1 shadow-[0_6px_24px_var(--color-shadow)] animate-fade-in', compact ? '-left-2 -right-14' : 'w-full')}>
          {loading && suggestions.length === 0 && (
            <li className="px-3 py-2"><Spinner size="sm" label="Buscando…" /></li>
          )}
          {error && <li className="px-3 py-2 text-sm text-danger">{error}</li>}
          {!loading && !error && suggestions.length === 0 && (
            <li className="px-3 py-2 text-sm text-ink-3">Nenhum endereço encontrado.</li>
          )}
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void choose(suggestion)}
              className={clsx('cursor-pointer px-3 py-2.5', index === active ? 'bg-accent-soft' : 'hover:bg-surface-2')}
            >
              <p className="text-sm font-bold text-ink">{suggestion.primary}</p>
              {suggestion.secondary && <p className="truncate text-xs text-ink-3">{suggestion.secondary}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
