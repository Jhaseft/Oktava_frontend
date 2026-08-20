import { View, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const QR_PX = 240;

type Props = {
  // PNG en base64 (sin el prefijo data:). Null mientras se genera o si falló.
  qrImage: string | null;
  expired?: boolean;
};

/** Tarjeta que muestra el QR base64 del banco (o un placeholder/estado expirado). */
export function QrCodeImage({ qrImage, expired = false }: Props) {
  return (
    <View
      className="bg-white rounded-3xl p-4 border border-brand-border items-center justify-center"
      style={{ width: QR_PX + 32, height: QR_PX + 32 }}
    >
      {expired ? (
        <View className="items-center gap-2">
          <Ionicons name="time-outline" size={44} color="#c1121f" />
        </View>
      ) : qrImage ? (
        <Image
          source={{ uri: `data:image/png;base64,${qrImage}` }}
          style={{ width: QR_PX, height: QR_PX }}
          resizeMode="contain"
        />
      ) : (
        <ActivityIndicator size="large" color="#c1121f" />
      )}
    </View>
  );
}
