import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { getDeliveryZones } from '@/src/services/store.service';
import { MAX_DELIVERY_KM, feeFromZones, type DeliveryZone } from '@/src/lib/maps';

type DeliveryZonesContextValue = {
  zones: DeliveryZone[];
  /** Radio máximo de entrega (km) = zona más lejana, o fallback si no cargaron. */
  maxDeliveryKm: number;
  /** Costo del delivery para una distancia, según la tabla de zonas. */
  feeForKm: (km: number) => number;
  refresh: () => Promise<void>;
};

const DeliveryZonesContext = createContext<DeliveryZonesContextValue | null>(null);

export function DeliveryZonesProvider({ children }: { children: React.ReactNode }) {
  const [zones, setZones] = useState<DeliveryZone[]>([]);

  const refresh = useCallback(async () => {
    const z = await getDeliveryZones();
    setZones(z);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const maxDeliveryKm = zones.length ? zones[zones.length - 1].maxKm : MAX_DELIVERY_KM;

  return (
    <DeliveryZonesContext.Provider
      value={{
        zones,
        maxDeliveryKm,
        feeForKm: (km: number) => feeFromZones(km, zones),
        refresh,
      }}
    >
      {children}
    </DeliveryZonesContext.Provider>
  );
}

export function useDeliveryZones() {
  const ctx = useContext(DeliveryZonesContext);
  if (!ctx) throw new Error('useDeliveryZones debe usarse dentro de <DeliveryZonesProvider>');
  return ctx;
}
