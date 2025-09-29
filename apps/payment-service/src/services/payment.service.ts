import { Payment, PaymentStatus } from '@app/database/entities';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePaymentDto, ProcessPaymentDto, RefundPaymentDto } from '../dto';
import { PaymentEventPublisher } from './payment-event-publisher.service';
import { PaymentGatewayService } from './payment-gateway.service';

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly paymentGatewayService: PaymentGatewayService,
    private readonly eventPublisher: PaymentEventPublisher,
  ) {}

  async createPayment(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const { orderId, userId, amount, currency, paymentMethod } = createPaymentDto;

    // Generate unique payment intent ID
    const paymentIntentId = this.generatePaymentIntentId();

    const payment = this.paymentRepository.create({
      paymentIntentId,
      orderId,
      userId,
      amount,
      currency: currency || 'USD',
      paymentMethod: paymentMethod as any, // Cast for now, will fix DTO mapping
      status: PaymentStatus.PENDING,
    });

    const savedPayment = await this.paymentRepository.save(payment);

    // Publish payment created event
    await this.eventPublisher.publishPaymentCreated({
      paymentId: savedPayment.id,
      orderId: savedPayment.orderId,
      userId: savedPayment.userId,
      amount: savedPayment.amount,
      currency: savedPayment.currency,
      paymentMethod: savedPayment.paymentMethod,
      timestamp: savedPayment.createdAt,
    });

    return savedPayment;
  }

  async processPayment(paymentId: string, processPaymentDto: ProcessPaymentDto): Promise<Payment> {
    const payment = await this.findPaymentById(paymentId);

    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(`Payment ${paymentId} is not in pending status`);
    }

    // Update payment to processing
    payment.status = PaymentStatus.PROCESSING;
    payment.processedAt = new Date();
    await this.paymentRepository.save(payment);

    try {
      // Process payment through gateway
      const gatewayResponse = await this.paymentGatewayService.processPayment({
        paymentIntentId: payment.paymentIntentId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        metadata: processPaymentDto.metadata,
      });

      // Update payment with gateway response
      payment.transactionId = gatewayResponse.transactionId;
      payment.gatewayPaymentId = gatewayResponse.gatewayPaymentId;
      payment.gatewayResponse = JSON.stringify(gatewayResponse);
      payment.metadata = { ...payment.metadata, ...processPaymentDto.metadata };

      if (gatewayResponse.success) {
        payment.markAsCompleted(
          gatewayResponse.transactionId || 'unknown',
          gatewayResponse.gatewayPaymentId
        );

        // Publish payment completed event
        await this.eventPublisher.publishPaymentCompleted({
          paymentId: payment.id,
          orderId: payment.orderId,
          userId: payment.userId,
          amount: payment.amount,
          currency: payment.currency,
          transactionId: payment.transactionId || 'unknown',
          paymentMethod: payment.paymentMethod,
          timestamp: payment.completedAt || new Date(),
        });
      } else {
        payment.markAsFailed(
          gatewayResponse.errorCode || 'UNKNOWN_ERROR',
          gatewayResponse.errorMessage || 'Payment failed'
        );

        // Publish payment failed event
        await this.eventPublisher.publishPaymentFailed({
          paymentId: payment.id,
          orderId: payment.orderId,
          userId: payment.userId,
          amount: payment.amount,
          currency: payment.currency,
          paymentMethod: payment.paymentMethod,
          errorCode: payment.errorCode || 'UNKNOWN_ERROR',
          errorMessage: payment.errorMessage || 'Payment failed',
          timestamp: payment.failedAt || new Date(),
        });
      }

      return await this.paymentRepository.save(payment);
    } catch (error) {
      // Handle processing error
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      payment.markAsFailed('GATEWAY_ERROR', errorMessage);
      await this.paymentRepository.save(payment);

      // Publish payment failed event
      await this.eventPublisher.publishPaymentFailed({
        paymentId: payment.id,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        errorCode: payment.errorCode || 'GATEWAY_ERROR',
        errorMessage: payment.errorMessage || 'Unknown error',
        timestamp: payment.failedAt || new Date(),
      });

      throw error;
    }
  }

  async refundPayment(paymentId: string, refundDto: RefundPaymentDto): Promise<Payment> {
    const payment = await this.findPaymentById(paymentId);

    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException(`Payment ${paymentId} is not completed and cannot be refunded`);
    }

    const refundAmount = refundDto.amount || payment.amount;
    const maxRefundable = payment.amount - payment.refundedAmount;

    if (refundAmount > maxRefundable) {
      throw new BadRequestException(`Refund amount ${refundAmount} exceeds refundable amount ${maxRefundable}`);
    }

    try {
      // Process refund through gateway
      const gatewayResponse = await this.paymentGatewayService.refundPayment({
        transactionId: payment.transactionId || '',
        gatewayPaymentId: payment.gatewayPaymentId || '',
        amount: refundAmount,
        reason: refundDto.reason,
      });

      if (gatewayResponse.success) {
        payment.addRefund(refundAmount);

        // Publish payment refunded event
        await this.eventPublisher.publishPaymentRefunded({
          paymentId: payment.id,
          orderId: payment.orderId,
          userId: payment.userId,
          refundAmount,
          currency: payment.currency,
          refundId: gatewayResponse.refundId || 'unknown',
          reason: refundDto.reason,
          timestamp: new Date(),
        });
      }

      return await this.paymentRepository.save(payment);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      throw new BadRequestException(`Failed to process refund: ${errorMessage}`);
    }
  }

  async findPaymentById(paymentId: string): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId },
      relations: ['user'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID ${paymentId} not found`);
    }

    return payment;
  }

  async findPaymentsByOrderId(orderId: string): Promise<Payment[]> {
    return this.paymentRepository.find({
      where: { orderId },
      order: { createdAt: 'DESC' },
    });
  }

  async findPaymentsByUserId(userId: number): Promise<Payment[]> {
    return this.paymentRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50, // Limit to recent 50 payments
    });
  }

  async cancelPayment(paymentId: string, reason?: string): Promise<Payment> {
    const payment = await this.findPaymentById(paymentId);

    if (![PaymentStatus.PENDING, PaymentStatus.PROCESSING].includes(payment.status)) {
      throw new BadRequestException(`Payment ${paymentId} cannot be cancelled in its current status`);
    }

    payment.status = PaymentStatus.CANCELLED;
    payment.cancelledAt = new Date();
    payment.metadata = { ...payment.metadata, cancellationReason: reason };

    const savedPayment = await this.paymentRepository.save(payment);

    // Publish payment cancelled event
    await this.eventPublisher.publishPaymentCancelled({
      paymentId: savedPayment.id,
      orderId: savedPayment.orderId,
      userId: savedPayment.userId,
      amount: savedPayment.amount,
      currency: savedPayment.currency,
      reason,
      timestamp: savedPayment.cancelledAt || new Date(),
    });

    return savedPayment;
  }

  private generatePaymentIntentId(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8);
    return `pi_${timestamp}_${random}`;
  }
}
