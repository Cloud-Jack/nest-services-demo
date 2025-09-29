import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order, OrderStatus, User } from '@app/database';
import {
  CreateOrderDto,
  OrderListResponseDto,
  OrderResponseDto,
  QueryOrdersDto,
  UpdateOrderDto,
} from './dto';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  /**
   * Create a new order
   */
  async create(createOrderDto: CreateOrderDto, userId: number): Promise<OrderResponseDto> {
    // Generate unique order number
    const orderNumber = await this.generateOrderNumber();

    // Create order entity
    const order = this.orderRepository.create({
      orderNumber,
      userId,
      status: OrderStatus.PENDING,
      items: createOrderDto.items,
      shippingAddress: createOrderDto.shippingAddress,
      billingAddress: createOrderDto.billingAddress,
      paymentMethod: createOrderDto.paymentMethod,
      notes: createOrderDto.notes,
      currency: createOrderDto.currency || 'USD',
      discountAmount: 0,
      taxAmount: 0,
      shippingAmount: 0,
    });

    // Calculate totals
    order.calculateTotals();

    // Save order
    const savedOrder = await this.orderRepository.save(order);

    return this.toOrderResponseDto(savedOrder);
  }

  /**
   * Find all orders with pagination and filtering
   */
  async findAll(queryDto: QueryOrdersDto, currentUser: User): Promise<OrderListResponseDto> {
    const { page = 1, limit = 20, status, orderNumber, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;

    const queryBuilder = this.orderRepository.createQueryBuilder('order');

    // Only admins can see all orders, regular users see only their own
    if (currentUser.role !== 'admin') {
      queryBuilder.where('order.userId = :userId', { userId: currentUser.id });
    }

    // Apply filters
    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    if (orderNumber) {
      queryBuilder.andWhere('order.orderNumber ILIKE :orderNumber', {
        orderNumber: `%${orderNumber}%`
      });
    }

    // Apply sorting
    queryBuilder.orderBy(`order.${sortBy}`, sortOrder);

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // Execute query
    const [orders, total] = await queryBuilder.getManyAndCount();

    return {
      orders: orders.map(order => this.toOrderResponseDto(order)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find order by ID
   */
  async findOne(id: string, currentUser: User): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    // Users can only view their own orders unless they are admin
    if (currentUser.role !== 'admin' && order.userId !== currentUser.id) {
      throw new ForbiddenException('You can only view your own orders');
    }

    return this.toOrderResponseDto(order);
  }

  /**
   * Find orders by user ID
   */
  async findByUserId(userId: number, queryDto: QueryOrdersDto): Promise<OrderListResponseDto> {
    const { page = 1, limit = 20, status, sortBy = 'createdAt', sortOrder = 'DESC' } = queryDto;

    const queryBuilder = this.orderRepository.createQueryBuilder('order')
      .where('order.userId = :userId', { userId });

    // Apply status filter
    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    // Apply sorting
    queryBuilder.orderBy(`order.${sortBy}`, sortOrder);

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    const [orders, total] = await queryBuilder.getManyAndCount();

    return {
      orders: orders.map(order => this.toOrderResponseDto(order)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Update order
   */
  async update(id: string, updateOrderDto: UpdateOrderDto, currentUser: User): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    // Users can only update their own orders unless they are admin
    if (currentUser.role !== 'admin' && order.userId !== currentUser.id) {
      throw new ForbiddenException('You can only update your own orders');
    }

    // Validate status transitions
    if (updateOrderDto.status && !this.isValidStatusTransition(order.status, updateOrderDto.status)) {
      throw new BadRequestException(
        `Invalid status transition from ${order.status} to ${updateOrderDto.status}`
      );
    }

    // Apply updates
    Object.assign(order, updateOrderDto);

    // Update timestamps based on status
    if (updateOrderDto.status) {
      switch (updateOrderDto.status) {
        case OrderStatus.PROCESSING:
          order.markAsProcessed();
          break;
        case OrderStatus.SHIPPED:
          order.markAsShipped();
          break;
        case OrderStatus.DELIVERED:
          order.markAsDelivered();
          break;
        case OrderStatus.CANCELLED:
          order.cancel();
          break;
      }
    }

    const updatedOrder = await this.orderRepository.save(order);
    return this.toOrderResponseDto(updatedOrder);
  }

  /**
   * Cancel order
   */
  async cancel(id: string, currentUser: User): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    // Users can only cancel their own orders unless they are admin
    if (currentUser.role !== 'admin' && order.userId !== currentUser.id) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (!order.isCancellable) {
      throw new BadRequestException('Order cannot be cancelled in its current state');
    }

    order.cancel();
    const cancelledOrder = await this.orderRepository.save(order);

    return this.toOrderResponseDto(cancelledOrder);
  }

  /**
   * Get order statistics
   */
  async getOrderStats(userId?: number): Promise<{
    totalOrders: number;
    pendingOrders: number;
    processingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
  }> {
    const queryBuilder = this.orderRepository.createQueryBuilder('order');

    if (userId) {
      queryBuilder.where('order.userId = :userId', { userId });
    }

    const [orders] = await Promise.all([
      queryBuilder.getMany(),
    ]);

    const stats = {
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === OrderStatus.PENDING).length,
      processingOrders: orders.filter(o => o.status === OrderStatus.PROCESSING).length,
      deliveredOrders: orders.filter(o => o.status === OrderStatus.DELIVERED).length,
      cancelledOrders: orders.filter(o => o.status === OrderStatus.CANCELLED).length,
      totalRevenue: orders
        .filter(o => o.status !== OrderStatus.CANCELLED)
        .reduce((sum, o) => sum + o.finalAmount, 0),
    };

    return stats;
  }

  /**
   * Generate unique order number
   */
  private async generateOrderNumber(): Promise<string> {
    const prefix = 'ORD';
    const year = new Date().getFullYear();

    // Get count of orders this year to generate sequential number
    const count = await this.orderRepository
      .createQueryBuilder('order')
      .where('EXTRACT(YEAR FROM order.createdAt) = :year', { year })
      .getCount();

    const sequentialNumber = (count + 1).toString().padStart(6, '0');
    return `${prefix}-${year}-${sequentialNumber}`;
  }

  /**
   * Validate status transitions
   */
  private isValidStatusTransition(currentStatus: OrderStatus, newStatus: OrderStatus): boolean {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [OrderStatus.REFUNDED],
      [OrderStatus.CANCELLED]: [], // No transitions from cancelled
      [OrderStatus.REFUNDED]: [], // No transitions from refunded
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  /**
   * Convert order entity to response DTO
   */
  private toOrderResponseDto(order: Order): OrderResponseDto {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      status: order.status,
      totalAmount: order.totalAmount,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      shippingAmount: order.shippingAmount,
      finalAmount: order.finalAmount,
      currency: order.currency,
      items: order.items,
      shippingAddress: order.shippingAddress,
      billingAddress: order.billingAddress,
      paymentMethod: order.paymentMethod,
      paymentIntentId: order.paymentIntentId,
      isPaid: order.isPaid,
      notes: order.notes,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      processedAt: order.processedAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      cancelledAt: order.cancelledAt,
    };
  }
}
