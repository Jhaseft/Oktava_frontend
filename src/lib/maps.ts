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
export const MAX_DELIVERY_KM = 14;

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

export function calcDeliveryFee(km: number): number {
  // Base 10 Bs hasta 2 km; +1 Bs por cada 0.5 km adicionales.
  // Ej: 2 km → 10, 2.5 km → 11, 3 km → 12, y así.
  const extra = Math.max(0, km - 2);
  return Math.round(10 + extra * 2);
}
