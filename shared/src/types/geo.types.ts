/** Coordenada geográfica em graus decimais (WGS84). */
export interface LatLng {
  lat: number;
  lng: number;
}

/** Ponto escolhido pelo usuário (origem ou destino). */
export interface GeoPoint {
  location: LatLng;
  /** Rótulo amigável (nome do local ou endereço). */
  label: string;
  /** Endereço formatado, quando conhecido. */
  address?: string;
  /** Identificador do Google Places, quando o ponto veio de uma pesquisa. */
  placeId?: string;
  /** Como o ponto foi definido. */
  source: 'gps' | 'search' | 'map';
}
