import { describe, expect, it } from 'vitest';
import type { GeoPoint } from '@qvg/shared';
import { pointsForDirection, segmentLabels, type TripPoints } from '../utils/waypoints';

const p = (label: string, lat: number): GeoPoint => ({ label, location: { lat, lng: 0 }, source: 'search' });
const base: TripPoints = { origin: p('SP', 1), destination: p('RP', 4), stops: [p('Campinas', 2), p('Limeira', 3)], returnViaStops: false };
const labels = (points: GeoPoint[]) => points.map((x) => x.label);

describe('pointsForDirection', () => {
  it('ida passa pelas paradas na ordem', () => {
    expect(labels(pointsForDirection('outbound', base))).toEqual(['SP', 'Campinas', 'Limeira', 'RP']);
  });
  it('volta direta por padrão', () => {
    expect(labels(pointsForDirection('return', base))).toEqual(['RP', 'SP']);
  });
  it('volta pelas paradas em ordem inversa quando configurado', () => {
    expect(labels(pointsForDirection('return', { ...base, returnViaStops: true }))).toEqual(['RP', 'Limeira', 'Campinas', 'SP']);
  });
  it('sem paradas é origem → destino', () => {
    expect(labels(pointsForDirection('outbound', { ...base, stops: [] }))).toEqual(['SP', 'RP']);
  });
});

describe('segmentLabels', () => {
  it('gera um rótulo por trecho', () => {
    expect(segmentLabels('outbound', base)).toEqual([
      { from: 'SP', to: 'Campinas' },
      { from: 'Campinas', to: 'Limeira' },
      { from: 'Limeira', to: 'RP' },
    ]);
  });
});
