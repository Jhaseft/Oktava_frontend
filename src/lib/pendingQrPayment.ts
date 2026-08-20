import type { BanecoQrResponse } from '@/src/services/payment.service';

// Handoff en memoria para pasar el QR recién generado del checkout a la pantalla
// de pago sin enviar la imagen base64 (grande) por los params del router.
let pending: BanecoQrResponse | null = null;

export function setPendingQrPayment(data: BanecoQrResponse) {
  pending = data;
}

export function consumePendingQrPayment(): BanecoQrResponse | null {
  const data = pending;
  pending = null;
  return data;
}
