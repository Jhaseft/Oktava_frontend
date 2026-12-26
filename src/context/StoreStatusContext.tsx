import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getStoreStatus, StoreStatus } from '@/src/services/store.service';

type StoreStatusContextValue = {
  isOpen: boolean;
  message: string;
  status: StoreStatus | null;
  refresh: () => Promise<void>;
};

const StoreStatusContext = createContext<StoreStatusContextValue | null>(null);

/**
 * Estado de la tienda (abierto/cerrado/pausado). Se consulta UNA sola vez al
 * entrar a la app; NO hace polling. El backend ya calcula el horario de Bolivia,
 * la pausa manual y devuelve el `message` listo para mostrar.
 *
 * El momento crítico (crear pedido) lo revalida el servidor con `assertOpen`
 * (lanza STORE_CLOSED con el mensaje), así que no hace falta refrescar en vacío.
 * `refresh` queda expuesto para re-chequear a demanda (p. ej. en el checkout).
 * Fail-open: hasta la primera respuesta, isOpen = true para no bloquear.
 */
export function StoreStatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<StoreStatus | null>(null);

  const refresh = useCallback(async () => {
    const s = await getStoreStatus();
    setStatus(s);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <StoreStatusContext.Provider
      value={{
        isOpen: status?.isOpen ?? true,
        message: status?.message ?? '',
        status,
        refresh,
      }}
    >
      {children}
    </StoreStatusContext.Provider>
  );
}

export function useStoreStatus() {
  const ctx = useContext(StoreStatusContext);
  if (!ctx) throw new Error('useStoreStatus debe usarse dentro de <StoreStatusProvider>');
  return ctx;
}
