import { useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../ui/Button';

const OFFLINE_READY_DISMISS_MS = 5000;

/**
 * Avisa quando há nova versão do app (a atualização só ocorre quando o usuário confirmar;
 * os dados locais no IndexedDB são preservados). Fica no topo para não cobrir ações principais.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!offlineReady) return;
    const timer = setTimeout(() => setOfflineReady(false), OFFLINE_READY_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  if (!needRefresh && !offlineReady) return null;

  return (
    <div role="status" className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md rounded-2xl bg-ink p-4 text-sm text-bg shadow-xl animate-slide-up">
      <p className="font-medium">{needRefresh ? 'Nova versão disponível.' : 'Aplicativo pronto para uso offline.'}</p>
      <p className="mt-0.5 opacity-75">
        {needRefresh ? 'Seus veículos e viagens salvos serão mantidos.' : 'Você pode instalá-lo pelo menu do navegador.'}
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <Button
          size="sm"
          variant="ghost"
          className="text-bg hover:bg-ink-2"
          onClick={() => {
            setNeedRefresh(false);
            setOfflineReady(false);
          }}
        >
          {needRefresh ? 'Depois' : 'Fechar'}
        </Button>
        {needRefresh && (
          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => void updateServiceWorker(true)}>
            Atualizar
          </Button>
        )}
      </div>
    </div>
  );
}
