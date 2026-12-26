import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { AppState } from 'react-native';
import { orderService } from '@/src/services/order.service';
import { useAuth } from '@/src/context/AuthContext';
import type { Order } from '@/src/types/order.types';

export const ACTIVE_STATUSES = new Set(['PENDING', 'ACCEPTED', 'PREPARING', 'ON_THE_WAY', 'PICKED_UP']);

// Tipos de push que mueven el estado de un pedido (los emite el backend Nest al
// confirmarse un pago o al llegar el callback de estado del restaurante).
const ORDER_PUSH_TYPES = new Set(['order', 'payment_confirmed']);

type OrderContextValue = {
  activeOrders: Order[];
  allOrders: Order[];
  isLoading: boolean;
  refresh: () => Promise<void>;
};

const OrderContext = createContext<OrderContextValue | null>(null);

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    try {
      const data = await orderService.getMyOrders();
      setAllOrders(data);
    } catch {}
  }, [token]);

  const refresh = useCallback(async () => {
    await fetchOrders();
  }, [fetchOrders]);

  // Carga inicial + red de seguridad al volver a primer plano: los cambios de
  // estado llegan por push (ver abajo), pero si uno entró con la app cerrada,
  // al reabrir sincronizamos. Sin polling: no pregunta "¿cambió algo?" en vacío.
  useEffect(() => {
    if (!token) {
      setAllOrders([]);
      return;
    }

    setIsLoading(true);
    fetchOrders().finally(() => setIsLoading(false));

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') fetchOrders();
    });
    return () => sub.remove();
  }, [token, fetchOrders]);

  // Dirigido por eventos: cuando el backend empuja un cambio de estado del pedido
  // (restaurante → webhook → Nest → push), traemos la lista fresca al instante.
  // Reemplaza por completo al polling mientras la app está en primer plano.
  useEffect(() => {
    if (!token) return;
    let sub: { remove: () => void } | null = null;

    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        sub = Notifications.addNotificationReceivedListener((notification) => {
          const type = notification.request.content.data?.type;
          if (typeof type === 'string' && ORDER_PUSH_TYPES.has(type)) fetchOrders();
        });
      } catch {}
    })();

    return () => sub?.remove();
  }, [token, fetchOrders]);

  const activeOrders = useMemo(
    () => allOrders.filter((o) => ACTIVE_STATUSES.has(o.status)),
    [allOrders],
  );

  return (
    <OrderContext.Provider value={{ activeOrders, allOrders, isLoading, refresh }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders debe usarse dentro de <OrderProvider>');
  return ctx;
}
