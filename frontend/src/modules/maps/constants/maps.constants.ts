import type { LatLng } from '@qvg/shared';

/** Centro aproximado do Brasil, usado antes de existir qualquer ponto. */
export const DEFAULT_MAP_CENTER: LatLng = { lat: -14.235, lng: -51.9253 };
export const DEFAULT_MAP_ZOOM = 4;
export const POINT_ZOOM = 14;
export const SEARCH_DEBOUNCE_MS = 300;
export const GEOCODE_DEBOUNCE_MS = 700;
