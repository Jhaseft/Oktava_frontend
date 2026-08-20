import { useCallback } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAndroidBackHandler } from '@/src/hooks/useAndroidBackHandler';
import { useQrPayment } from '@/src/hooks/useQrPayment';
import { QrCodeImage } from '@/src/components/qr-payment/QrCodeImage';
import { QrPaidView, QrExpiredView } from '@/src/components/qr-payment/QrResultView';

export default function QRPaymentScreen() {
  const insets = useSafeAreaInsets();
  const { qrImage, orderNumber, amountLabel, status, countdown, verifying, pendingNotice, verifyPayment, downloading, downloadQr, goToOrders, cancel } = useQrPayment();

  // Salir con el QR pendiente = anularlo (para que el pedido no quede colgado).
  // Si ya está pagado, solo navegamos. `cancel` ya navega a Pedidos al terminar.
  const handleLeave = useCallback(() => {
    if (status === 'PENDING') void cancel();
    else goToOrders();
  }, [status, cancel, goToOrders]);

  // El pedido ya fue creado (PENDING_PAYMENT): el botón físico "atrás" no debe
  // volver al checkout vacío, sino anular y volver a la lista de pedidos.
  useAndroidBackHandler(
    useCallback(() => {
      handleLeave();
      return true;
    }, [handleLeave]),
  );

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-brand-border">
        <Pressable
          onPress={handleLeave}
          className="w-10 h-10 rounded-xl bg-brand-surface items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#141414" />
        </Pressable>
        <Text className="text-brand-black text-[17px] font-lemon-bold uppercase">Pago por QR</Text>
        <View className="w-10" />
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 32, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {status === 'PAID' ? (
          <View className="flex-1 justify-center">
            <QrPaidView onContinue={goToOrders} />
          </View>
        ) : status === 'ERROR' ? (
          <View className="flex-1 justify-center">
            <QrExpiredView
              title="Sin datos de pago"
              message="No pudimos cargar el QR. Revisa tus pedidos o intenta el pago nuevamente."
              onContinue={goToOrders}
            />
          </View>
        ) : status === 'EXPIRED' || status === 'CANCELED' ? (
          <View className="flex-1 justify-center">
            <QrExpiredView
              title={status === 'CANCELED' ? 'QR anulado' : 'QR expirado'}
              message="El código ya no es válido. Tu pedido quedó sin pagar; puedes volver a intentarlo desde el carrito."
              onContinue={goToOrders}
            />
          </View>
        ) : (
          <>
            {orderNumber ? (
              <Text className="text-brand-muted text-[13px] font-lemon mb-1">Pedido {orderNumber}</Text>
            ) : null}

            <Text className="text-brand-red text-4xl font-lemon-bold mb-6">{amountLabel}</Text>

            <QrCodeImage qrImage={qrImage} />

            <Pressable
              onPress={downloadQr}
              disabled={downloading || !qrImage}
              className={`flex-row items-center gap-2 border border-brand-border bg-white px-5 py-2.5 rounded-xl mt-4 ${downloading || !qrImage ? 'opacity-60' : 'active:opacity-80'}`}
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#141414" />
              ) : (
                <Ionicons name="download-outline" size={18} color="#141414" />
              )}
              <Text className="text-brand-black text-[14px] font-lemon-bold uppercase">
                {downloading ? 'Guardando…' : 'Descargar QR'}
              </Text>
            </Pressable>

            <View className="flex-row items-center gap-1.5 mt-4 mb-5">
              <Ionicons name="time-outline" size={14} color="#6b6b6b" />
              <Text className="text-brand-muted text-[13px] font-lemon">Expira en {countdown}</Text>
            </View>

            <Text className="text-brand-muted text-xs font-lemon text-center mb-6 leading-[18px]">
              Escanea este código con tu app bancaria y, una vez pagado,{'\n'}pulsa "Confirmar pago".
            </Text>

            {pendingNotice ? (
              <View className="flex-row items-center gap-2 bg-brand-surface border border-brand-border px-4 py-2.5 rounded-xl mb-4">
                <Ionicons name="information-circle-outline" size={16} color="#c1121f" />
                <Text className="text-brand-black text-[12px] font-lemon flex-1">
                  Aún no registramos tu pago. Si ya pagaste, espera unos segundos e intenta de nuevo.
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={verifyPayment}
              disabled={verifying}
              className={`w-full h-[52px] rounded-xl bg-brand-red items-center justify-center flex-row gap-2 mb-3 ${verifying ? 'opacity-70' : 'active:opacity-90'}`}
            >
              {verifying ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
              )}
              <Text className="text-white text-[15px] font-lemon-bold uppercase">
                {verifying ? 'Verificando…' : 'Confirmar pago'}
              </Text>
            </Pressable>

            <Pressable onPress={cancel}>
              <Text className="text-brand-muted text-[13px] font-lemon underline">Cancelar y volver a pedidos</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}
