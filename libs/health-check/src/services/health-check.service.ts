import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { HealthCheckResponseDto } from '../dto/health-check.dto';
import { HEALTH_CHECK_OPTIONS, HealthCheckModuleOptions } from '../interfaces/health-check-options.interface';

@Injectable()
export class HealthCheckService {
  private readonly logger = new Logger(HealthCheckService.name);

  constructor(
    @Inject(HEALTH_CHECK_OPTIONS)
    private readonly options: HealthCheckModuleOptions,
    private readonly configService: ConfigService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional() private readonly amqpConnection?: AmqpConnection,
  ) {}

  async getHealthCheck(): Promise<HealthCheckResponseDto> {
    const startTime = Date.now();

    try {
      const health: HealthCheckResponseDto = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        service: this.options.serviceName,
        version: this.options.version || this.configService.get('SERVICE_VERSION', '1.0.0'),
        environment: this.configService.get('NODE_ENV', 'development'),
      };

      // Add memory information
      if (this.options.includeMemory) {
        health.memory = this.getMemoryInfo();
      }

      // Check database connection
      if (this.options.includeDatabase && this.dataSource) {
        health.database = await this.checkDatabase();
      }

      // Check message queue connection
      if (this.options.includeMessageQueue && this.amqpConnection) {
        health.messageQueue = await this.checkMessageQueue();
      }

      // Check external dependencies
      if (this.options.includeDependencies && this.options.dependencies) {
        health.dependencies = await this.checkDependencies(this.options.dependencies);
      }

      // Determine overall status
      health.status = this.determineOverallStatus(health);

      const duration = Date.now() - startTime;
      this.logger.log(`Health check completed in ${duration}ms - Status: ${health.status}`);

      return health;

    } catch (error) {
      this.logger.error('Health check failed:', error);
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        service: this.options.serviceName,
        version: this.options.version || this.configService.get('SERVICE_VERSION', '1.0.0'),
        environment: this.configService.get('NODE_ENV', 'development'),
      };
    }
  }

  async getReadinessCheck(): Promise<HealthCheckResponseDto> {
    // Readiness check focuses on external dependencies
    return this.getHealthCheck();
  }

  async getLivenessCheck(): Promise<HealthCheckResponseDto> {
    // Liveness check focuses on internal health (memory, basic functionality)
    const health = await this.getHealthCheck();

    // For liveness, we're less strict about external dependencies
    if (health.status === 'error' && health.memory?.percentage && health.memory.percentage < 95) {
      // If only external deps are failing but memory is OK, consider it alive
      const hasOnlyExternalFailures =
        health.database?.status !== 'error' &&
        health.messageQueue?.status !== 'error';

      if (hasOnlyExternalFailures) {
        health.status = 'ok';
      }
    }

    return health;
  }

  private getMemoryInfo() {
    const memUsage = process.memoryUsage();
    const totalMemMB = memUsage.heapTotal / 1024 / 1024;
    const usedMemMB = memUsage.heapUsed / 1024 / 1024;
    const percentage = (usedMemMB / totalMemMB) * 100;

    return {
      used: Math.round(usedMemMB * 100) / 100,
      total: Math.round(totalMemMB * 100) / 100,
      percentage: Math.round(percentage * 100) / 100,
    };
  }

  private async checkDatabase() {
    try {
      if (!this.dataSource || !this.dataSource.isInitialized) {
        return {
          status: 'disconnected' as const,
          error: 'Database not initialized',
        };
      }

      const startTime = Date.now();
      await this.dataSource.query('SELECT 1');
      const responseTime = Date.now() - startTime;

      return {
        status: 'connected' as const,
        responseTime,
      };
    } catch (error) {
      this.logger.error('Database health check failed:', error);
      return {
        status: 'error' as const,
        error: error instanceof Error ? error.message : 'Unknown database error',
      };
    }
  }

  private async checkMessageQueue() {
    try {
      if (!this.amqpConnection) {
        return {
          status: 'disconnected' as const,
          error: 'Message queue not configured',
        };
      }

      const channel = this.amqpConnection.channel;
      if (!channel) {
        return {
          status: 'disconnected' as const,
          error: 'No active channel',
        };
      }

      return {
        status: 'connected' as const,
        queues: [],
      };
    } catch (error) {
      this.logger.error('Message queue health check failed:', error);
      return {
        status: 'error' as const,
        error: error instanceof Error ? error.message : 'Unknown message queue error',
      };
    }
  }

  private async checkDependencies(
    dependencies: Record<string, () => Promise<'ok' | 'error' | 'unavailable'>>
  ) {
    const results: Record<string, 'ok' | 'error' | 'unavailable'> = {};

    await Promise.allSettled(
      Object.entries(dependencies).map(async ([name, checkFn]) => {
        try {
          results[name] = await checkFn();
        } catch (error) {
          this.logger.error(`Dependency check failed for ${name}:`, error);
          results[name] = 'error';
        }
      })
    );

    return results;
  }

  private determineOverallStatus(health: HealthCheckResponseDto): 'ok' | 'error' | 'shutting_down' {
    if (health.database?.status === 'error') return 'error';
    if (health.messageQueue?.status === 'error') return 'error';
    if (health.dependencies && Object.values(health.dependencies).includes('error')) return 'error';
    if (health.memory && health.memory.percentage > 90) {
      this.logger.warn(`High memory usage: ${health.memory.percentage}%`);
    }
    return 'ok';
  }
}
