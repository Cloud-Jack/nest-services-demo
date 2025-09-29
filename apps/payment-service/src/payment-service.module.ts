import { DatabaseModule } from '@app/database';
import { Payment } from '@app/database/entities';
import { HealthCheckModule } from '@app/health-check';
import { MessagingModule } from '@app/messaging';
import { AuthModule } from '@app/models/auth';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentController } from './controllers/payment.controller';
import { PaymentEventHandler } from './handlers/payment-event.handler';
import { PaymentEventPublisher } from './services/payment-event-publisher.service';
import { PaymentGatewayService } from './services/payment-gateway.service';
import { PaymentService } from './services/payment.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    DatabaseModule,
    MessagingModule,
    AuthModule,
    TypeOrmModule.forFeature([Payment]),
    HealthCheckModule.forRootAsync({
      useFactory: (
        configService: ConfigService,
      ) => ({
        serviceName: 'payment-service',
        version: configService.get('SERVICE_VERSION', '1.0.0'),
        includeMemory: true,
        includeDatabase: true,
        includeMessageQueue: true,
        includeDependencies: false,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PaymentGatewayService,
    PaymentEventHandler,
    PaymentEventPublisher,
  ],
  exports: [PaymentService],
})
export class PaymentServiceModule {}
