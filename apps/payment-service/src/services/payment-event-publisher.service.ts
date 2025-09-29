import { EXCHANGES, ROUTING_KEYS } from '@app/messaging';
import {
    PaymentCancelledEvent,
    PaymentCompletedEvent,
    PaymentCreatedEvent,
    PaymentFailedEvent,
    PaymentRefundedEvent
} from '@app/models';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PaymentEventPublisher {
  private readonly logger = new Logger(PaymentEventPublisher.name);

  constructor(
    private readonly amqpConnection: AmqpConnection,
  ) {}

  async publishPaymentCreated(event: PaymentCreatedEvent): Promise<void> {
    try {
      this.logger.log(`Publishing payment.created event for payment ${event.paymentId}`);
      await this.amqpConnection.publish(EXCHANGES.PAYMENT_EVENTS, ROUTING_KEYS.PAYMENT_CREATED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish payment.created event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }

  async publishPaymentCompleted(event: PaymentCompletedEvent): Promise<void> {
    try {
      this.logger.log(`Publishing payment.completed event for payment ${event.paymentId}`);
      await this.amqpConnection.publish(EXCHANGES.PAYMENT_EVENTS, ROUTING_KEYS.PAYMENT_COMPLETED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish payment.completed event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }

  async publishPaymentFailed(event: PaymentFailedEvent): Promise<void> {
    try {
      this.logger.log(`Publishing payment.failed event for payment ${event.paymentId}`);
      await this.amqpConnection.publish(EXCHANGES.PAYMENT_EVENTS, ROUTING_KEYS.PAYMENT_FAILED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish payment.failed event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }

  async publishPaymentRefunded(event: PaymentRefundedEvent): Promise<void> {
    try {
      this.logger.log(`Publishing payment.refunded event for payment ${event.paymentId}`);
      await this.amqpConnection.publish(EXCHANGES.PAYMENT_EVENTS, ROUTING_KEYS.PAYMENT_REFUNDED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish payment.refunded event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }

  async publishPaymentCancelled(event: PaymentCancelledEvent): Promise<void> {
    try {
      this.logger.log(`Publishing payment.cancelled event for payment ${event.paymentId}`);
      await this.amqpConnection.publish(EXCHANGES.PAYMENT_EVENTS, ROUTING_KEYS.PAYMENT_CANCELLED, event);
    } catch (error) {
      this.logger.error(
        `Failed to publish payment.cancelled event: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : ''
      );
      throw error;
    }
  }


}
