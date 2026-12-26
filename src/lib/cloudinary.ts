/**
 * Optimiza una URL de Cloudinary insertando transformaciones tras `/upload/`:
 *  - f_auto: mejor formato (webp/avif según el device)
 *  - q_auto: calidad automática (mucho menos peso, sin pérdida visible)
 *  - w_<width> + c_limit: reescala hacia abajo al ancho pedido (nunca agranda)
 *
 * Reduce el ancho de banda de Cloudinary ~10-20x vs servir la imagen original.
 * Si la URL no es de Cloudinary (u otro CDN), se devuelve tal cual.
 */
export function cldUrl(url?: string | null, width?: number): string | undefined {
  if (!url) return undefined;
  const marker = '/upload/';
  const i = url.indexOf(marker);
  if (i === -1) return url;

  const after = url.slice(i + marker.length);
  // Ya tiene transformaciones aplicadas → no duplicar.
  if (/^(?:[a-z]{1,3}_[^/]+)(?:,[a-z]{1,3}_[^/]+)*\//.test(after)) return url;

  const t = ['f_auto', 'q_auto', 'c_limit', width ? `w_${width}` : null]
    .filter(Boolean)
    .join(',');
  return url.slice(0, i + marker.length) + t + '/' + after;
}

/** Anchos estándar por contexto (px). */
export const IMG = {
  thumb: 120,
  card: 400,
  option: 200,
  detail: 800,
  banner: 900,
} as const;
