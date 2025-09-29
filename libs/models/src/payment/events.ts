export interface PaymentCreatedEvent {
  paymentId: string;
  orderId: string;
  userId: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  timestamp: Date;
}

export interface PaymentCompletedEvent {
  paymentId: string;
  orderId: string;
  userId: number;
  amount: number;
  currency: string;
  transactionId: string;
  paymentMethod: string;
  timestamp: Date;
}

export interface PaymentFailedEvent {
  paymentId: string;
  orderId: string;
  userId: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  errorCode: string;
  errorMessage: string;
  timestamp: Date;
}

export interface PaymentCancelledEvent {
  paymentId: string;
  orderId: string;
  userId: number;
  amount: number;
  currency: string;
  reason?: string;
  timestamp: Date;
}

export interface PaymentRefundedEvent {
  paymentId: string;
  orderId: string;
  userId: number;
  refundAmount: number;
  currency: string;
  refundId: string;
  reason?: string;
  timestamp: Date;
}
