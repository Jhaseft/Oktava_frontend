import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { consumePendingQrPayment } from '@/src/lib/pendingQrPayment';
import { paymentService, type BanecoQrStatus } from '@/src/services/payment.service';
import { useOrders } from '@/src/context/OrderContext';

// Estado de la pantalla: además de los 3 del banco, EXPIRED (se agotó el tiempo
// del lado del cliente) y ERROR (llegamos sin qrId).
type ScreenStatus = BanecoQrStatus | 'EXPIRED' | 'ERROR';

const EXPIRE_SECONDS = 10 * 60; // ventana de UX antes de dar el QR por vencido

/**
 * Orquesta el pago por QR. NO hace polling: el usuario paga escaneando el QR y
 * luego pulsa "Confirmar pago", que dispara una única consulta al banco.
 *
 * La fuente de verdad es el `qrId` que llega como PARAM de ruta: la pantalla es
 * un tab con href:null, por lo que se mantiene montada entre compras y NO se
 * remonta sola. Al re-navegar con un qrId nuevo, este hook reinicia su estado y
 * vuelve a tomar la imagen del handoff.
 */
export function useQrPayment() {
  const { qrId, orderNumber, amount } = useLocalSearchParams<{
    qrId?: string;
    orderNumber?: string;
    amount?: string;
  }>();

  // La imagen base64 (grande) viaja por el handoff en memoria, no por params.
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [status, setStatus] = useState<ScreenStatus>(qrId ? 'PENDING' : 'ERROR');
  const [secondsLeft, setSecondsLeft] = useState(EXPIRE_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  // true cuando la última verificación manual respondió que aún no está pagado.
  const [pendingNotice, setPendingNotice] = useState(false);
  // Marca de tiempo absoluta de vencimiento (reloj real). Así el contador no se
  // congela cuando la app pasa a segundo plano: siempre se recalcula el resto.
  const expiresAtRef = useRef<number>(Date.now() + EXPIRE_SECONDS * 1000);

  const { refresh: refreshOrders } = useOrders();

  const goToOrders = useCallback(() => {
    router.navigate({ pathname: '/(cliente)/orders', params: { from: 'checkout' } });
  }, []);

  // Al cambiar el qrId (nueva compra) reiniciamos todo y tomamos la imagen del
  // handoff recién dejado por el checkout.
  useEffect(() => {
    const data = consumePendingQrPayment();
    setQrImage(data && data.qrId === qrId ? data.qrImage : null);
    setStatus(qrId ? 'PENDING' : 'ERROR');
    expiresAtRef.current = Date.now() + EXPIRE_SECONDS * 1000;
    setSecondsLeft(EXPIRE_SECONDS);
    setPendingNotice(false);
    setVerifying(false);
  }, [qrId]);

  // Cuenta regresiva basada en reloj real. Se recalcula en cada tick y al volver
  // la app al primer plano, por lo que refleja el tiempo realmente transcurrido
  // aunque el usuario haya salido de la app.
  useEffect(() => {
    if (status !== 'PENDING') return;
    const tick = () => {
      const left = Math.max(0, Math.round((expiresAtRef.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) setStatus('EXPIRED');
    };
    tick();
    const id = setInterval(tick, 1000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') tick();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [status]);

  // Al confirmarse el pago, dejamos ver el éxito un instante y vamos a Pedidos.
  useEffect(() => {
    if (status !== 'PAID') return;
    refreshOrders();
    const id = setTimeout(goToOrders, 1800);
    return () => clearTimeout(id);
  }, [status, goToOrders, refreshOrders]);

  // Consulta única al banco, disparada por el botón "Confirmar pago".
  const verifyPayment = useCallback(async () => {
    if (!qrId || verifying) return;
    setVerifying(true);
    setPendingNotice(false);
    try {
      const res = await paymentService.getBanecoQrStatus(qrId);
      if (res.status === 'PAID') setStatus('PAID');
      else if (res.status === 'CANCELED') setStatus('CANCELED');
      else setPendingNotice(true); // sigue pendiente
    } catch {
      setPendingNotice(true); // no se pudo confirmar; el pedido sigue pendiente
    } finally {
      setVerifying(false);
    }
  }, [qrId, verifying]);

  // Guarda el PNG del QR (base64) en la galería del dispositivo.
  const downloadQr = useCallback(async () => {
    if (!qrImage || downloading) return;
    setDownloading(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert('Permiso requerido', 'Necesitamos acceso a tus fotos para guardar el QR.');
        return;
      }
      const fileUri = `${FileSystem.cacheDirectory}oktava-qr-${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, qrImage, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await MediaLibrary.saveToLibraryAsync(fileUri);
      Alert.alert('QR guardado', 'El código QR se guardó en tu galería.');
    } catch {
      Alert.alert('Error', 'No se pudo guardar el QR. Intenta de nuevo.');
    } finally {
      setDownloading(false);
    }
  }, [qrImage, downloading]);

  // Anula el QR en el banco. Es "paid-safe": el backend, si el banco reporta que
  // ya se pagó, acredita en vez de cancelar y responde { paid: true }.
  const cancelAtBank = useCallback(async (): Promise<boolean> => {
    if (!qrId) return false;
    try {
      const res = await paymentService.cancelBanecoQr(qrId);
      return !!res?.paid;
    } catch {
      // Si falla la anulación, igual seguimos: el QR es de un solo uso y vence.
      return false;
    }
  }, [qrId]);

  // Cancelar explícito (solo botón "Cancelar pedido"): anula y vuelve a Pedidos.
  const cancel = useCallback(async () => {
    await cancelAtBank();
    goToOrders();
  }, [cancelAtBank, goToOrders]);

  // El usuario puede salir a pagar en su banco y volver. Al regresar la app al
  // primer plano, verificamos automáticamente: si ya pagó mientras estaba afuera,
  // se confirma sin que tenga que pulsar nada.
  useEffect(() => {
    if (status !== 'PENDING' || !qrId) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      void (async () => {
        try {
          const res = await paymentService.getBanecoQrStatus(qrId);
          if (res.status === 'PAID') setStatus('PAID');
          else if (res.status === 'CANCELED') setStatus('CANCELED');
        } catch {
          // Silencioso: puede confirmar manualmente con el botón.
        }
      })();
    });
    return () => sub.remove();
  }, [status, qrId]);

  const minutes = String(Math.floor(Math.max(secondsLeft, 0) / 60)).padStart(2, '0');
  const seconds = String(Math.max(secondsLeft, 0) % 60).padStart(2, '0');
  const amountLabel = amount ? `Bs. ${Number(amount).toFixed(2)}` : '';

  return {
    qrImage,
    orderNumber: orderNumber ?? null,
    amountLabel,
    status,
    countdown: `${minutes}:${seconds}`,
    verifying,
    pendingNotice,
    verifyPayment,
    downloading,
    downloadQr,
    goToOrders,
    cancel,
  };
}
