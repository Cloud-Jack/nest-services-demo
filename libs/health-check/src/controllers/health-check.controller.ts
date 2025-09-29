import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheckResponseDto } from '../dto/health-check.dto';
import { HealthCheckService } from '../services/health-check.service';

@Controller()
@ApiTags('Health')
export class HealthCheckController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
  ) {}

  @Get('health')
  @ApiOperation({
    summary: 'Service health check',
    description: 'Check service health status for load balancers, monitoring systems, and general health verification',
  })
  @ApiOkResponse({
    description: 'Service health status',
    type: HealthCheckResponseDto,
  })
  async health(): Promise<HealthCheckResponseDto> {
    return this.healthCheckService.getHealthCheck();
  }

  @Get('health/ready')
  @ApiOperation({
    summary: 'Readiness probe',
    description: 'Kubernetes readiness probe - checks if service is ready to accept traffic (includes database, message queue, and external dependencies)',
  })
  @ApiOkResponse({
    description: 'Service readiness status',
    type: HealthCheckResponseDto,
  })
  async ready(): Promise<HealthCheckResponseDto> {
    return this.healthCheckService.getReadinessCheck();
  }

  @Get('health/live')
  @ApiOperation({
    summary: 'Liveness probe',
    description: 'Kubernetes liveness probe - checks if service is alive and should not be restarted (focuses on internal health)',
  })
  @ApiOkResponse({
    description: 'Service liveness status',
    type: HealthCheckResponseDto,
  })
  async live(): Promise<HealthCheckResponseDto> {
    return this.healthCheckService.getLivenessCheck();
  }
}
