import { Order, OrderStatus } from '@app/database/entities';
import { EXCHANGES, QUEUES, ROUTING_KEYS } from '@app/messaging';
import {
  PaymentCancelledEvent,
  PaymentCompletedEvent,
  PaymentFailedEvent,
  PaymentRefundedEvent,
} from '@app/models';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getOrderQueueConfig } from '../config/queue.config';

@Injectable()
export class OrderEventHandler {
  private readonly logger = new Logger(OrderEventHandler.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  @RabbitSubscribe({
    exchange: EXCHANGES.PAYMENT_EVENTS,
    routingKey: ROUTING_KEYS.PAYMENT_COMPLETED,
    queue: QUEUES.ORDER_PAYMENT_COMPLETED,
    queueOptions: getOrderQueueConfig(QUEUES.ORDER_PAYMENT_COMPLETED),
  })
  async handlePaymentCompleted(event: PaymentCompletedEvent): Promise<void> {
    this.logger.log(`Processing payment completed event for order ${event.orderId}`);

    try {
      const order = await this.orderRepository.findOne({
        where: { id: event.orderId },
      });

      if (!order) {
        this.logger.error(`Order ${event.orderId} not found for payment completion`);
        return;
      }

      // Update order status to indicate payment was completed
      if (order.status === OrderStatus.PENDING) {
        await this.orderRepository.update(order.id, {
          status: OrderStatus.PROCESSING,
          processedAt: new Date(),
          paymentIntentId: event.transactionId,
        });

        this.logger.log(`Order ${event.orderId} status updated to PROCESSING after successful payment`);
      } else {
        this.logger.warn(`Order ${event.orderId} is in ${order.status} status, cannot process payment completion`);
      }
    } catch (error) {
      this.logger.error(`Failed to handle payment completion for order ${event.orderId}:`, error);
    }
  }

  @RabbitSubscribe({
    exchange: EXCHANGES.PAYMENT_EVENTS,
    routingKey: ROUTING_KEYS.PAYMENT_FAILED,
    queue: QUEUES.ORDER_PAYMENT_FAILED,
    queueOptions: getOrderQueueConfig(QUEUES.ORDER_PAYMENT_FAILED),
  })
  async handlePaymentFailed(event: PaymentFailedEvent): Promise<void> {
    this.logger.log(`Processing payment failed event for order ${event.orderId}`);

    try {
      const order = await this.orderRepository.findOne({
        where: { id: event.orderId },
      });

      if (!order) {
        this.logger.error(`Order ${event.orderId} not found for payment failure`);
        return;
      }

      // For payment failures, we might want to keep the order in pending state
      // and allow retry, or cancel it based on business logic
      if (order.status === OrderStatus.PENDING) {
        // Option 1: Keep in pending for retry
        await this.orderRepository.update(order.id, {
          // Add metadata about payment failure
          notes: `Payment failed: ${event.errorMessage} (Code: ${event.errorCode})`,
        });

        this.logger.log(`Order ${event.orderId} marked with payment failure details`);

        // Option 2: Cancel order after payment failure (uncomment if needed)
        // await this.orderRepository.update(order.id, {
        //   status: OrderStatus.CANCELLED,
        //   cancelledAt: new Date(),
        //   notes: `Order cancelled due to payment failure: ${event.errorMessage}`
        // });
      }
    } catch (error) {
      this.logger.error(`Failed to handle payment failure for order ${event.orderId}:`, error);
    }
  }

  @RabbitSubscribe({
    exchange: EXCHANGES.PAYMENT_EVENTS,
    routingKey: ROUTING_KEYS.PAYMENT_CANCELLED,
    queue: QUEUES.ORDER_PAYMENT_CANCELLED,
    queueOptions: getOrderQueueConfig(QUEUES.ORDER_PAYMENT_CANCELLED),
  })
  async handlePaymentCancelled(event: PaymentCancelledEvent): Promise<void> {
    this.logger.log(`Processing payment cancelled event for order ${event.orderId}`);

    try {
      const order = await this.orderRepository.findOne({
        where: { id: event.orderId },
      });

      if (!order) {
        this.logger.error(`Order ${event.orderId} not found for payment cancellation`);
        return;
      }

      // If payment was cancelled, we might want to cancel the order too
      if ([OrderStatus.PENDING, OrderStatus.PROCESSING].includes(order.status)) {
        await this.orderRepository.update(order.id, {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          notes: `Order cancelled due to payment cancellation: ${event.reason || 'No reason provided'}`,
        });

        this.logger.log(`Order ${event.orderId} cancelled due to payment cancellation`);
      }
    } catch (error) {
      this.logger.error(`Failed to handle payment cancellation for order ${event.orderId}:`, error);
    }
  }

  @RabbitSubscribe({
    exchange: EXCHANGES.PAYMENT_EVENTS,
    routingKey: ROUTING_KEYS.PAYMENT_REFUNDED,
    queue: QUEUES.ORDER_PAYMENT_REFUNDED,
    queueOptions: getOrderQueueConfig(QUEUES.ORDER_PAYMENT_REFUNDED),
  })
  async handlePaymentRefunded(event: PaymentRefundedEvent): Promise<void> {
    this.logger.log(`Processing payment refunded event for order ${event.orderId}`);

    try {
      const order = await this.orderRepository.findOne({
        where: { id: event.orderId },
      });

      if (!order) {
        this.logger.error(`Order ${event.orderId} not found for payment refund`);
        return;
      }

      // For refunds, update order status to refunded
      if ([OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED].includes(order.status)) {
        await this.orderRepository.update(order.id, {
          status: OrderStatus.REFUNDED,
          notes: `Order refunded: ${event.reason || 'Customer requested refund'}. Refund amount: ${event.refundAmount} ${event.currency}`,
        });

        this.logger.log(`Order ${event.orderId} status updated to REFUNDED`);
      }
    } catch (error) {
      this.logger.error(`Failed to handle payment refund for order ${event.orderId}:`, error);
    }
  }
}
