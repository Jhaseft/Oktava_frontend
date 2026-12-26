import { QueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

/**
 * Cliente de React Query (caché del lado del dispositivo).
 *  - staleTime: 60s "fresco" → durante ese rato no refetchea; después revalida en
 *    segundo plano (stale-while-revalidate) y muestra lo viejo mientras tanto.
 *  - gcTime 24h + persister en AsyncStorage → al abrir la app el menú aparece al
 *    instante desde disco, y se revalida contra el backend (que a su vez responde
 *    desde Redis). Dos capas de caché que se complementan.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 1000 * 60 * 60 * 24,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

/** Persiste la caché en AsyncStorage para que sobreviva reinicios de la app. */
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'oktava-query-cache',
});
