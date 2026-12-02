import type { GoogleMoney } from '../google-routes/google-routes.types';

export interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: { openNow?: boolean };
  fuelOptions?: {
    fuelPrices?: Array<{ type?: string; price?: GoogleMoney; updateTime?: string }>;
  };
}

export interface GooglePlacesResponse {
  places?: GooglePlace[];
}
