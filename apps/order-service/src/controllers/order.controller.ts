import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { User } from '@app/database';
import { CurrentUser, JwtAuthGuard } from '@app/models/auth';
import {
  CreateOrderDto,
  CreateOrderResponseDto,
  OrderListResponseDto,
  OrderResponseDto,
  OrderService,
  QueryOrdersDto,
  UpdateOrderDto,
} from '@app/models/order';
import { OrderCancelledEvent, OrderCreatedEvent } from '@app/models/order/events';
import { OrderEventPublisher } from '../services/order-event-publisher.service';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderEventPublisher: OrderEventPublisher,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new order',
    description: 'Creates a new order for the authenticated user',
  })
  @ApiCreatedResponse({
    description: 'Order has been successfully created',
    type: CreateOrderResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async create(
    @Body(ValidationPipe) createOrderDto: CreateOrderDto,
    @CurrentUser() currentUser: User,
  ): Promise<CreateOrderResponseDto> {
    const order = await this.orderService.create(createOrderDto, currentUser.id);

    // Publish order created event for payment processing
    const orderCreatedEvent: OrderCreatedEvent = {
      orderId: order.id,
      userId: order.userId,
      orderNumber: order.orderNumber,
      totalAmount: order.finalAmount,
      currency: order.currency,
      paymentMethod: order.paymentMethod,
      items: order.items || [],
      timestamp: new Date(),
    };

    // Publish the event (don't await to avoid blocking the response)
    this.orderEventPublisher.publishOrderCreated(orderCreatedEvent).catch((error: any) => {
      console.error('Failed to publish order created event:', error);
    });

    return {
      message: 'Order created successfully',
      order,
    };
  }

  @Get()
  @ApiOperation({
    summary: 'Get all orders',
    description: 'Retrieves a paginated list of orders. Admins see all orders, users see only their own.',
  })
  @ApiOkResponse({
    description: 'Orders retrieved successfully',
    type: OrderListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async findAll(
    @Query(ValidationPipe) queryDto: QueryOrdersDto,
    @CurrentUser() currentUser: User,
  ): Promise<OrderListResponseDto> {
    return this.orderService.findAll(queryDto, currentUser);
  }

  @Get('my-orders')
  @ApiOperation({
    summary: 'Get current user orders',
    description: 'Retrieves a paginated list of orders for the authenticated user',
  })
  @ApiOkResponse({
    description: 'User orders retrieved successfully',
    type: OrderListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async getMyOrders(
    @Query(ValidationPipe) queryDto: QueryOrdersDto,
    @CurrentUser() currentUser: User,
  ): Promise<OrderListResponseDto> {
    return this.orderService.findByUserId(currentUser.id, queryDto);
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get order statistics',
    description: 'Get order statistics. Admins see global stats, users see their own stats.',
  })
  @ApiOkResponse({
    description: 'Order statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalOrders: { type: 'number', example: 150 },
        pendingOrders: { type: 'number', example: 25 },
        processingOrders: { type: 'number', example: 10 },
        deliveredOrders: { type: 'number', example: 100 },
        cancelledOrders: { type: 'number', example: 15 },
        totalRevenue: { type: 'number', example: 25000.50 },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async getStats(@CurrentUser() currentUser: User): Promise<any> {
    const userId = currentUser.role === 'admin' ? undefined : currentUser.id;
    return this.orderService.getOrderStats(userId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get order by ID',
    description: 'Retrieves detailed information for a specific order',
  })
  @ApiParam({
    name: 'id',
    description: 'Order ID',
    type: 'string',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Order found successfully',
    type: OrderResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ): Promise<OrderResponseDto> {
    return this.orderService.findOne(id, currentUser);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update order',
    description: 'Updates order information. Users can only update their own orders unless they have admin privileges.',
  })
  @ApiParam({
    name: 'id',
    description: 'Order ID',
    type: 'string',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Order updated successfully',
    type: OrderResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async update(
    @Param('id') id: string,
    @Body(ValidationPipe) updateOrderDto: UpdateOrderDto,
    @CurrentUser() currentUser: User,
  ): Promise<OrderResponseDto> {
    return this.orderService.update(id, updateOrderDto, currentUser);
  }

  @Delete(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel order',
    description: 'Cancels an order. Users can only cancel their own orders unless they have admin privileges.',
  })
  @ApiParam({
    name: 'id',
    description: 'Order ID',
    type: 'string',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Order cancelled successfully',
    type: OrderResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async cancel(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ): Promise<OrderResponseDto> {
    const cancelledOrder = await this.orderService.cancel(id, currentUser);

    // Publish order cancelled event for payment refund processing
    const orderCancelledEvent: OrderCancelledEvent = {
      orderId: cancelledOrder.id,
      userId: cancelledOrder.userId,
      orderNumber: cancelledOrder.orderNumber,
      reason: 'User cancelled order',
      timestamp: new Date(),
    };

    // Publish the event (don't await to avoid blocking the response)
    this.orderEventPublisher.publishOrderCancelled(orderCancelledEvent).catch((error: any) => {
      console.error('Failed to publish order cancelled event:', error);
    });

    return cancelledOrder;
  }
}
