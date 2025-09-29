import { UserRole } from '@app/common';
import { User } from '@app/database';
import { CurrentUser } from '@app/models/auth/decorators/current-user.decorator';
import { Roles } from '@app/models/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@app/models/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@app/models/auth/guards/roles.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CancelPaymentDto,
  CreatePaymentDto,
  ProcessPaymentDto,
  RefundPaymentDto,
} from '../dto';
import { PaymentService } from '../services/payment.service';

@ApiTags('payments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new payment' })
  @ApiResponse({
    status: 201,
    description: 'Payment created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid payment data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  async createPayment(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentUser() user: User,
  ) {
    // Ensure user can only create payments for themselves (unless admin)
    if (user.role !== UserRole.ADMIN && createPaymentDto.userId !== user.id) {
      throw new BadRequestException(
        'You can only create payments for yourself',
      );
    }
    return this.paymentService.createPayment(createPaymentDto);
  }

  @Post(':id/process')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Process a payment' })
  @ApiParam({
    name: 'id',
    description: 'Payment ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment processed successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Payment cannot be processed',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  @ApiResponse({
    status: 404,
    description: 'Payment not found',
  })
  async processPayment(
    @Param('id') paymentId: string,
    @Body() processPaymentDto: ProcessPaymentDto,
    @CurrentUser() user: User,
  ) {
    // Check if user owns the payment or is admin
    const payment = await this.paymentService.findPaymentById(paymentId);
    if (user.role !== UserRole.ADMIN && payment.userId !== user.id) {
      throw new BadRequestException('You can only process your own payments');
    }
    return this.paymentService.processPayment(paymentId, processPaymentDto);
  }

  @Post(':id/refund')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN) // Only admins can refund payments
  @ApiOperation({ summary: 'Refund a payment' })
  @ApiParam({
    name: 'id',
    description: 'Payment ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment refunded successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Payment cannot be refunded',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin privileges required',
  })
  @ApiResponse({
    status: 404,
    description: 'Payment not found',
  })
  async refundPayment(
    @Param('id') paymentId: string,
    @Body() refundPaymentDto: RefundPaymentDto,
  ) {
    return this.paymentService.refundPayment(paymentId, refundPaymentDto);
  }

  @Put(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Cancel a payment' })
  @ApiParam({
    name: 'id',
    description: 'Payment ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment cancelled successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Payment cannot be cancelled',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  @ApiResponse({
    status: 404,
    description: 'Payment not found',
  })
  async cancelPayment(
    @Param('id') paymentId: string,
    @Body() cancelPaymentDto: CancelPaymentDto,
    @CurrentUser() user: User,
  ) {
    // Check if user owns the payment or is admin
    const payment = await this.paymentService.findPaymentById(paymentId);
    if (user.role !== UserRole.ADMIN && payment.userId !== user.id) {
      throw new BadRequestException('You can only cancel your own payments');
    }
    return this.paymentService.cancelPayment(
      paymentId,
      cancelPaymentDto.reason,
    );
  }

  @Get(':id')
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payment by ID' })
  @ApiParam({
    name: 'id',
    description: 'Payment ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment details retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  @ApiResponse({
    status: 404,
    description: 'Payment not found',
  })
  async getPayment(@Param('id') paymentId: string, @CurrentUser() user: User) {
    const payment = await this.paymentService.findPaymentById(paymentId);
    // Check if user owns the payment or is admin
    if (user.role !== UserRole.ADMIN && payment.userId !== user.id) {
      throw new BadRequestException('You can only access your own payments');
    }
    return payment;
  }

  @Get('order/:orderId')
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payments by order ID' })
  @ApiParam({
    name: 'orderId',
    description: 'Order ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Payments for order retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  async getPaymentsByOrderId(
    @Param('orderId') orderId: string,
    @CurrentUser() user: User,
  ) {
    const payments = await this.paymentService.findPaymentsByOrderId(orderId);
    // Filter payments for non-admin users (only show their own payments)
    if (user.role !== UserRole.ADMIN) {
      return payments.filter(payment => payment.userId === user.id);
    }
    return payments;
  }

  @Get('user/:userId')
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payments by user ID' })
  @ApiParam({
    name: 'userId',
    description: 'User ID',
    example: '1',
  })
  @ApiResponse({
    status: 200,
    description: 'User payments retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient privileges',
  })
  async getPaymentsByUserId(
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    const targetUserId = parseInt(userId, 10);
    // Users can only access their own payments, admins can access any user's payments
    if (user.role !== UserRole.ADMIN && user.id !== targetUserId) {
      throw new BadRequestException('You can only access your own payments');
    }
    return this.paymentService.findPaymentsByUserId(targetUserId);
  }
}
