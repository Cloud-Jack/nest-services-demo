import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EXCHANGES } from './constants';

@Module({
  imports: [
    RabbitMQModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        exchanges: [
          {
            name: EXCHANGES.ORDER_EVENTS,
            type: 'topic',
            durable: true,
          },
          {
            name: EXCHANGES.PAYMENT_EVENTS,
            type: 'topic',
            durable: true,
          },
        ],
        uri: `amqp://${configService.get('RABBITMQ_USERNAME', 'guest')}:${configService.get('RABBITMQ_PASSWORD', 'guest')}@${configService.get('RABBITMQ_HOST', 'localhost')}:${configService.get('RABBITMQ_PORT', '5672')}`,
        connectionInitOptions: { wait: false },
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [RabbitMQModule],
})
export class MessagingModule {}
