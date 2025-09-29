import { DatabaseModule } from '@app/database';
import { HealthCheckModule } from '@app/health-check';
import { MessagingModule } from '@app/messaging';
import { AuthModule } from '@app/models/auth';
import { OrderModule as SharedOrderModule } from '@app/models/order';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrderController } from './controllers/order.controller';
import { OrderEventHandler } from './handlers/order-event.handler';
import { OrderEventPublisher } from './services/order-event-publisher.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule,
    MessagingModule,
    AuthModule,
    SharedOrderModule,
    HealthCheckModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        serviceName: 'order-service',
        version: configService.get('SERVICE_VERSION', '1.0.0'),
        includeMemory: true,
        includeDatabase: true,
        includeMessageQueue: true,
        includeDependencies: false
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [
    OrderController,
  ],
  providers: [
    OrderEventHandler,
    OrderEventPublisher,
  ],
})
export class OrderModule {}
