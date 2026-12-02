import type { TripHistoryStats, TripRecord } from '../types/trip-history.types';

export function computeHistoryStats(records: TripRecord[]): TripHistoryStats {
  const totalCost = records.reduce((sum, r) => sum + r.totals.total, 0);
  const totalDistanceKm = records.reduce((sum, r) => sum + r.totals.distanceKm, 0);
  const totalLiters = records.reduce((sum, r) => sum + r.totals.liters, 0);
  const fuelCost = records.reduce((sum, r) => sum + r.totals.fuelCost, 0);
  return {
    count: records.length,
    totalCost,
    totalDistanceKm,
    totalLiters,
    averageCost: records.length ? totalCost / records.length : 0,
    averageCostPerKm: totalDistanceKm > 0 ? fuelCost / totalDistanceKm : 0,
  };
}
