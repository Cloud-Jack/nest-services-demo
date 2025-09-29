import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthCheckController } from './controllers/health-check.controller';
import { HEALTH_CHECK_OPTIONS, HealthCheckModuleOptions } from './interfaces/health-check-options.interface';
import { HealthCheckService } from './services/health-check.service';

@Module({})
export class HealthCheckModule {
  static forRoot(options: HealthCheckModuleOptions): DynamicModule {
    return {
      module: HealthCheckModule,
      imports: [ConfigModule],
      controllers: [HealthCheckController],
      providers: [
        HealthCheckService,
        {
          provide: HEALTH_CHECK_OPTIONS,
          useValue: options,
        },
      ],
      exports: [HealthCheckService],
    };
  }

  static forRootAsync(options: {
    useFactory: (...args: any[]) => Promise<HealthCheckModuleOptions> | HealthCheckModuleOptions;
    inject?: any[];
  }): DynamicModule {
    return {
      module: HealthCheckModule,
      imports: [ConfigModule],
      controllers: [HealthCheckController],
      providers: [
        HealthCheckService,
        {
          provide: HEALTH_CHECK_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
      ],
      exports: [HealthCheckService],
    };
  }
}
