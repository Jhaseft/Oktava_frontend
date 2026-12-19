export const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

export const hasGoogleMapsKey = GOOGLE_MAPS_API_KEY.length > 0;

/**
 * Arma dinámicamente el link de Google Maps a partir de una dirección (texto o
 * "lat,lng"). Sirve para abrir la ubicación sin exponer coordenadas en la UI.
 */
export function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`;
}

// ─── Delivery fee ──────────────────────────────────────────────────────────

export const STORE_LAT = -17.3924456;
export const STORE_LNG = -66.0693175;

// Fallback del radio máximo mientras no cargan las zonas del backend (o si falla
// la red). El valor real lo define la zona más lejana configurada en el web admin
// y llega por DeliveryZonesContext. El backend es la fuente de verdad del cobro.
export const MAX_DELIVERY_KM = 21;

export type DeliveryZone = { id?: number; maxKm: number; cost: number };

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Costo del delivery según la tabla de zonas del backend (misma fuente que cobra
// el servidor): el costo del primer rango cuyo `maxKm >=` la distancia.
export function feeFromZones(km: number, zones: DeliveryZone[]): number {
  const zone = zones.find((z) => km <= z.maxKm);
  return zone ? zone.cost : 0;
}
