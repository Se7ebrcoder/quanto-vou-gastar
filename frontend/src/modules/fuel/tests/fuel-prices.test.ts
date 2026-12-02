import { describe, expect, it } from 'vitest';
import { applyPrice } from '../services/fuel-prices.service';
import { validatePrice } from '../validators/fuel.validator';

describe('applyPrice', () => {
  it('cria registro com histórico', () => {
    const record = applyPrice(undefined, 'etanol', 4.2, new Date('2026-01-01T00:00:00Z'));
    expect(record).toEqual({
      fuelType: 'etanol',
      price: 4.2,
      updatedAt: '2026-01-01T00:00:00.000Z',
      history: [{ price: 4.2, informedAt: '2026-01-01T00:00:00.000Z' }],
    });
  });

  it('não duplica histórico quando o preço não muda', () => {
    const first = applyPrice(undefined, 'diesel', 6, new Date('2026-01-01'));
    const second = applyPrice(first, 'diesel', 6, new Date('2026-02-01'));
    expect(second.history).toHaveLength(1);
    expect(second.updatedAt).toBe(first.updatedAt);
  });

  it('adiciona novo preço no topo do histórico', () => {
    const first = applyPrice(undefined, 'diesel', 6, new Date('2026-01-01'));
    const second = applyPrice(first, 'diesel', 6.5, new Date('2026-02-01'));
    expect(second.history.map((h) => h.price)).toEqual([6.5, 6]);
  });

  it('rejeita preço negativo ou zero', () => {
    expect(() => applyPrice(undefined, 'etanol', -1)).toThrow();
    expect(() => applyPrice(undefined, 'etanol', 0)).toThrow();
  });
});

describe('validatePrice', () => {
  it('valida preços', () => {
    expect(validatePrice(null)).toMatch(/Informe/);
    expect(validatePrice(-2)).toMatch(/maior que zero/);
    expect(validatePrice(629)).toMatch(/incorreto/);
    expect(validatePrice(6.29)).toBeNull();
  });
});

describe('applyPrice sem histórico (digitação)', () => {
  it('atualiza o preço e registra no histórico só ao confirmar', () => {
    const typing = applyPrice(undefined, 'etanol', 4.5, new Date('2026-01-01'), false);
    expect(typing.price).toBe(4.5);
    expect(typing.history).toHaveLength(0);
    const committed = applyPrice(typing, 'etanol', 4.5, new Date('2026-01-01'), true);
    expect(committed.history).toEqual([{ price: 4.5, informedAt: '2026-01-01T00:00:00.000Z' }]);
  });
});
