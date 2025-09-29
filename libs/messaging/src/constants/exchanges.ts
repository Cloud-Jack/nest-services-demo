export const EXCHANGES = {
  ORDER_EVENTS: 'order.events',
  PAYMENT_EVENTS: 'payment.events',
} as const;

export type ExchangeName = typeof EXCHANGES[keyof typeof EXCHANGES];
