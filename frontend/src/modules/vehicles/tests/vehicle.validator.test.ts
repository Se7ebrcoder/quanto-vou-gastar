import { describe, expect, it } from 'vitest';
import { emptyVehicleForm, formToVehicle, vehicleFormSchema, vehicleToForm } from '../validators/vehicle.validator';

describe('vehicleFormSchema', () => {
  it('exige nome e ao menos um consumo', () => {
    const result = vehicleFormSchema.safeParse(emptyVehicleForm());
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
    expect(paths).toContain('name');
    expect(paths).toContain('fuels.gasolina_comum.average');
  });

  it('rejeita consumo zero ou negativo', () => {
    const form = emptyVehicleForm();
    form.name = 'Carro';
    form.fuels.gasolina_comum.city = '0';
    form.fuels.gasolina_comum.highway = '-5';
    const result = vehicleFormSchema.safeParse(form);
    expect(result.success).toBe(false);
  });

  it('aceita vírgula decimal e converte para a entidade', () => {
    const form = emptyVehicleForm();
    form.name = ' Carro ';
    form.fuels.gasolina_comum.city = '11,5';
    form.fuels.etanol = { enabled: true, city: '', highway: '', average: '7,8' };
    const parsed = vehicleFormSchema.parse(form);
    const vehicle = formToVehicle(parsed, undefined, new Date('2026-01-01'));
    expect(vehicle.name).toBe('Carro');
    expect(vehicle.consumption).toEqual({ gasolina_comum: { city: 11.5 }, etanol: { average: 7.8 } });
    expect(vehicleToForm(vehicle).fuels.etanol.average).toBe('7,8');
  });
});
