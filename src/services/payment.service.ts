import { api } from './api';
import type { CreateOrderItem } from '@/src/types/order.types';

// ─── Tipos de request ─────────────────────────────────────────────────────────

export interface NiubizSessionItem {
  productId: string;
  quantity: number;
}

export interface CreateNiubizSessionPayload {
  orderType: 'DELIVERY' | 'PICKUP';
  addressId?: string;
  notes?: string;
  items: NiubizSessionItem[];
}

// ─── Tipos de respuesta ───────────────────────────────────────────────────────

export interface NiubizSessionResponse {
  orderId: string;
  orderNumber: string;
  sessionKey: string;
  purchaseNumber: string;
  merchantId: string;
  amount: number;
  currency: string;
  channel: string;
}

export interface NiubizAuthorizeResponse {
  success: boolean;
  orderId: string;
  orderNumber: string;
  paymentStatus: 'paid' | 'failed';
  orderStatus: string;
}

// ─── Servicio ─────────────────────────────────────────────────────────────────

// ─── BANECO QR ──────────────────────────────────────────────────────────────

export interface CreateBanecoQrPayload {
  orderType: 'DELIVERY' | 'PICKUP';
  addressId?: string;
  notes?: string;
  items: CreateOrderItem[];
}

export interface BanecoQrResponse {
  orderId: string;
  orderNumber: string;
  qrId: string;
  qrImage: string; // PNG en base64 (sin el prefijo data:)
  amount: number;
  currency: string;
  dueDate: string;
}

export type BanecoQrStatus = 'PENDING' | 'PAID' | 'CANCELED';

export interface BanecoQrStatusResponse {
  status: BanecoQrStatus;
  orderId: string;
}

export const paymentService = {
  /**
   * Crea la orden en PENDING_PAYMENT y obtiene la sessionKey de Niubiz.
   * El backend calcula el monto; el frontend NO debe enviar `amount`.
   */
  createNiubizSession: (
    payload: CreateNiubizSessionPayload,
  ): Promise<NiubizSessionResponse> =>
    api.post<NiubizSessionResponse>('/payments/niubiz/session', payload),

  /**
   * Autoriza el cargo con el transactionToken generado por el widget JS de Niubiz.
   * El backend busca el monto desde la BD usando orderId.
   */
  authorizeNiubizPayment: (params: {
    orderId: string;
    transactionToken: string;
  }): Promise<NiubizAuthorizeResponse> =>
    api.post<NiubizAuthorizeResponse>('/payments/niubiz/authorize', params),

  /**
   * Crea la orden en PENDING_PAYMENT y genera el QR de Banco Económico.
   * El backend calcula el monto desde la BD; el frontend NO envía `amount`.
   */
  createBanecoQr: (payload: CreateBanecoQrPayload): Promise<BanecoQrResponse> =>
    api.post<BanecoQrResponse>('/payments/baneco/qr', payload),

  /** Consulta el estado del QR (para el polling de la pantalla de pago). */
  getBanecoQrStatus: (qrId: string): Promise<BanecoQrStatusResponse> =>
    api.get<BanecoQrStatusResponse>(`/payments/baneco/qr/${qrId}/status`),

  /** Anula un QR pendiente. */
  cancelBanecoQr: (qrId: string): Promise<{ ok: boolean; paid?: boolean }> =>
    api.delete<{ ok: boolean; paid?: boolean }>(`/payments/baneco/qr/${qrId}`),

  /**
   * Reconciliación bajo demanda: pide al backend que revise los pagos QR
   * pendientes del usuario contra el banco. Se llama al abrir "Mis pedidos"
   * para rescatar pagos hechos cuando la app estaba cerrada.
   */
  reconcileBaneco: (): Promise<{ confirmed: number; cancelled: number }> =>
    api.post<{ confirmed: number; cancelled: number }>('/payments/baneco/reconcile', {}),
};
