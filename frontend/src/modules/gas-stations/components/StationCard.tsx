import { useState } from 'react';
import { clsx } from 'clsx';
import { ExternalLink, Fuel, Pencil, Star, Trash } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FUEL_LABELS } from '@/modules/fuel/constants/fuel.constants';
import { formatCurrency, formatDate, formatKm, formatNumber } from '@/utils/format';
import { googleMapsUrl } from '../calculations/station-filters';
import { GOOGLE_FUEL_LABELS } from '../constants/gas-stations.constants';
import { useStationPricesStore } from '../store/station-prices.store';
import type { StationWithDistance } from '../types/gas-stations.types';
import { StationPriceForm } from './StationPriceForm';

interface StationCardProps {
  station: StationWithDistance;
  distanceLabel: string;
  selected: boolean;
  onSelect: () => void;
}

export function StationCard({ station, distanceLabel, selected, onSelect }: StationCardProps) {
  // Seleciona a lista estável e filtra fora do seletor (evita novo array a cada leitura do store).
  const allReports = useStationPricesStore((s) => s.reports);
  const reports = allReports.filter((r) => r.stationId === station.id);
  const report = useStationPricesStore((s) => s.report);
  const removeReport = useStationPricesStore((s) => s.remove);
  const [reporting, setReporting] = useState(false);

  return (
    <article
      onClick={onSelect}
      className={clsx('flex cursor-pointer flex-col gap-2.5 rounded-[20px] border-[1.5px] bg-surface p-4 transition-colors', selected ? 'border-accent' : 'border-line')}
    >
      <header className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2" aria-hidden>
          <Fuel size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-extrabold text-ink">{station.name}</h3>
          {station.address && <p className="text-[12.5px] text-ink-2">{station.address}</p>}
        </div>
        {station.distanceMeters !== null && (
          <span className="shrink-0 text-right text-[11px] text-ink-3">
            <span className="block text-sm font-extrabold text-ink">≈ {formatKm(station.distanceMeters / 1000)}</span>
            {distanceLabel}
          </span>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-1.5">
        {station.openNow === true && <Badge tone="success">Aberto agora</Badge>}
        {station.openNow === false && <Badge tone="danger">Fechado agora</Badge>}
        {station.rating !== undefined && (
          <Badge><Star size={11} className="fill-current" /> {formatNumber(station.rating, 1)} ({station.userRatingCount ?? 0})</Badge>
        )}
        {station.offersFilteredFuel === null && <Badge tone="warning">Combustíveis não informados pela fonte</Badge>}
        {station.fuelPrices.length === 0 && reports.length === 0 && <span className="text-xs text-ink-3">Preço não informado</span>}
      </div>

      {station.fuelPrices.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-ink-3">Preços publicados no Google</p>
          <ul className="mt-1 space-y-0.5 text-sm">
            {station.fuelPrices.map((p) => (
              <li key={p.type} className="flex justify-between gap-2">
                <span>{GOOGLE_FUEL_LABELS[p.type] ?? p.type}</span>
                <span className="tabular-nums">
                  {formatCurrency(p.price)} <span className="text-xs text-ink-3">· atualizado em {formatDate(p.updatedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {reports.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-ink-3">Preços informados por você</p>
          <ul className="mt-1 space-y-0.5 text-sm">
            {reports.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <span>{FUEL_LABELS[r.fuelType]}</span>
                <span className="flex items-center gap-1 tabular-nums">
                  {formatCurrency(r.price)} <span className="text-xs text-ink-3">· {formatDate(r.informedAt)}</span>
                  <button type="button" aria-label="Remover preço informado" onClick={(e) => { e.stopPropagation(); void removeReport(r.id); }} className="grid size-7 place-items-center rounded text-ink-3 hover:text-danger">
                    <Trash size={13} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}


      <div onClick={(e) => e.stopPropagation()}>
        {reporting ? (
          <StationPriceForm
            onCancel={() => setReporting(false)}
            onSubmit={async (fuelType, price) => {
              await report({ stationId: station.id, stationName: station.name, fuelType, price });
              setReporting(false);
            }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={<Pencil size={15} />} onClick={() => setReporting(true)}>
              Informar preço
            </Button>
            <a
              href={googleMapsUrl(station)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-accent-soft px-3 text-sm font-bold text-accent-text"
            >
              <ExternalLink size={15} /> Abrir no Maps
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
