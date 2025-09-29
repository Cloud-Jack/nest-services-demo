import { OrderStatus } from '@app/database';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OrderItemResponseDto {
  @ApiProperty({
    description: 'Product name',
    example: 'iPhone 14 Pro',
  })
  name: string;

  @ApiProperty({
    description: 'Quantity of the item',
    example: 2,
  })
  quantity: number;

  @ApiProperty({
    description: 'Price per unit',
    example: 999.99,
  })
  price: number;

  @ApiPropertyOptional({
    description: 'Stock Keeping Unit (SKU)',
    example: 'IPH-14-PRO-256',
  })
  sku?: string;
}

export class AddressResponseDto {
  @ApiProperty({
    description: 'Street address',
    example: '123 Main St',
  })
  street: string;

  @ApiProperty({
    description: 'City',
    example: 'New York',
  })
  city: string;

  @ApiProperty({
    description: 'State or province',
    example: 'NY',
  })
  state: string;

  @ApiProperty({
    description: 'ZIP or postal code',
    example: '10001',
  })
  zipCode: string;

  @ApiProperty({
    description: 'Country',
    example: 'USA',
  })
  country: string;
}

export class OrderResponseDto {
  @ApiProperty({
    description: 'Order ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Unique order number',
    example: 'ORD-2023-001',
  })
  orderNumber: string;

  @ApiProperty({
    description: 'User ID who placed the order',
    example: 123,
  })
  userId: number;

  @ApiProperty({
    description: 'Order status',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ApiProperty({
    description: 'Total amount before taxes and shipping',
    example: 1999.98,
  })
  totalAmount: number;

  @ApiProperty({
    description: 'Discount amount',
    example: 100.00,
  })
  discountAmount: number;

  @ApiProperty({
    description: 'Tax amount',
    example: 159.99,
  })
  taxAmount: number;

  @ApiProperty({
    description: 'Shipping amount',
    example: 15.99,
  })
  shippingAmount: number;

  @ApiProperty({
    description: 'Final amount to be paid',
    example: 2074.96,
  })
  finalAmount: number;

  @ApiProperty({
    description: 'Currency code',
    example: 'USD',
  })
  currency: string;

  @ApiPropertyOptional({
    description: 'Order items',
    type: [OrderItemResponseDto],
  })
  items?: OrderItemResponseDto[];

  @ApiPropertyOptional({
    description: 'Shipping address',
    type: AddressResponseDto,
  })
  shippingAddress?: AddressResponseDto;

  @ApiPropertyOptional({
    description: 'Billing address',
    type: AddressResponseDto,
  })
  billingAddress?: AddressResponseDto;

  @ApiPropertyOptional({
    description: 'Payment method',
    example: 'credit_card',
  })
  paymentMethod?: string;

  @ApiPropertyOptional({
    description: 'Payment intent ID',
    example: 'pi_1234567890abcdef',
  })
  paymentIntentId?: string;

  @ApiProperty({
    description: 'Whether the order is paid',
    example: true,
  })
  isPaid: boolean;

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Please deliver during business hours',
  })
  notes?: string;

  @ApiProperty({
    description: 'Order creation date',
    example: '2023-12-01T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Order last update date',
    example: '2023-12-01T10:00:00Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Order processing date',
    example: '2023-12-01T11:00:00Z',
  })
  processedAt?: Date;

  @ApiPropertyOptional({
    description: 'Order shipping date',
    example: '2023-12-02T09:00:00Z',
  })
  shippedAt?: Date;

  @ApiPropertyOptional({
    description: 'Order delivery date',
    example: '2023-12-03T14:00:00Z',
  })
  deliveredAt?: Date;

  @ApiPropertyOptional({
    description: 'Order cancellation date',
    example: '2023-12-01T12:00:00Z',
  })
  cancelledAt?: Date;
}

export class OrderListResponseDto {
  @ApiProperty({
    description: 'List of orders',
    type: [OrderResponseDto],
  })
  orders: OrderResponseDto[];

  @ApiProperty({
    description: 'Total number of orders',
    example: 150,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 20,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 8,
  })
  totalPages: number;
}

export class CreateOrderResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'Order created successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Created order details',
    type: OrderResponseDto,
  })
  order: OrderResponseDto;
}
