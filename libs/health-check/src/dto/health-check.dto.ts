import { ApiProperty } from '@nestjs/swagger';

export class HealthCheckResponseDto {
  @ApiProperty({
    description: 'Health status of the service',
    example: 'ok',
    enum: ['ok', 'error', 'shutting_down'],
  })
  status: 'ok' | 'error' | 'shutting_down';

  @ApiProperty({
    description: 'Timestamp when health check was performed',
    example: '2025-09-25T10:00:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Service uptime in seconds',
    example: 12345,
  })
  uptime: number;

  @ApiProperty({
    description: 'Service name',
    example: 'order-service',
  })
  service: string;

  @ApiProperty({
    description: 'Service version',
    example: '1.0.0',
  })
  version: string;

  @ApiProperty({
    description: 'Environment the service is running in',
    example: 'production',
    required: false,
  })
  environment?: string;

  @ApiProperty({
    description: 'Memory usage information',
    example: { used: 45.5, total: 512, percentage: 8.9 },
    required: false,
  })
  memory?: {
    used: number;
    total: number;
    percentage: number;
  };

  @ApiProperty({
    description: 'Database connection status',
    example: { status: 'connected', responseTime: 25 },
    required: false,
  })
  database?: {
    status: 'connected' | 'disconnected' | 'error';
    responseTime?: number;
    error?: string;
  };

  @ApiProperty({
    description: 'Message queue connection status',
    example: { status: 'connected', queues: ['order.events'] },
    required: false,
  })
  messageQueue?: {
    status: 'connected' | 'disconnected' | 'error';
    queues?: string[];
    error?: string;
  };

  @ApiProperty({
    description: 'External service dependencies status',
    example: { paymentGateway: 'ok', userService: 'ok' },
    required: false,
  })
  dependencies?: Record<string, 'ok' | 'error' | 'unavailable'>;
}
