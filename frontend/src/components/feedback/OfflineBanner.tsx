import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center text-xs text-bg animate-fade-in">
      <WifiOff size={14} aria-hidden />
      Você está offline. Veículos, histórico e cálculos com rotas salvas continuam disponíveis.
    </div>
  );
}
