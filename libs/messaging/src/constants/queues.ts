export const QUEUES = {
  // Order Service Queues (subscribes to payment events)
  ORDER_PAYMENT_COMPLETED: 'order.payment.completed',
  ORDER_PAYMENT_FAILED: 'order.payment.failed',
  ORDER_PAYMENT_REFUNDED: 'order.payment.refunded',
  ORDER_PAYMENT_CANCELLED: 'order.payment.cancelled',

  // Payment Service Queues (subscribes to order events)
  PAYMENT_ORDER_CREATED: 'payment.order.created',
  PAYMENT_ORDER_CANCELLED: 'payment.order.cancelled',

  // User Service Queues (if needed)
  USER_ORDER_CREATED: 'user.order.created',
  USER_PAYMENT_COMPLETED: 'user.payment.completed',
} as const;

export type QueueName = typeof QUEUES[keyof typeof QUEUES];
