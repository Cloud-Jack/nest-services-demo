import { HealthCheckModule } from '@app/health-check';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { DatabaseModule } from '@app/database';
import { AuthModule as SharedAuthModule } from '@app/models/auth';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule,
    SharedAuthModule,
    HealthCheckModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        serviceName: 'auth-service',
        version: configService.get('SERVICE_VERSION', '1.0.0'),
        includeMemory: true,
        includeDatabase: true,
        includeMessageQueue: false,
        includeDependencies: false,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
})
export class AuthModule {}
