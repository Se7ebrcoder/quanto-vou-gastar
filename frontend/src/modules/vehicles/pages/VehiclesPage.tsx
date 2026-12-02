import { useState } from 'react';
import { Car, Plus } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/navigation/PageHeader';
import { VehicleCard } from '../components/VehicleCard';
import { VehicleForm } from '../components/VehicleForm';
import { findVehicle, useVehiclesStore } from '../store/vehicles.store';

export function VehiclesPage() {
  const { vehicles, defaultVehicleId, save, remove, setDefault } = useVehiclesStore();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const editingVehicle = editing && editing !== 'new' ? findVehicle(vehicles, editing) : undefined;

  if (editing) {
    return (
      <div className="space-y-4">
        <PageHeader title={editing === 'new' ? 'Novo veículo' : 'Editar veículo'} onBack={() => setEditing(null)} />
        <Card>
          <VehicleForm
            vehicle={editingVehicle ?? undefined}
            onCancel={() => setEditing(null)}
            onSubmit={async (vehicle) => {
              await save(vehicle);
              setEditing(null);
            }}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Meus Veículos"
        description="Cadastre o consumo de cada veículo para estimativas mais precisas."
        action={
          vehicles.length > 0 && (
            <button type="button" aria-label="Adicionar" onClick={() => setEditing('new')} className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-ink">
              <Plus size={24} />
            </button>
          )
        }
      />
      {vehicles.length === 0 ? (
        <EmptyState
          icon={<Car size={26} />}
          title="Nenhum veículo cadastrado"
          description="Os dados ficam salvos apenas neste dispositivo, sem necessidade de login."
          action={<Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>Adicionar veículo</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {vehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              isDefault={vehicle.id === defaultVehicleId}
              onEdit={() => setEditing(vehicle.id)}
              onSetDefault={() => void setDefault(vehicle.id)}
              onDelete={() => {
                if (window.confirm(`Excluir o veículo "${vehicle.name}"? As viagens já salvas no histórico serão mantidas.`)) {
                  void remove(vehicle.id);
                }
              }}
            />
          ))}
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="flex min-h-16 items-center justify-center gap-2 rounded-[22px] border-[1.5px] border-dashed border-line text-[15px] font-bold text-ink-2 hover:text-accent-text"
          >
            <Plus size={18} /> Adicionar outro veículo
          </button>
        </div>
      )}
    </div>
  );
}
