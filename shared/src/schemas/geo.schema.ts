import { z } from 'zod';

export const latLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** Limite da Google Routes API para paradas intermediárias. */
export const MAX_ROUTE_INTERMEDIATES = 25;

export const routeCalculationRequestSchema = z.object({
  origin: latLngSchema,
  destination: latLngSchema,
  intermediates: z.array(latLngSchema).max(MAX_ROUTE_INTERMEDIATES).optional().default([]),
  alternatives: z.boolean().optional().default(true),
});

export const geocodeQuerySchema = z
  .object({
    address: z.string().trim().min(2).max(300).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine((v) => Boolean(v.address) || (v.lat !== undefined && v.lng !== undefined), {
    message: 'Informe "address" ou "lat" e "lng".',
  });

export const gasStationNearRouteSchema = z.object({
  encodedPolyline: z.string().min(2).max(200_000),
  origin: latLngSchema.optional(),
});

export const gasStationSearchSchema = z.object({
  center: latLngSchema,
  radiusMeters: z.number().min(100).max(50_000).optional().default(5000),
});
