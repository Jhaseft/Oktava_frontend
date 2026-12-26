import { useQuery } from '@tanstack/react-query';
import { getStoreStatus, StoreStatus } from '@/src/services/store.service';

const POLL_INTERVAL_MS = 60000; // revalida el estado cada 60s

/**
 * Estado de la tienda (abierto/cerrado/pausado) vía React Query.
 *
 * Reemplaza el polling manual con `setInterval`: React Query dedupe la petición
 * entre todos los componentes que usan este hook (comparten `queryKey`), hace un
 * solo refetch cada 60s y revalida al volver la app a primer plano (vía
 * `focusManager`, ver [src/lib/queryClient.ts]). Ya no hace falta un Provider: la
 * caché global de `QueryClient` es la fuente única compartida.
 *
 * Fail-open: mientras no llega la primera respuesta, `isOpen = true` para no
 * bloquear el checkout por un arranque lento o un error de red.
 */
export function useStoreStatus() {
  const { data, refetch } = useQuery({
    queryKey: ['store-status'],
    queryFn: getStoreStatus,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const refresh = async () => {
    await refetch();
  };

  return {
    isOpen: data?.isOpen ?? true,
    message: data?.message ?? '',
    status: (data ?? null) as StoreStatus | null,
    refresh,
  };
}
