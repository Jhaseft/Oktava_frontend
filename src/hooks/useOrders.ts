import { useCallback, useEffect, useMemo, useState } from 'react';
import { orderService } from '@/src/services/order.service';
import { paymentService } from '@/src/services/payment.service';
import { useOrders as useOrderStore } from '@/src/context/OrderContext';
import type { Order } from '@/src/types/order.types';

// Filtro pensado por lo que le interesa al usuario, no por cada estado crudo:
// "Pendientes" = todo lo que NO está entregado ni cancelado (en curso).
export type OrderFilter = 'all' | 'pending' | 'delivered' | 'cancelled';

export const ORDER_FILTERS: { key: OrderFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pending', label: 'Pendientes' },
  { key: 'delivered', label: 'Entregados' },
  { key: 'cancelled', label: 'Cancelados' },
];

function matchesFilter(status: Order['status'], filter: OrderFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'delivered') return status === 'COMPLETED';
  if (filter === 'cancelled') return status === 'CANCELLED';
  return status !== 'COMPLETED' && status !== 'CANCELLED';
}

/**
 * Estado de UI de "Mis pedidos". La lista y su refresco viven en OrderContext
 * (dirigido por push, sin polling); este hook solo agrega lo propio de la
 * pantalla: reconciliación de QR al abrir, pull-to-refresh, confirmar recepción
 * y filtros.
 */
export function useOrders() {
  const { allOrders: orders, refresh } = useOrderStore();
  const [reconciling, setReconciling] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [selected, setSelected] = useState<Order | null>(null);
  const [filter, setFilter] = useState<OrderFilter>('all');

  useEffect(() => {
    // Reconciliación bajo demanda: al abrir Pedidos, el backend revisa contra el
    // banco los pagos QR pendientes del usuario (rescata pagos hechos con la app
    // cerrada) y luego traemos la lista ya actualizada.
    paymentService
      .reconcileBaneco()
      .catch(() => undefined)
      .finally(() => refresh().finally(() => setReconciling(false)));
  }, [refresh]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const confirmReceived = useCallback(async (id: string) => {
    setConfirming(id);
    try {
      await orderService.confirmReceived(id);
      await refresh();
    } catch {
      // silencioso
    } finally {
      setConfirming(null);
    }
  }, [refresh]);

  const visible = useMemo(
    () => orders.filter((o) => matchesFilter(o.status, filter)),
    [orders, filter],
  );

  return {
    orders,
    visible,
    filter,
    setFilter,
    loading: reconciling && orders.length === 0,
    refreshing,
    confirming,
    selected,
    setSelected,
    onRefresh,
    confirmReceived,
  };
}
