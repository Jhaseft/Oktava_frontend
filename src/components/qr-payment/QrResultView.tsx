import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type PaidProps = { onContinue: () => void };

/** Estado de pago confirmado. */
export function QrPaidView({ onContinue }: PaidProps) {
  return (
    <View className="items-center gap-4">
      <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center">
        <Ionicons name="checkmark-circle" size={56} color="#16a34a" />
      </View>
      <Text className="text-brand-black text-xl font-lemon-bold uppercase">Pago confirmado</Text>
      <Text className="text-brand-muted text-sm font-lemon text-center">
        Tu pago fue recibido. Estamos llevándote a tus pedidos…
      </Text>
      <ActivityIndicator size="small" color="#c1121f" />
      <Pressable onPress={onContinue} className="mt-2">
        <Text className="text-brand-red text-sm font-lemon-bold underline">Ver mis pedidos</Text>
      </Pressable>
    </View>
  );
}

type ExpiredProps = {
  title: string;
  message: string;
  onContinue: () => void;
};

/** Estado de QR expirado / anulado / error (sin datos de QR). */
export function QrExpiredView({ title, message, onContinue }: ExpiredProps) {
  return (
    <View className="items-center gap-4">
      <View className="w-20 h-20 rounded-full bg-brand-surface items-center justify-center border border-brand-border">
        <Ionicons name="alert-circle-outline" size={52} color="#c1121f" />
      </View>
      <Text className="text-brand-black text-xl font-lemon-bold uppercase text-center">{title}</Text>
      <Text className="text-brand-muted text-sm font-lemon text-center">{message}</Text>
      <Pressable
        onPress={onContinue}
        className="mt-2 h-12 px-8 rounded-xl bg-brand-red items-center justify-center active:opacity-90"
      >
        <Text className="text-white text-[15px] font-lemon-bold uppercase">Ver mis pedidos</Text>
      </Pressable>
    </View>
  );
}
