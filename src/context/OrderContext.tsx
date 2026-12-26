import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { AppState } from 'react-native';
import { orderService } from '@/src/services/order.service';
import { useAuth } from '@/src/context/AuthContext';
import type { Order } from '@/src/types/order.types';

export const ACTIVE_STATUSES = new Set(['PENDING', 'ACCEPTED', 'PREPARING', 'ON_THE_WAY', 'PICKED_UP']);
const POLL_INTERVAL_MS = 8000;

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
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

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

  // Carga inicial y al volver a primer plano. Sin pedidos activos, acá termina:
  // no se queda pegándole a /orders/my en vacío.
  useEffect(() => {
    if (!token) {
      setAllOrders([]);
      return;
    }

    setIsLoading(true);
    fetchOrders().finally(() => setIsLoading(false));

    const sub = AppState.addEventListener('change', (next) => {
      const active = next === 'active';
      setAppActive(active);
      if (active) fetchOrders();
    });
    return () => sub.remove();
  }, [token, fetchOrders]);

  const activeOrders = useMemo(
    () => allOrders.filter((o) => ACTIVE_STATUSES.has(o.status)),
    [allOrders],
  );
  const hasActiveOrder = activeOrders.length > 0;

  // Polling solo mientras haya un pedido en curso que seguir y la app esté en
  // primer plano. Al entregarse/cancelarse el último, el intervalo se corta solo;
  // un pedido nuevo lo arranca vía refresh() desde el checkout.
  useEffect(() => {
    if (!token || !hasActiveOrder || !appActive) return;
    const timer = setInterval(fetchOrders, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [token, hasActiveOrder, appActive, fetchOrders]);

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
