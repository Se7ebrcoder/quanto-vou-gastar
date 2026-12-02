import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ListClock, Scale } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PageHeader } from '@/components/navigation/PageHeader';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatKm, formatLiters } from '@/utils/format';
import { computeHistoryStats } from '../calculations/history-stats';
import { TripComparisonTable } from '../components/TripComparisonTable';
import { TripHistoryCard } from '../components/TripHistoryCard';
import { useTripHistoryStore } from '../store/trip-history.store';

const MAX_COMPARE = 3;

export function TripHistoryPage() {
  const trips = useTripHistoryStore((s) => s.trips);
  const stats = useMemo(() => computeHistoryStats(trips), [trips]);
  const [comparing, setComparing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : current.length < MAX_COMPARE ? [...current, id] : current));

  if (trips.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader title="Minhas Viagens" />
        <EmptyState
          icon={<ListClock size={26} />}
          title="Nenhuma viagem salva"
          description="Ao calcular uma viagem, ela fica salva aqui — e pode ser consultada até sem internet."
          action={<Link to="/" className="inline-flex min-h-11 items-center rounded-2xl bg-accent px-4 text-sm font-bold text-accent-ink">Calcular uma viagem</Link>}
        />
      </div>
    );
  }

  const selectedTrips = trips.filter((t) => selected.includes(t.id));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Minhas Viagens"
        description="Simulações salvas neste dispositivo."
        action={
          trips.length > 1 && (
            <Button variant={comparing ? 'primary' : 'secondary'} size="sm" icon={<Scale size={14} />} onClick={() => { setComparing(!comparing); setSelected([]); }}>
              {comparing ? 'Concluir' : 'Comparar'}
            </Button>
          )
        }
      />

      <section aria-label="Custos históricos" className="flex flex-col gap-1 rounded-[22px] bg-hero p-5 text-on-hero">
        <p className="text-[13.5px] font-semibold opacity-85">
          Total estimado · {stats.count === 1 ? '1 viagem' : `${stats.count} viagens`}
        </p>
        <p className="text-[34px] leading-tight font-extrabold tracking-[-0.03em]">{formatCurrency(stats.totalCost)}</p>
        <p className="text-xs opacity-75">
          {formatKm(stats.totalDistanceKm)} · {formatLiters(stats.totalLiters)}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[rgba(255,255,255,.18)] pt-3">
          <div>
            <p className="text-xs opacity-85">Média por viagem</p>
            <p className="text-[17px] font-extrabold">{formatCurrency(stats.averageCost)}</p>
          </div>
          <div>
            <p className="text-xs opacity-85">Combustível por km</p>
            <p className="text-[17px] font-extrabold">{formatCurrency(stats.averageCostPerKm)}</p>
          </div>
        </div>
      </section>

      {comparing && (
        <div className="space-y-3">
          <p className="text-sm text-ink-2">Selecione até {MAX_COMPARE} viagens para comparar ({selected.length} selecionadas).</p>
          {selectedTrips.length >= 2 && <TripComparisonTable trips={selectedTrips} />}
        </div>
      )}

      <div className="space-y-2">
        {trips.map((trip) => (
          <TripHistoryCard key={trip.id} trip={trip} selectable={comparing} selected={selected.includes(trip.id)} onToggleSelect={() => toggle(trip.id)} />
        ))}
      </div>
    </div>
  );
}
