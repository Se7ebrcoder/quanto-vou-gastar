import { describe, expect, it } from 'vitest';
import { boundsOf, decodePolyline, distanceToPathMeters, haversineMeters } from '../utils/polyline';

describe('decodePolyline', () => {
  it('decodifica o exemplo oficial do Google', () => {
    const points = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(points).toHaveLength(3);
    expect(points[0]!.lat).toBeCloseTo(38.5, 5);
    expect(points[0]!.lng).toBeCloseTo(-120.2, 5);
    expect(points[1]!.lat).toBeCloseTo(40.7, 5);
    expect(points[1]!.lng).toBeCloseTo(-120.95, 5);
    expect(points[2]!.lat).toBeCloseTo(43.252, 5);
    expect(points[2]!.lng).toBeCloseTo(-126.453, 5);
  });
});

describe('distâncias auxiliares (somente proximidade de postos)', () => {
  it('haversine aproximado', () => {
    // 1 grau de latitude ≈ 111,2 km
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, -2);
  });

  it('distância de ponto ao traçado', () => {
    const path = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 1 },
    ];
    expect(distanceToPathMeters({ lat: 0.01, lng: 0.5 }, path)).toBeCloseTo(1112, -1);
    expect(distanceToPathMeters({ lat: 0, lng: 0.5 }, path)).toBeLessThan(1);
  });

  it('limites do traçado', () => {
    expect(boundsOf([{ lat: 1, lng: 2 }, { lat: -1, lng: 5 }])).toEqual({ north: 1, south: -1, east: 5, west: 2 });
    expect(boundsOf([])).toBeNull();
  });
});
