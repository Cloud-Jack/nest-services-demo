import { EXCHANGES, ROUTING_KEYS } from '@app/messaging';
import { OrderCancelledEvent, OrderCreatedEvent, OrderEventPublisherInterface } from '@app/models';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class OrderEventPublisher implements OrderEventPublisherInterface {
  private readonly logger = new Logger(OrderEventPublisher.name);

  constructor(
    private readonly amqpConnection: AmqpConnection,
  ) {}

  async publishOrderCreated(event: OrderCreatedEvent): Promise<void> {
    try {
      this.logger.log(`Publishing order.created event for order ${event.orderId}`);
      await this.amqpConnection.publish(EXCHANGES.ORDER_EVENTS, ROUTING_KEYS.ORDER_CREATED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish order.created event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }

  async publishOrderCancelled(event: OrderCancelledEvent): Promise<void> {
    try {
      this.logger.log(`Publishing order.cancelled event for order ${event.orderId}`);
      await this.amqpConnection.publish(EXCHANGES.ORDER_EVENTS, ROUTING_KEYS.ORDER_CANCELLED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish order.cancelled event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }


}
