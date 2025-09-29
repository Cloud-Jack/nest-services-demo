import { OrderCancelledEvent, OrderCreatedEvent } from '../events';

export const ORDER_EVENT_PUBLISHER = Symbol('OrderEventPublisher');

export interface OrderEventPublisherInterface {
  publishOrderCreated(event: OrderCreatedEvent): Promise<void>;
  publishOrderCancelled(event: OrderCancelledEvent): Promise<void>;
}
