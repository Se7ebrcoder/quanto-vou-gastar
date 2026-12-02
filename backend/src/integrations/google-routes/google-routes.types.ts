/** Subconjunto da resposta de directions/v2:computeRoutes utilizado pela aplicação. */
export interface GoogleMoney {
  currencyCode?: string;
  units?: string;
  nanos?: number;
}

export interface GoogleRoute {
  distanceMeters?: number;
  duration?: string;
  description?: string;
  routeLabels?: string[];
  warnings?: string[];
  polyline?: { encodedPolyline?: string };
  legs?: Array<{ distanceMeters?: number; duration?: string }>;
  travelAdvisory?: { tollInfo?: { estimatedPrice?: GoogleMoney[] } };
}

export interface GoogleComputeRoutesResponse {
  routes?: GoogleRoute[];
  error?: { code?: number; message?: string; status?: string };
}
