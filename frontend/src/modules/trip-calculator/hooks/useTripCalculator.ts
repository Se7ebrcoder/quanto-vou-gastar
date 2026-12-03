import { useMemo } from 'react';
import { buildTripEstimate } from '../services/trip-calculator.service';
import { useTripDraftStore } from '../store/trip-draft.store';

/** Recalcula a estimativa automaticamente sempre que qualquer dado muda. */
export function useTripCalculator() {
  const draft = useTripDraftStore();
  const result = useMemo(() => buildTripEstimate(draft), [draft]);
  return { result, draft };
}
