import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsObject, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export enum PaymentMethodDto {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  PAYPAL = 'paypal',
  APPLE_PAY = 'apple_pay',
  GOOGLE_PAY = 'google_pay',
  BANK_TRANSFER = 'bank_transfer',
}

export class CreatePaymentDto {
  @ApiProperty({
    description: 'Order ID for the payment',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  orderId: string;

  @ApiProperty({
    description: 'User ID making the payment',
    example: 1,
  })
  @IsNumber()
  userId: number;

  @ApiProperty({
    description: 'Payment amount',
    example: 99.99,
    minimum: 0.01,
  })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({
    description: 'Currency code',
    example: 'USD',
    default: 'USD',
  })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({
    description: 'Payment method',
    enum: PaymentMethodDto,
    example: PaymentMethodDto.CREDIT_CARD,
  })
  @IsEnum(PaymentMethodDto)
  paymentMethod: PaymentMethodDto;
}

export class ProcessPaymentDto {
  @ApiProperty({
    description: 'Additional metadata for payment processing',
    example: {
      customerIp: '192.168.1.1',
      userAgent: 'Mozilla/5.0...',
      riskScore: 0.2
    },
    required: false,
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class RefundPaymentDto {
  @ApiProperty({
    description: 'Refund amount (if not provided, full amount will be refunded)',
    example: 49.99,
    minimum: 0.01,
    required: false,
  })
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amount?: number;

  @ApiProperty({
    description: 'Reason for the refund',
    example: 'Customer requested refund due to defective product',
  })
  @IsString()
  reason: string;
}

export class CancelPaymentDto {
  @ApiProperty({
    description: 'Reason for cancellation',
    example: 'Customer cancelled order',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}
