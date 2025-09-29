import { EXCHANGES, QUEUES, ROUTING_KEYS } from '@app/messaging';
import { OrderCancelledEvent, OrderCreatedEvent } from '@app/models';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { getPaymentQueueConfig } from '../config/queue.config';
import { PaymentMethodDto } from '../dto';
import { PaymentService } from '../services/payment.service';

@Injectable()
export class PaymentEventHandler {
  private readonly logger = new Logger(PaymentEventHandler.name);

  constructor(private readonly paymentService: PaymentService) {}

  @RabbitSubscribe({
    exchange: EXCHANGES.ORDER_EVENTS,
    routingKey: ROUTING_KEYS.ORDER_CREATED,
    queue: QUEUES.PAYMENT_ORDER_CREATED,
    queueOptions: getPaymentQueueConfig(QUEUES.PAYMENT_ORDER_CREATED),
  })
  async handleOrderCreated(orderEvent: OrderCreatedEvent): Promise<void> {
    this.logger.log(`Processing order created event for order ${orderEvent.orderId}`);

    try {
      // Automatically create a payment for the new order
      const payment = await this.paymentService.createPayment({
        orderId: orderEvent.orderId,
        userId: orderEvent.userId,
        amount: orderEvent.totalAmount,
        currency: orderEvent.currency || 'USD',
        paymentMethod: this.mapPaymentMethod(orderEvent.paymentMethod),
      });

      this.logger.log(`Payment ${payment.id} created for order ${orderEvent.orderId}`);

      // For demo purposes, automatically process small payments
      if (orderEvent.totalAmount <= 50) {
        this.logger.log(`Auto-processing small payment ${payment.id}`);
        setTimeout(async () => {
          try {
            await this.paymentService.processPayment(payment.id, {
              metadata: {
                autoProcessed: true,
                processingReason: 'Small amount auto-processing',
              },
            });
            this.logger.log(`Payment ${payment.id} auto-processed successfully`);
          } catch (error) {
            this.logger.error(`Failed to auto-process payment ${payment.id}:`, error);
          }
        }, 2000); // 2-second delay to simulate processing
      }
    } catch (error) {
      this.logger.error(`Failed to create payment for order ${orderEvent.orderId}:`, error);
      // In a real system, you might want to retry or send to a dead letter queue
    }
  }

  @RabbitSubscribe({
    exchange: EXCHANGES.ORDER_EVENTS,
    routingKey: ROUTING_KEYS.ORDER_CANCELLED,
    queue: QUEUES.PAYMENT_ORDER_CANCELLED,
    queueOptions: getPaymentQueueConfig(QUEUES.PAYMENT_ORDER_CANCELLED),
  })
  async handleOrderCancelled(orderEvent: OrderCancelledEvent): Promise<void> {
    this.logger.log(`Processing order cancelled event for order ${orderEvent.orderId}`);

    try {
      // Find pending payments for the cancelled order
      const payments = await this.paymentService.findPaymentsByOrderId(orderEvent.orderId);

      for (const payment of payments) {
        if (['pending', 'processing'].includes(payment.status)) {
          await this.paymentService.cancelPayment(
            payment.id,
            `Order cancelled: ${orderEvent.reason || 'No reason provided'}`,
          );
          this.logger.log(`Payment ${payment.id} cancelled due to order cancellation`);
        } else if (payment.status === 'completed') {
          // For completed payments, we might want to initiate a refund
          // This depends on business logic - for now, just log it
          this.logger.log(`Completed payment ${payment.id} found for cancelled order ${orderEvent.orderId} - manual refund may be required`);
        }
      }
    } catch (error) {
      this.logger.error(`Failed to handle order cancellation for ${orderEvent.orderId}:`, error);
    }
  }

  private mapPaymentMethod(paymentMethod?: string): PaymentMethodDto {
    if (!paymentMethod) {
      return PaymentMethodDto.CREDIT_CARD; // Default
    }

    const methodMap: Record<string, PaymentMethodDto> = {
      'credit_card': PaymentMethodDto.CREDIT_CARD,
      'debit_card': PaymentMethodDto.DEBIT_CARD,
      'paypal': PaymentMethodDto.PAYPAL,
      'apple_pay': PaymentMethodDto.APPLE_PAY,
      'google_pay': PaymentMethodDto.GOOGLE_PAY,
      'bank_transfer': PaymentMethodDto.BANK_TRANSFER,
    };

    return methodMap[paymentMethod.toLowerCase()] || PaymentMethodDto.CREDIT_CARD;
  }
}
