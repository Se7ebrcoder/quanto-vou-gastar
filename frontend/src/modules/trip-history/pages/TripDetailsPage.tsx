import { useNavigate, useParams } from 'react-router';
import { RotateCcw, Trash } from 'lucide-react';
import { StatCard } from '@/components/cards/StatCard';
import { Alert } from '@/components/feedback/Alert';
import { PageHeader } from '@/components/navigation/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ESTIMATE_DISCLAIMER } from '@/constants/app.constants';
import { FUEL_LABELS } from '@/modules/fuel/constants/fuel.constants';
import { LEG_LABELS, TRIP_MODE_LABELS } from '@/modules/trip-calculator/constants/trip.constants';
import { useTripDraftStore } from '@/modules/trip-calculator/store/trip-draft.store';
import { CONSUMPTION_PROFILE_LABELS } from '@/modules/vehicles/constants/vehicle.constants';
import { useVehiclesStore } from '@/modules/vehicles/store/vehicles.store';
import { formatCurrency, formatDateTime, formatDuration, formatKm, formatKmPerLiter, formatLiters } from '@/utils/format';
import { tripRecordToDraft } from '../services/trip-history.service';
import { useTripHistoryStore } from '../store/trip-history.store';

const EXPENSE_LABELS = { tolls: 'Pedágios', parking: 'Estacionamento', food: 'Alimentação', other: 'Outras' } as const;

export function TripDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const trip = useTripHistoryStore((s) => s.trips.find((t) => t.id === id));
  const removeTrip = useTripHistoryStore((s) => s.remove);
  const vehicles = useVehiclesStore((s) => s.vehicles);
  const loadDraft = useTripDraftStore((s) => s.loadDraft);

  if (!trip) {
    return (
      <div className="space-y-4">
        <PageHeader title="Viagem" onBack={() => navigate('/viagens')} />
        <Alert tone="warning">Viagem não encontrada. Ela pode ter sido excluída.</Alert>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Detalhes da viagem" description={formatDateTime(trip.createdAt)} onBack={() => navigate('/viagens')} />

      <Card>
        <p className="text-sm text-slate-500">Origem</p>
        <p className="font-medium">{trip.origin.label}</p>
        {trip.stops?.map((stop, index) => (
          <div key={index}>
            <p className="mt-2 text-sm text-slate-500">Parada {index + 1}</p>
            <p className="font-medium">{stop.label}</p>
          </div>
        ))}
        <p className="mt-2 text-sm text-slate-500">Destino</p>
        <p className="font-medium">{trip.destination.label}</p>
        <p className="mt-3 text-xs text-slate-500">
          Coordenadas: {trip.origin.location.lat.toFixed(5)}, {trip.origin.location.lng.toFixed(5)} → {trip.destination.location.lat.toFixed(5)}, {trip.destination.location.lng.toFixed(5)}
        </p>
      </Card>

      <div className="rounded-[22px] bg-hero p-5 text-on-hero">
        <p className="text-sm opacity-85">Custo estimado</p>
        <p className="text-4xl font-bold tabular-nums">{formatCurrency(trip.totals.total)}</p>
        {trip.totals.perPerson !== null && trip.participants > 1 && (
          <p className="mt-1 text-sm opacity-85">{formatCurrency(trip.totals.perPerson)} por pessoa · {trip.participants} pessoas</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Modalidade" value={TRIP_MODE_LABELS[trip.mode]} />
        <StatCard label="Distância" value={formatKm(trip.totals.distanceKm)} />
        <StatCard label="Tempo" value={formatDuration(trip.totals.durationSeconds)} />
        <StatCard label="Litros" value={formatLiters(trip.totals.liters)} />
        <StatCard label="Veículo" value={trip.vehicle?.name ?? 'Personalizado'} />
        <StatCard label="Consumo" value={formatKmPerLiter(trip.kmPerLiter)} hint={CONSUMPTION_PROFILE_LABELS[trip.consumptionProfile]} />
        <StatCard label="Preço/L" value={formatCurrency(trip.pricePerLiter)} hint={trip.fuelType ? FUEL_LABELS[trip.fuelType] : undefined} />
        <StatCard label="Combustível" value={formatCurrency(trip.totals.fuelCost)} />
      </div>

      <Card title="Trechos e despesas">
        <ul className="space-y-1 text-sm tabular-nums">
          {trip.totals.legs.map((leg) => (
            <li key={leg.direction}>
              <div className="flex justify-between">
                <span>{LEG_LABELS[leg.direction]} · {formatKm(leg.distanceKm)} · {formatLiters(leg.liters)}</span>
                <span>{formatCurrency(leg.cost)}</span>
              </div>
              {(leg.segments?.length ?? 0) > 1 && (
                <ul className="mt-0.5 mb-1 space-y-0.5 pl-4 text-xs text-slate-600">
                  {leg.segments!.map((segment, index) => (
                    <li key={index} className="flex justify-between gap-2">
                      <span>{segment.from} → {segment.to} · {formatKm(segment.distanceKm)}</span>
                      <span>{formatCurrency(segment.cost)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          {(Object.keys(EXPENSE_LABELS) as Array<keyof typeof EXPENSE_LABELS>)
            .filter((key) => trip.expenses[key] > 0)
            .map((key) => (
              <li key={key} className="flex justify-between text-slate-600">
                <span>{EXPENSE_LABELS[key]}</span>
                <span>{formatCurrency(trip.expenses[key])}</span>
              </li>
            ))}
        </ul>
      </Card>

      <p className="text-xs text-slate-500">{ESTIMATE_DISCLAIMER}</p>

      <div className="flex flex-wrap gap-2">
        <Button
          icon={<RotateCcw size={16} />}
          onClick={() => {
            loadDraft(tripRecordToDraft(trip, vehicles.map((v) => v.id)));
            navigate('/');
          }}
        >
          Refazer simulação
        </Button>
        <Button
          variant="danger"
          icon={<Trash size={16} />}
          onClick={async () => {
            if (window.confirm('Excluir esta viagem do histórico?')) {
              await removeTrip(trip.id);
              navigate('/viagens');
            }
          }}
        >
          Excluir
        </Button>
      </div>
      <p className="text-xs text-slate-500">Ao refazer, as rotas salvas são reaproveitadas (funciona offline) e o preço atual do combustível é usado.</p>
    </div>
  );
}
