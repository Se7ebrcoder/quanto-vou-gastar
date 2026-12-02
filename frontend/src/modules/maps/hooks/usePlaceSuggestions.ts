import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { isGoogleMapsConfigured } from '@/constants/env';
import { errorMessage } from '@/services/api-client';
import { GEOCODE_DEBOUNCE_MS, SEARCH_DEBOUNCE_MS } from '../constants/maps.constants';
import { geocodeAddress } from '../services/geocoding.service';
import type { PlaceSuggestion } from '../types/maps.types';

interface SuggestionsState {
  suggestions: PlaceSuggestion[];
  loading: boolean;
  error: string | null;
}

const EMPTY: SuggestionsState = { suggestions: [], loading: false, error: null };

/** Sugestões em tempo real com Places API (New) — Autocomplete via Maps JavaScript API. */
function useGooglePlaceSuggestions(query: string): SuggestionsState {
  const places = useMapsLibrary('places');
  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [state, setState] = useState<SuggestionsState>({ suggestions: [], loading: false, error: null });

  useEffect(() => {
    const input = query.trim();
    if (!places || input.length < 3) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        sessionToken.current ??= new places.AutocompleteSessionToken();
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: sessionToken.current,
          language: 'pt-BR',
          region: 'br',
        });
        if (cancelled) return;
        const mapped = suggestions.flatMap((suggestion): PlaceSuggestion[] => {
          const prediction = suggestion.placePrediction;
          if (!prediction) return [];
          return [
            {
              id: prediction.placeId,
              primary: prediction.mainText?.text ?? prediction.text.text,
              secondary: prediction.secondaryText?.text,
              resolve: async () => {
                const place = prediction.toPlace();
                await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
                sessionToken.current = null; // a sessão termina ao escolher um local
                if (!place.location) throw new Error('Local sem coordenadas. Escolha outra opção.');
                return {
                  location: place.location.toJSON(),
                  label: place.displayName ?? prediction.text.text,
                  address: place.formattedAddress ?? undefined,
                  placeId: place.id,
                  source: 'search',
                };
              },
            },
          ];
        });
        setState({ suggestions: mapped, loading: false, error: null });
      } catch {
        if (!cancelled) setState({ suggestions: [], loading: false, error: 'Pesquisa de endereços indisponível no momento.' });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [places, query]);

  return query.trim().length < 3 ? EMPTY : state;
}

/** Alternativa sem chave de navegador: Geocoding API pelo backend. */
function useGeocodeSuggestions(query: string): SuggestionsState {
  const [state, setState] = useState<SuggestionsState>({ suggestions: [], loading: false, error: null });

  useEffect(() => {
    const input = query.trim();
    if (input.length < 4) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const results = await geocodeAddress(input, controller.signal);
        setState({
          loading: false,
          error: null,
          suggestions: results.map((result, index) => ({
            id: result.placeId ?? `${index}`,
            primary: result.formattedAddress.split(',')[0] ?? result.formattedAddress,
            secondary: result.formattedAddress,
            resolve: async () => ({
              location: result.location,
              label: result.formattedAddress,
              address: result.formattedAddress,
              placeId: result.placeId,
              source: 'search',
            }),
          })),
        });
      } catch (error) {
        if (!controller.signal.aborted) setState({ suggestions: [], loading: false, error: errorMessage(error) });
      }
    }, GEOCODE_DEBOUNCE_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  return query.trim().length < 4 ? EMPTY : state;
}

/** Escolhido uma única vez (configuração fixa do build), portanto seguro para as regras de hooks. */
export const usePlaceSuggestions = isGoogleMapsConfigured ? useGooglePlaceSuggestions : useGeocodeSuggestions;
