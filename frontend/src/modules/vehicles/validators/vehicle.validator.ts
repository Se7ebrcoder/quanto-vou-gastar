import { z } from 'zod';
import { FUEL_LABELS, FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { parseDecimal, toInputValue } from '@/utils/format';
import { createId } from '@/utils/id';
import { MAX_KM_PER_LITER } from '../constants/vehicle.constants';
import type { FuelConsumption, Vehicle } from '../types/vehicle.types';

const consumptionField = z
  .string()
  .trim()
  .refine((value) => {
    if (!value) return true;
    const n = parseDecimal(value);
    return n !== null && n > 0 && n <= MAX_KM_PER_LITER;
  }, `Informe um consumo entre 0 e ${MAX_KM_PER_LITER} km/l.`);

const fuelConfigSchema = z.object({
  enabled: z.boolean(),
  city: consumptionField,
  highway: consumptionField,
  average: consumptionField,
});

export const vehicleFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe um nome para o veículo.').max(40, 'Use até 40 caracteres.'),
    brand: z.string().trim().max(40),
    model: z.string().trim().max(40),
    kind: z.enum(['carro', 'moto', 'outro']),
    fuels: z.object({
      gasolina_comum: fuelConfigSchema,
      gasolina_aditivada: fuelConfigSchema,
      etanol: fuelConfigSchema,
      diesel: fuelConfigSchema,
    }),
  })
  .superRefine((data, ctx) => {
    const enabled = FUEL_TYPES.filter((fuel) => data.fuels[fuel].enabled);
    if (enabled.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['fuels'], message: 'Selecione ao menos um combustível.' });
    }
    for (const fuel of enabled) {
      const { city, highway, average } = data.fuels[fuel];
      if (!city && !highway && !average) {
        ctx.addIssue({
          code: 'custom',
          path: ['fuels', fuel, 'average'],
          message: `Informe ao menos um consumo para ${FUEL_LABELS[fuel].toLowerCase()}.`,
        });
      }
    }
  });

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

const emptyFuel = { enabled: false, city: '', highway: '', average: '' };

export function emptyVehicleForm(): VehicleFormValues {
  return {
    name: '',
    brand: '',
    model: '',
    kind: 'carro',
    fuels: {
      gasolina_comum: { ...emptyFuel, enabled: true },
      gasolina_aditivada: { ...emptyFuel },
      etanol: { ...emptyFuel },
      diesel: { ...emptyFuel },
    },
  };
}

export function vehicleToForm(vehicle: Vehicle): VehicleFormValues {
  const form = emptyVehicleForm();
  form.name = vehicle.name;
  form.brand = vehicle.brand ?? '';
  form.model = vehicle.model ?? '';
  form.kind = vehicle.kind;
  for (const fuel of FUEL_TYPES) {
    const c = vehicle.consumption[fuel];
    form.fuels[fuel] = {
      enabled: Boolean(c),
      city: toInputValue(c?.city),
      highway: toInputValue(c?.highway),
      average: toInputValue(c?.average),
    };
  }
  return form;
}

/** Converte o formulário validado na entidade Vehicle. */
export function formToVehicle(values: VehicleFormValues, existing?: Vehicle, now = new Date()): Vehicle {
  const consumption: Partial<Record<FuelType, FuelConsumption>> = {};
  for (const fuel of FUEL_TYPES) {
    const config = values.fuels[fuel];
    if (!config.enabled) continue;
    const entry: FuelConsumption = {};
    const city = parseDecimal(config.city);
    const highway = parseDecimal(config.highway);
    const average = parseDecimal(config.average);
    if (city) entry.city = city;
    if (highway) entry.highway = highway;
    if (average) entry.average = average;
    consumption[fuel] = entry;
  }
  return {
    id: existing?.id ?? createId(),
    name: values.name.trim(),
    brand: values.brand.trim() || undefined,
    model: values.model.trim() || undefined,
    kind: values.kind,
    consumption,
    createdAt: existing?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
