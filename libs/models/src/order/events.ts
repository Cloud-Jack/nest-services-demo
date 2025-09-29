export interface OrderCreatedEvent {
  orderId: string;
  userId: number;
  orderNumber?: string;
  totalAmount: number;
  currency: string;
  paymentMethod?: string;
  items: Array<{
    name?: string;
    productId?: string;
    quantity: number;
    price: number;
    sku?: string;
  }>;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  timestamp: Date;
}

export interface OrderCancelledEvent {
  orderId: string;
  userId: number;
  orderNumber?: string;
  reason?: string;
  timestamp: Date;
}

export interface OrderUpdatedEvent {
  orderId: string;
  userId: number;
  status: string;
  previousStatus: string;
  timestamp: Date;
}

export interface OrderShippedEvent {
  orderId: string;
  userId: number;
  trackingNumber: string;
  carrier: string;
  estimatedDelivery?: Date;
  timestamp: Date;
}

export interface OrderDeliveredEvent {
  orderId: string;
  userId: number;
  deliveredAt: Date;
  timestamp: Date;
}
