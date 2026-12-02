import { useEffect, useState, type ReactNode } from 'react';
import { Alert } from '@/components/feedback/Alert';
import { Spinner } from '@/components/feedback/Spinner';
import { requestPersistentStorage } from '@/services/database';
import { useFuelPricesStore } from '@/modules/fuel/store/fuel-prices.store';
import { useStationPricesStore } from '@/modules/gas-stations/store/station-prices.store';
import { useTripDraftStore } from '@/modules/trip-calculator/store/trip-draft.store';
import { useTripHistoryStore } from '@/modules/trip-history/store/trip-history.store';
import { useVehiclesStore } from '@/modules/vehicles/store/vehicles.store';

/** Carrega os dados locais (IndexedDB) antes de exibir o app. */
export function DataBootstrap({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    Promise.all([
      useVehiclesStore.getState().load(),
      useFuelPricesStore.getState().load(),
      useTripHistoryStore.getState().load(),
      useStationPricesStore.getState().load(),
    ])
      .then(() => {
        // Seleciona o veículo padrão quando a simulação ainda não tem veículo.
        const { vehicles, defaultVehicleId } = useVehiclesStore.getState();
        const draft = useTripDraftStore.getState();
        const stillExists = vehicles.some((v) => v.id === draft.vehicleId);
        if (!stillExists) {
          draft.selectVehicle(vehicles.find((v) => v.id === defaultVehicleId) ?? vehicles[0] ?? null);
        }
        void requestPersistentStorage();
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  if (state === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center text-brand-700">
        <Spinner size="lg" label="Carregando seus dados…" />
      </div>
    );
  }
  if (state === 'error') {
    return (
      <div className="mx-auto max-w-md p-6">
        <Alert tone="error" title="Não foi possível abrir o armazenamento local.">
          Verifique se o navegador não está em modo privado ou com o armazenamento bloqueado, e recarregue a página.
        </Alert>
      </div>
    );
  }
  return <>{children}</>;
}
