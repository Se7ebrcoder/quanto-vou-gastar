import { zodResolver } from '@hookform/resolvers/zod';
import { clsx } from 'clsx';
import { useForm, useWatch } from 'react-hook-form';
import { Field, inputClassName } from '@/components/forms/Field';
import { Button } from '@/components/ui/Button';
import { FUEL_LABELS, FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import { VEHICLE_KIND_LABELS } from '../constants/vehicle.constants';
import type { Vehicle, VehicleKind } from '../types/vehicle.types';
import {
  emptyVehicleForm,
  formToVehicle,
  vehicleFormSchema,
  vehicleToForm,
  type VehicleFormValues,
} from '../validators/vehicle.validator';

interface VehicleFormProps {
  vehicle?: Vehicle;
  onSubmit: (vehicle: Vehicle) => Promise<void> | void;
  onCancel: () => void;
}

const CONSUMPTION_FIELDS = [
  { key: 'city', label: 'Cidade' },
  { key: 'highway', label: 'Estrada' },
  { key: 'average', label: 'Média geral' },
] as const;

export function VehicleForm({ vehicle, onSubmit, onCancel }: VehicleFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: vehicle ? vehicleToForm(vehicle) : emptyVehicleForm(),
  });

  const fuels = useWatch({ control, name: 'fuels' });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => onSubmit(formToVehicle(values, vehicle)))}
    >
      <Field label="Nome ou identificação" error={errors.name?.message}>
        {({ id, describedBy, invalid }) => (
          <input id={id} aria-describedby={describedBy} aria-invalid={invalid} placeholder="Ex.: Carro da família" className={inputClassName(invalid)} {...register('name')} />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Marca (opcional)">
          {({ id }) => <input id={id} placeholder="Ex.: Fiat" className={inputClassName()} {...register('brand')} />}
        </Field>
        <Field label="Modelo (opcional)">
          {({ id }) => <input id={id} placeholder="Ex.: Argo 1.0" className={inputClassName()} {...register('model')} />}
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Tipo de veículo</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(VEHICLE_KIND_LABELS) as VehicleKind[]).map((kind) => (
            <label key={kind} className="cursor-pointer">
              <input type="radio" value={kind} className="peer sr-only" {...register('kind')} />
              <span className="flex min-h-11 items-center justify-center rounded-xl text-sm font-medium ring-1 ring-slate-200 peer-checked:bg-brand-50 peer-checked:text-brand-800 peer-checked:ring-brand-500 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-600">
                {VEHICLE_KIND_LABELS[kind]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-slate-700">Combustíveis e consumo (km/l)</legend>
        <p className="text-xs text-slate-500">
          Marque os combustíveis que o veículo aceita e informe o consumo de cada um. Se não souber cidade/estrada, preencha só a média geral.
        </p>
        {errors.fuels?.root?.message || errors.fuels?.message ? (
          <p className="text-xs text-red-600">{errors.fuels?.root?.message ?? errors.fuels?.message}</p>
        ) : null}
        {FUEL_TYPES.map((fuel) => {
          const enabled = fuels[fuel].enabled;
          const fuelErrors = errors.fuels?.[fuel];
          return (
            <div key={fuel} className={clsx('rounded-xl p-3 ring-1 transition-colors', enabled ? 'bg-brand-50/50 ring-brand-200' : 'bg-white ring-slate-200')}>
              <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium">
                <input type="checkbox" className="size-5 accent-brand-700" {...register(`fuels.${fuel}.enabled`)} />
                {FUEL_LABELS[fuel]}
              </label>
              {enabled && (
                <div className="mt-3 grid grid-cols-3 gap-2 animate-fade-in">
                  {CONSUMPTION_FIELDS.map(({ key, label }) => (
                    <Field key={key} label={label} error={fuelErrors?.[key]?.message}>
                      {({ id, describedBy, invalid }) => (
                        <input
                          id={id}
                          inputMode="decimal"
                          placeholder="km/l"
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          className={inputClassName(invalid)}
                          {...register(`fuels.${fuel}.${key}`)}
                        />
                      )}
                    </Field>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </fieldset>

      <div className="flex gap-3">
        <Button variant="secondary" fullWidth onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" fullWidth loading={isSubmitting}>
          {vehicle ? 'Salvar alterações' : 'Adicionar veículo'}
        </Button>
      </div>
    </form>
  );
}
