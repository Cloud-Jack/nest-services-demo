import { DatabaseModule } from '@app/database';
import { HealthCheckModule } from '@app/health-check';
import { AuthModule } from '@app/models/auth';
import { UserModule as SharedUserModule } from '@app/models/user';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserController } from './controllers/user.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule,
    SharedUserModule,
    AuthModule,
    HealthCheckModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        serviceName: 'user-service',
        version: configService.get('SERVICE_VERSION', '1.0.0'),
        includeMemory: true,
        includeDatabase: true,
        includeMessageQueue: false,
        includeDependencies: false,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [UserController],
})
export class UserModule {}
