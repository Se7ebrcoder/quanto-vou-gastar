import { useCallback, useState } from 'react';
import type { LatLng } from '@qvg/shared';

const GEOLOCATION_ERRORS: Record<number, string> = {
  1: 'Permissão de localização negada. Ative a localização nas configurações do navegador.',
  2: 'Não foi possível determinar sua localização. Verifique o GPS.',
  3: 'A localização demorou demais para responder. Tente novamente.',
};

/** Obtém a posição atual do dispositivo (Geolocation API), solicitando permissão ao usuário. */
export function useGeolocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = useCallback((): Promise<LatLng | null> => {
    setError(null);
    if (!('geolocation' in navigator)) {
      setError('Seu navegador não oferece suporte à localização.');
      return Promise.resolve(null);
    }
    setLoading(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLoading(false);
          resolve({ lat: position.coords.latitude, lng: position.coords.longitude });
        },
        (positionError) => {
          setLoading(false);
          setError(GEOLOCATION_ERRORS[positionError.code] ?? 'Erro ao obter localização.');
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
      );
    });
  }, []);

  return { locate, loading, error, clearError: () => setError(null) };
}
