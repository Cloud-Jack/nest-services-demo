import { Injectable, Logger } from '@nestjs/common';

export interface PaymentGatewayRequest {
  paymentIntentId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  metadata?: Record<string, any>;
}

export interface PaymentGatewayResponse {
  success: boolean;
  transactionId?: string;
  gatewayPaymentId?: string;
  errorCode?: string;
  errorMessage?: string;
  processingTime?: number;
}

export interface RefundRequest {
  transactionId: string;
  gatewayPaymentId: string;
  amount: number;
  reason?: string;
}

export interface RefundResponse {
  success: boolean;
  refundId?: string;
  errorCode?: string;
  errorMessage?: string;
}

@Injectable()
export class PaymentGatewayService {
  private readonly logger = new Logger(PaymentGatewayService.name);

  async processPayment(
    request: PaymentGatewayRequest,
  ): Promise<PaymentGatewayResponse> {
    this.logger.log(
      `Processing payment for ${request.paymentIntentId}, amount: ${request.amount} ${request.currency}`,
    );

    // Simulate processing delay
    await this.simulateProcessingDelay();

    // Mock payment processing logic
    const response = this.mockPaymentProcessing(request);

    this.logger.log(
      `Payment ${request.paymentIntentId} processed: ${response.success ? 'SUCCESS' : 'FAILED'}`,
    );

    return response;
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    this.logger.log(
      `Processing refund for transaction ${request.transactionId}, amount: ${request.amount}`,
    );

    // Simulate processing delay
    await this.simulateProcessingDelay();

    // Mock refund processing logic
    const response = this.mockRefundProcessing(request);

    this.logger.log(
      `Refund for ${request.transactionId} processed: ${response.success ? 'SUCCESS' : 'FAILED'}`,
    );

    return response;
  }

  private mockPaymentProcessing(
    request: PaymentGatewayRequest,
  ): PaymentGatewayResponse {
    const processingTime = Math.random() * 1000 + 500; // 500-1500ms

    // Simulate different payment scenarios based on amount
    if (request.amount < 0) {
      return {
        success: false,
        errorCode: 'INVALID_AMOUNT',
        errorMessage: 'Payment amount must be positive',
        processingTime,
      };
    }

    if (request.amount > 10000) {
      return {
        success: false,
        errorCode: 'AMOUNT_TOO_HIGH',
        errorMessage: 'Payment amount exceeds limit',
        processingTime,
      };
    }

    // Simulate failure for specific test amounts
    if (request.amount === 13.13) {
      return {
        success: false,
        errorCode: 'CARD_DECLINED',
        errorMessage: 'Insufficient funds',
        processingTime,
      };
    }

    if (request.amount === 14.14) {
      return {
        success: false,
        errorCode: 'EXPIRED_CARD',
        errorMessage: 'Payment method expired',
        processingTime,
      };
    }

    // Simulate network/gateway errors for specific amounts
    if (request.amount === 15.15) {
      throw new Error('Gateway timeout - please retry');
    }

    // Success case
    return {
      success: true,
      transactionId: this.generateTransactionId(),
      gatewayPaymentId: this.generateGatewayPaymentId(),
      processingTime,
    };
  }

  private mockRefundProcessing(_request: RefundRequest): RefundResponse {
    // Simulate successful refund for most cases
    if (Math.random() > 0.1) {
      // 90% success rate
      return {
        success: true,
        refundId: this.generateRefundId(),
      };
    }

    // Simulate refund failure
    return {
      success: false,
      errorCode: 'REFUND_FAILED',
      errorMessage: 'Original transaction not found or already refunded',
    };
  }

  private async simulateProcessingDelay(): Promise<void> {
    const delay = Math.random() * 2000 + 1000; // 1-3 seconds
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  private generateTransactionId(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 10);
    return `txn_${timestamp}_${random}`;
  }

  private generateGatewayPaymentId(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8);
    return `gw_${timestamp}_${random}`;
  }

  private generateRefundId(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8);
    return `ref_${timestamp}_${random}`;
  }
}
