import { Motorbike, Car, Pencil, Star, Trash, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FUEL_LABELS } from '@/modules/fuel/constants/fuel.constants';
import { formatKmPerLiter } from '@/utils/format';
import { getCompatibleFuels } from '../calculations/consumption';
import { VEHICLE_KIND_LABELS } from '../constants/vehicle.constants';
import type { Vehicle } from '../types/vehicle.types';

const KIND_ICON = { carro: Car, moto: Motorbike, outro: Truck } as const;

interface VehicleCardProps {
  vehicle: Vehicle;
  isDefault: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}

export function VehicleCard({ vehicle, isDefault, onEdit, onDelete, onSetDefault }: VehicleCardProps) {
  const Icon = KIND_ICON[vehicle.kind];
  return (
    <article className="flex flex-col gap-4 rounded-[22px] border border-line bg-surface p-4 animate-slide-up">
      <header className="flex items-center gap-3">
        <div className="grid size-[52px] shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-text">
          <Icon size={24} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-[17px] font-extrabold text-ink">{vehicle.name}</h3>
            {isDefault && <Badge tone="brand" className="tracking-[0.04em] uppercase">Padrão</Badge>}
          </div>
          <p className="truncate text-[13px] text-ink-2">
            {[VEHICLE_KIND_LABELS[vehicle.kind], vehicle.brand, vehicle.model].filter(Boolean).join(' · ')}
          </p>
        </div>
      </header>

      {getCompatibleFuels(vehicle).map((fuel) => {
        const c = vehicle.consumption[fuel];
        const items = [
          ['Cidade', c?.city],
          ['Estrada', c?.highway],
          ['Média', c?.average],
        ] as const;
        return (
          <section key={fuel} aria-label={FUEL_LABELS[fuel]} className="flex flex-col gap-2">
            <h4 className="text-[11px] font-extrabold tracking-[0.08em] text-ink-3 uppercase">{FUEL_LABELS[fuel]}</h4>
            <dl className="grid grid-cols-3 gap-2">
              {items.map(([label, value]) => (
                <div key={label} className="rounded-xl bg-surface-2 px-3 py-2.5" aria-label={`${label}: ${value ? formatKmPerLiter(value) : 'não informado'}`}>
                  <dt className="text-xs font-semibold text-ink-3">{label}</dt>
                  <dd className="text-base font-extrabold text-ink">{value ? formatKmPerLiter(value) : '—'}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      <footer className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" className="min-h-[46px]" icon={<Pencil size={16} />} onClick={onEdit}>
            Editar
          </Button>
          <Button variant="danger" className="min-h-[46px]" icon={<Trash size={16} />} onClick={onDelete} aria-label={`Excluir ${vehicle.name}`}>
            Excluir
          </Button>
        </div>
        {!isDefault && (
          <Button size="sm" variant="ghost" icon={<Star size={14} />} onClick={onSetDefault}>
            Definir como padrão
          </Button>
        )}
      </footer>
    </article>
  );
}
