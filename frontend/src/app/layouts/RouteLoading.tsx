import { Spinner } from '@/components/feedback/Spinner';

export function RouteLoading() {
  return (
    <div className="grid min-h-60 place-items-center text-brand-700">
      <Spinner label="Carregando…" />
    </div>
  );
}
